import { CAMPUS_MAP, CAMPUS_POLYGON } from '../../config/scene/campus-boundary.js'
import { toMeters } from '../../utils/scene/geo.js'
import { pointInPolygon } from './scene-picker.js'
import { resultOf } from './wdp.js'

// 以校区包围盒中心为原点，SVG 单位为米，正北朝上。换图不改变地图坐标系。
const lngs = CAMPUS_POLYGON.map(([lng]) => lng)
const lats = CAMPUS_POLYGON.map(([, lat]) => lat)
const cx = (Math.min(...lngs) + Math.max(...lngs)) / 2
const cy = (Math.min(...lats) + Math.max(...lats)) / 2
const [east, north] = toMeters([cx, cy], [cx + 1, cy + 1])

export function projectMinimap([lng, lat]) {
  return [(lng - cx) * east, (cy - lat) * north]
}

export function minimapLocation(x, y) {
  const point = [cx + x / east, cy - y / north]
  return pointInPolygon(point, CAMPUS_POLYGON) ? point : null
}

const outline = CAMPUS_POLYGON.map(projectMinimap)
export const campusOutline = outline.join(' ')
export const compassRadius = Math.max(...outline.map(([x, y]) => Math.hypot(x, y))) * 1.12
export const campusRadius = Math.max(...outline.flat().map(Math.abs)) * 1.08

const [x, y] = projectMinimap([CAMPUS_MAP.west, CAMPUS_MAP.north])
const [right, bottom] = projectMinimap([CAMPUS_MAP.east, CAMPUS_MAP.south])
export const campusImage = { href: CAMPUS_MAP.url, x, y, width: right - x, height: bottom - y }

export async function getMinimapFlight(app, lng, lat) {
  if (!pointInPolygon([lng, lat], CAMPUS_POLYGON)) throw new Error('定位点不在校园范围内')
  const [surface, camera] = await Promise.all([
    app.Tools.Coordinate.TransformPointsByCoordZRef({
      points: [[lng, lat, 0]], coordZRef: 'surface', coordZOffset: 0
    }),
    app.CameraControl.GetCameraPose()
  ])
  const height = resultOf(surface, '查询地图点击位置的地表高度')?.points?.[0]?.[2]
  if (!Number.isFinite(height)) throw new Error('地图点击位置的地表高度无效')
  const yaw = resultOf(camera, '读取相机朝向')?.rotation?.yaw
  if (!Number.isFinite(yaw)) throw new Error('相机朝向无效')
  return {
    targetPosition: [lng, lat, height],
    rotation: { pitch: -45, yaw },
    distance: 300,
    flyTime: 1.5
  }
}
