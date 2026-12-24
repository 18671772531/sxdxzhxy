import { pointInPolygon } from './scene-picker.js'
import { projectPoints, resultOf } from './wdp.js'

function isRoomPoint(point, room, ceiling) {
  return Array.isArray(point) && point.length === 3 && point.every(Number.isFinite) &&
    point[2] > room.ground && point[2] < ceiling && pointInPolygon(point, room.polygon)
}

export async function pickDevicePoint(app, screen, room, ceiling, device) {
  const hit = resultOf(await app.Tools.Picker.PickWorldPointByScreenPos(screen), '拾取设备表面')
  const matched = room.devices.find(item => item.eid === hit?.eid)
  if (matched && matched.eid !== device.eid) {
    throw new Error(`点到了${matched.name}，请重新点击${device.name}顶部`)
  }
  let point = hit?.position ?? hit?.point
  if (!Array.isArray(point) || point.length !== 3 || !point.every(Number.isFinite)) {
    throw new Error('未拾取到设备表面，请重新点击')
  }
  if (Math.abs(point[0]) > 180 || Math.abs(point[1]) > 90) {
    const gis = resultOf(await app.Tools.Coordinate.CartesianToGIS([point]), '转换设备坐标')
    point = (gis.to ?? gis)[0]
  }
  if (!isRoomPoint(point, room, ceiling)) {
    throw new Error(`未命中当前房间内的设备，请重新点击：${JSON.stringify(point)}`)
  }
  const [projected] = await projectPoints(app, [point])
  if (!projected || Math.hypot(projected[0] - screen[0], projected[1] - screen[1]) > 4) {
    throw new Error('取点与当前镜头不匹配，请固定镜头后重试')
  }
  return { point, eid: hit.eid, screen }
}

export async function deviceWindowAnchors(scene, room, ceiling) {
  const anchors = new Map()
  const devices = []
  for (const device of room.devices) {
    if (isRoomPoint(device.position, room, ceiling)) {
      anchors.set(device.eid, device.position)
    } else {
      if (device.position.length !== 2) console.warn(`[校园交互] ${device.name} 实测点无效，改用模型定位`)
      devices.push(device)
    }
  }
  if (!devices.length) return anchors
  const models = await scene.GetByEids(devices.map(device => device.eid))
    .catch(error => ({ success: false, message: error.message }))
  if (!models.success || !Array.isArray(models.result)) {
    console.warn('[校园交互] 查询设备模型失败，使用配置点贴附表面：', models.message || '未返回模型列表')
    return anchors
  }
  // GetBoundingBox 返回整组的外包框，必须逐台计算，不能按查询结果的顺序配对。
  await Promise.all(devices.map(async device => {
    const model = models.result.find(item => item.eid === device.eid)
    const bounds = model && await scene.GetBoundingBox([model])
      .catch(error => ({ success: false, message: error.message }))
    const box = bounds?.result?.entitiesBound
    const top = [box?.center?.[0], box?.center?.[1], box?.max?.[2]]
    if (bounds?.success && isRoomPoint(top, room, ceiling)) {
      anchors.set(device.eid, top)
    } else {
      console.warn(`[校园交互] ${device.name} 未取得室内模型包围盒，使用配置点贴附表面：`, bounds?.message || device.eid)
    }
  }))
  return anchors
}
