import { CAMPUS_BUILDINGS } from '../../config/scene/campus-geo.js'
import { CAMPUS_POLYGON } from '../../config/scene/campus-boundary.js'
import { BUILDING_DETAILS } from '../../config/scene/campus-detail.js'
import {
  ASSET_LABEL_ANCHORS, ATTENDANCE, ATTENDANCE_ROUTES, ATTENDANCE_SPOTS,
  BUILDING_THEMES, CONSTRUCTION_SITES, FUNCTION_COLORS, FUNCTION_SITES,
  PROPERTY_LABEL_ANCHORS, PUBLIC_ROOMS, PUBLIC_ROOM_ANCHORS, TURNOVER_SITES
} from '../../config/scene/campus-themes.js'
import { polygonStats, toMeters } from '../../utils/scene/geo.js'
import { pointInPolygon } from './scene-picker.js'

const collegeColors = ['36caff', 'ae90ff', 'ffd166', '4de4a1', 'ff9568', 'f591c5', '42dedc', '829aff']

function siteArea(site) {
  const [x, y] = site.center
  const polygon = site.polygon ?? [
    [x - 0.00032, y - 0.0002], [x + 0.00032, y - 0.0002],
    [x + 0.00032, y + 0.0002], [x - 0.00032, y + 0.0002]
  ]
  return { ground: 50, roof: 75, ...site, polygon, key: `site:${site.id}` }
}

export function themeAreas(theme) {
  if (theme === 'construction') return CONSTRUCTION_SITES.map(site => ({
    ...siteArea(site), lines: [site.name], color: 'ff983c'
  }))
  if (theme === 'turnover') return TURNOVER_SITES.map(site => ({
    ...siteArea(site), lines: [site.name, `${site.status} ${site.count} 套`],
    color: site.status === '空置' ? 'f4c95d' : 'ff778a'
  }))

  const areas = []
  const colleges = new Map()
  for (const building of CAMPUS_BUILDINGS) {
    const { id, name } = building
    const data = BUILDING_THEMES[id]
    const area = { ...building, key: `building:${id}` }
    if (theme === 'space' && PUBLIC_ROOMS[id]) {
      areas.push({ ...area, anchor: PUBLIC_ROOM_ANCHORS[id], lines: [name, `公用房 ${PUBLIC_ROOMS[id]} 间`], color: '3fe0ff' })
    } else if (theme === 'assets' && data) {
      const summary = `${data.count.toLocaleString('zh-CN')}台件 · ${data.value.toLocaleString('zh-CN')}万元`
      areas.push({ ...area, anchor: ASSET_LABEL_ANCHORS[id], lines: [name, summary], color: '3fe0ff' })
    } else if (theme === 'college' && data?.colleges.length) {
      const owner = data.colleges.join('、')
      if (!colleges.has(owner)) colleges.set(owner, collegeColors[colleges.size % collegeColors.length])
      const perRow = data.colleges.length === 2 && owner.length > 13 ? 1 : 2
      const lines = []
      for (let i = 0; i < data.colleges.length; i += perRow) lines.push(data.colleges.slice(i, i + perRow).join('、'))
      areas.push({ ...area, anchor: PROPERTY_LABEL_ANCHORS[id], lines, color: colleges.get(owner) })
    } else if (theme === 'func' && data?.usage) {
      areas.push({ ...area, anchor: PROPERTY_LABEL_ANCHORS[id], lines: [data.usage], color: FUNCTION_COLORS[data.usage] })
    }
  }
  if (theme === 'func') {
    for (const site of FUNCTION_SITES) areas.push({ ...siteArea(site), lines: [site.usage], color: FUNCTION_COLORS[site.usage] })
  }
  if (!areas.length) throw new Error(`未配置场景专题：${theme}`)
  return areas
}

export function attendancePoints() {
  return ATTENDANCE.map((person, index) => {
    const id = String(index)
    if (!person.building) return { ...person, id }
    const building = CAMPUS_BUILDINGS.find(item => item.id === person.building)
    const room = BUILDING_DETAILS[person.building]?.rooms[person.floor]?.find(item => item.no === person.room)
    if (!building || !room) throw new Error(`未配置人员所在房间：${person.building} ${person.floor}F ${person.room}`)
    const { center } = polygonStats(room.polygon)
    return {
      ...person, id, place: `${building.name} ${person.floor}F ${room.no}`,
      coordinate: [...center, building.roof + 2], indoor: [...center, room.ground + 1.7]
    }
  })
}

// 楼栋形成较宽的热区，沿模拟通行路线每约 40 米布置较窄的热点。
function activityCenters() {
  const centers = [
    ...ATTENDANCE_SPOTS.map(center => ({ center, radius: 105, strength: 88 })),
    ...CAMPUS_BUILDINGS.map(({ polygon }) => ({ center: polygonStats(polygon).center, radius: 135, strength: 86 })),
    ...FUNCTION_SITES.map(({ center }) => ({ center, radius: 175, strength: 98 }))
  ]
  for (const route of ATTENDANCE_ROUTES) {
    for (let i = 1; i < route.length; i++) {
      const start = route[i - 1]
      const end = route[i]
      const steps = Math.ceil(Math.hypot(...toMeters(start, end)) / 40)
      for (let j = 0; j < steps; j++) {
        const center = start.map((v, axis) => v + (end[axis] - v) * j / steps)
        centers.push({ center, radius: 80, strength: 24 + 12 * Math.cos(j + i) })
      }
    }
  }
  return centers
}

function campusHeatGrid() {
  const centers = activityCenters()
  const xs = CAMPUS_POLYGON.map(point => point[0])
  const ys = CAMPUS_POLYGON.map(point => point[1])
  const west = Math.min(...xs)
  const south = Math.min(...ys)
  const east = Math.max(...xs)
  const north = Math.max(...ys)
  const step = 0.00043
  const grid = []
  for (let x = west + step / 2; x < east; x += step) {
    for (let y = south + step / 2; y < north; y += step) {
      // 固定扰动打散规则网格；刷新只改变强度，不移动点位。
      const phase = (x - west) / step * 2.3 + (y - south) / step * 3.7
      const point = [
        Number((x + 0.00008 * Math.sin(phase)).toFixed(7)),
        Number((y + 0.00008 * Math.cos(phase)).toFixed(7)), 0
      ]
      if (!pointInPolygon(point, CAMPUS_POLYGON)) continue
      let density = 0
      for (const { center, radius, strength } of centers) {
        const [dx, dy] = toMeters(center, point)
        const falloff = 1 - (dx * dx + dy * dy) / (radius * radius)
        if (falloff > 0) density += strength * falloff ** 2
      }
      grid.push({ point, phase, density: Math.min(88, density) })
    }
  }
  return grid
}

let heatGrid

export function heatFrame(people, frame) {
  if (!heatGrid) heatGrid = campusHeatGrid()
  const features = heatGrid.map(({ point, phase, density }) => ({
    point,
    value: Math.round(8 + density + 4 * Math.sin(phase + frame * 0.5))
  }))
  for (const { coordinate, weights } of people) {
    features.push({ point: coordinate, value: weights[frame % weights.length] })
  }
  return { features }
}
