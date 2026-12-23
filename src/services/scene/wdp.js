export function resultOf(response, action) {
  if (!response?.success) throw new Error(response?.message || `${action}失败`)
  return response.result
}

export function normalizeScreenPositions(result) {
  const points = result?.to ?? result?.positions ?? result?.result ?? result
  const list = Array.isArray(points) ? points : Object.values(points || {})
  return list.map(point => {
    const x = point?.[0] ?? point?.x
    const y = point?.[1] ?? point?.y
    return Number.isFinite(x) && Number.isFinite(y) ? [x, y] : null
  })
}

export async function projectPoints(app, points) {
  const response = await app.Tools.Coordinate.GISToScreenPos(points)
  const positions = normalizeScreenPositions(resultOf(response, '屏幕投影'))
  if (positions.length !== points.length) throw new Error('屏幕投影点数量不匹配')
  return positions
}

// GISToScreenPos 遇到任意画外顶点会拒绝整组坐标（立面两端常在画外）。
// 只用视锥内的三个点测量屏幕中心和焦距，再投影整个校园，保留画外顶点用于面拾取。
export async function createProjector(app, { location, rotation }) {
  const [lng, lat, z] = location
  const rad = Math.PI / 180
  const east = 6378137 * rad * Math.cos(lat * rad)
  const north = 6378137 * rad
  const cos = Math.cos(rotation.yaw * rad)
  const sin = Math.sin(rotation.yaw * rad)
  const cp = Math.cos(rotation.pitch * rad)
  const sp = Math.sin(rotation.pitch * rad)
  // WDP 的 yaw 从正东顺时针递增，pitch 向上为正。
  function sample(right, up) {
    const forward = cp - sp * up
    return [
      lng + 30 * (forward * cos - right * sin) / east,
      lat - 30 * (forward * sin + right * cos) / north,
      z + 30 * (sp + cp * up)
    ]
  }
  const [center, right, up] = await projectPoints(app, [sample(0, 0), sample(0.2, 0), sample(0, 0.2)])
  if (!center || !right || !up) throw new Error('无法标定相机投影')
  const fx = (right[0] - center[0]) / 0.2
  const fy = (center[1] - up[1]) / 0.2
  return ([x, y, height]) => {
    const dx = (x - lng) * east
    const dy = (lat - y) * north
    const dz = height - z
    const forward = dx * cos + dy * sin
    const depth = forward * cp + dz * sp
    if (depth <= 0) return null
    return [
      center[0] + fx * (dy * cos - dx * sin) / depth,
      center[1] - fy * (dz * cp - forward * sp) / depth
    ]
  }
}
