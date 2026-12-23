const EARTH_RADIUS = 6378137

export function toMeters(origin, point) {
  const rad = Math.PI / 180
  return [
    (point[0] - origin[0]) * rad * EARTH_RADIUS * Math.cos(origin[1] * rad),
    (point[1] - origin[1]) * rad * EARTH_RADIUS
  ]
}

export function closeRing(points) {
  const first = points[0]
  const last = points[points.length - 1]
  if (first[0] === last[0] && first[1] === last[1]) return points
  return [...points, first]
}

// 面积（平方米）与面积质心（经纬度），采用局部平面近似，适用于建筑尺度。
export function polygonStats(points) {
  const ring = closeRing(points)
  const origin = ring[0]
  let area = 0
  let cx = 0
  let cy = 0
  for (let i = 0; i < ring.length - 1; i++) {
    const [x1, y1] = toMeters(origin, ring[i])
    const [x2, y2] = toMeters(origin, ring[i + 1])
    const cross = x1 * y2 - x2 * y1
    area += cross
    cx += (x1 + x2) * cross
    cy += (y1 + y2) * cross
  }
  area /= 2
  if (Math.abs(area) < 1e-9) {
    const avg = points.reduce((sum, p) => [sum[0] + p[0], sum[1] + p[1]], [0, 0])
    return { area: 0, center: [avg[0] / points.length, avg[1] / points.length] }
  }
  const rad = Math.PI / 180
  const mx = cx / (6 * area)
  const my = cy / (6 * area)
  return {
    area: Math.abs(area),
    center: [
      origin[0] + mx / (EARTH_RADIUS * Math.cos(origin[1] * rad) * rad),
      origin[1] + my / (EARTH_RADIUS * rad)
    ]
  }
}
