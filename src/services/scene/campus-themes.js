import { CAMPUS_BUILDINGS } from '../../config/scene/campus-geo.js'
import { BUILDING_DETAILS } from '../../config/scene/campus-detail.js'
import {
  ASSET_LABEL_ANCHORS, ATTENDANCE, BUILDING_THEMES, CONSTRUCTION_SITES, FUNCTION_COLORS, FUNCTION_SITES,
  PROPERTY_LABEL_ANCHORS, PUBLIC_ROOMS, PUBLIC_ROOM_ANCHORS, TURNOVER_SITES
} from '../../config/scene/campus-themes.js'
import { polygonStats } from '../../utils/scene/geo.js'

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

export function heatFrame(people, frame) {
  return { features: people.map(({ coordinate, weights }) => ({
    point: coordinate, value: weights[frame % weights.length]
  })) }
}
