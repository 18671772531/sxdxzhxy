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

function text(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

export function deviceWindowStyle({ name, type, code, status, hours, location }) {
  const width = 204
  const height = 148
  // 由 WDP Window 加载自包含页面，渲染机无需回访开发机或另取设备数据。
  const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
    <style>
      body{margin:0;overflow:hidden;font:13px/22px "Microsoft YaHei",sans-serif;color:#9ac5df}
      main{padding:8px 12px;border:1px solid #42dfff;border-radius:9px;background:linear-gradient(135deg,#103e63,#051b32)}
      header,div{display:flex;align-items:center;justify-content:space-between}
      header{color:white;font-size:16px;font-weight:bold;line-height:28px;border-bottom:1px solid #295577;margin-bottom:4px}
      small{font-size:12px;color:${status === '在线' ? '#64f6cf' : '#ffd36b'}}
      b{color:#e5f7ff;font-weight:500}
      main:after{content:"";position:absolute;left:50%;bottom:0;transform:translateX(-50%);
        border:7px solid transparent;border-top:9px solid #42dfff;border-bottom:0}
    </style>
    <main>
      <header>${text(name)}<small>${text(status)}</small></header>
      <div>设备类型<b>${text(type)}</b></div>
      <div>设备编号<b>${text(code)}</b></div>
      <div>今日运行<b>${text(hours)}</b></div>
      <div>所属位置<b>${text(location)}</b></div>
    </main></html>`
  return {
    url: `data:text/html;charset=utf-8,${encodeURIComponent(html)}`,
    size: [width, height],
    // Window 偏移的是左上角，Y 向上为正，让底边中央的箭头尖端落在三维点上。
    offset: [-width / 2, height]
  }
}
