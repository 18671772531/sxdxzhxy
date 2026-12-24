import { CAMPUS_BUILDINGS, CAMPUS_ROADS } from '../../config/scene/campus-geo.js'
import { closeRing, polygonStats } from '../../utils/scene/geo.js'
import { resultOf } from './wdp.js'
import { buildingLabelStyle, buildingLabelImages, createThemeLabelStyle } from './building-label.js'
import { heatFrame, themeAreas } from './campus-themes.js'
import { deviceWindowStyle, personWindowStyle, splitWindowStyle } from './window-style.js'

const highlight = { color: 'FFC53D', fillAreaColor: 'rgba(255,197,61,0.35)' }
const floorFade = ['ffc53d33', 'ffc53d66', 'ffc53d99']
const elevation = (z, coordZRef = 'altitude') => ({ calculateCoordZ: { coordZRef, coordZOffset: z } })
const personIconBase = 'https://gui-wdp5.51aes.com/source/public/panel/5833/'
const personIcons = {
  学生: 'ry1-a8182400.png', 教师: 'ry2-a819aaa0.png', 职工: 'ry3-a81a46e0.png', 访客: 'ry4-a81ae320.png'
}

function personWindowVisibility(distance) {
  return {
    camera: { hideDistance: distance, hideType: 'none', scaleMode: '2D' },
    interaction: { hoverTop: true },
    entity: { overlapOrder: 3 }
  }
}

function labelOptions(lines, center, altitude, distance, style) {
  const width = style?.panel.width ?? Math.max(...lines.map(line => line.length)) * 18 + 32
  const height = style?.panel.height ?? lines.length * 22 + 8
  const panel = style?.panel ?? {
    width, height, visible: true, offset: [-width / 2, height], zIndex: 1, background: ['0a2a46d9', '']
  }
  return {
    width, height, distance, altitude, offset: style?.hitOffset ?? [-width / 2, -height],
    options: {
      location: [...center, 0],
      poiStyle: {
        ...(style?.marker ?? {
          markerVisible: false, markerNormalUrl: '', markerActivateUrl: '', markerSize: [1, 1], markerOffset: [0, 0]
        }),
        labelContent: lines,
        labelStyle: panel,
        generalLabelStyle: style?.text ?? { width, height: 22, fontSize: 14, padding: '2 6 2 6', color: 'eaf8ffff', textAlign: 'center', autoWrap: false, animation: 'leftToRight', scrollSpeed: 0, scrollPolicy: 'default' },
        specificLabelStyle: style?.specific ?? (lines.length > 1 ? { content2: { fontSize: 12, color: 'ffd36bff', textAlign: 'center' } } : {})
      },
      visible2D: {
        camera: { hideDistance: distance, hideType: 'none', scaleMode: '2D', url: '', size: [1, 1] },
        interaction: { clickTop: true, hoverTop: true },
        entity: { overlapOrder: 2 }
      },
      entityName: lines[0]
    }
  }
}

export function createCampusLayers(app, activate, activeStage) {
  const groups = new Map()
  let hovered = null
  let fadeTimer

  function hover(key) {
    const next = groups.get(activeStage())?.shapes.find(shape => shape.key === key && shape.polygon)
    if (next === hovered) return
    clearTimeout(fadeTimer)
    const previous = hovered
    hovered = next
    async function update(shape, rangeStyle) {
      try {
        resultOf(await shape.entity.Update({ rangeStyle }), '更新高亮')
      } catch (error) {
        console.warn('[校园交互] 更新高亮失败：', error)
      }
    }
    async function showOutline(shape, visible) {
      try {
        resultOf(await shape.entity.SetVisible(visible), '切换悬停轮廓')
      } catch (error) {
        console.warn('[校园交互] 切换悬停轮廓失败：', error)
      }
    }
    if (previous?.hoverOnly) void showOutline(previous, false)
    else if (previous) void update(previous, previous.style)
    if (!next) return
    if (next.hoverOnly) {
      // 仅切换选中楼层的纯色透明度，移出时取消尚未发送的帧。
      function fade(index) {
        void update(next, { color: floorFade[index] })
        if (index + 1 < floorFade.length) fadeTimer = setTimeout(() => fade(index + 1), 70)
      }
      if (next.key.startsWith('floor:')) fade(0)
      void showOutline(next, true)
    } else {
      void update(next, highlight)
    }
  }

  async function add(group, entity, options, shape) {
    const result = resultOf(await app.Scene.Add(entity, options), '添加场景实体')
    const raw = Array.isArray(result) ? result[0] : result
    const created = raw?.object || raw
    group.entities.push(entity)
    if (!shape) return
    // 部分 SDK 只在 Add 完成后才给实体分配 eid 并初始化拾取事件。
    const target = typeof created?.onClick === 'function' ? created : entity
    const active = () => groups.get(activeStage()) === group
    target.onClick?.(() => { if (active()) return activate(shape.key) })
    if (!shape.polygon) return
    target.onMouseEnter?.(() => { if (active()) hover(shape.key) })
    target.onMouseOut?.(() => { if (hovered === shape) hover(null) })
  }

  function range(group, shape, props, style, options) {
    const entity = new app.Range({
      bVisible: !shape.hoverOnly,
      polygon2D: { coordinates: [closeRing(shape.polygon)] },
      rangeStyle: { strokeWeight: 1, bBlocked: false, ...style },
      ...props
    })
    Object.assign(shape, { entity, style: { color: style.color, fillAreaColor: style.fillAreaColor } })
    group.shapes.push(shape)
    return add(group, entity, options, shape)
  }

  async function clear(stage) {
    const group = groups.get(stage)
    if (!group) return
    if (hovered && group.shapes.includes(hovered)) hover(null)
    groups.delete(stage)
    clearTimeout(group.timer)
    await Promise.all(group.entities.map(async entity => {
      try {
        resultOf(await entity.Delete(), '删除场景实体')
      } catch (error) {
        console.warn('[校园交互] 删除场景实体失败：', error)
      }
    }))
  }

  async function build(stage, create) {
    const group = { shapes: [], entities: [], people: new Map() }
    groups.set(stage, group)
    const results = await Promise.allSettled(create(group))
    const failure = results.find(r => r.status === 'rejected')
    if (failure) {
      await clear(stage)
      throw failure.reason
    }
  }

  function overview() {
    return build('overview', group => {
      const jobs = []
      const images = buildingLabelImages()
      for (const { id, name, polygon, ground, roof } of CAMPUS_BUILDINGS) {
        const { center } = polygonStats(polygon)
        const label = labelOptions([name], center, roof, 1500, buildingLabelStyle(name, images))
        const poi = new app.CustomPoi({ ...label.options, customId: `campus-label-${id}` })
        const shape = { key: `building:${id}`, polygon, center, bottom: ground, top: roof, closed: true, label, hoverOnly: true }
        jobs.push(range(group, shape, { entityName: `楼栋轮廓-${name}`, customId: `campus-building-${id}` },
          { type: 'box_solid_line', fillAreaType: 'none', height: 20, ...highlight }, elevation(0, 'surface')))
        jobs.push(add(group, poi, elevation(label.altitude), shape))
      }
      for (const road of CAMPUS_ROADS) {
        const text = new app.Text3D({
          location: [road.location[0], road.location[1], 0],
          rotator: road.rotator,
          scale3d: [road.scale, road.scale, road.scale],
          text3DStyle: { text: road.text.split('').join('\n'), color: 'ffffff', type: 'reflection', outline: 0, portrait: true, space: 0, faceToCamera: false, shape: 'square', radius: road.radius, drawDebugBoundary: false },
          visible2D: { camera: { hideDistance: 2000 } },
          entityName: `道路名称-${road.text}`,
          customId: 'campus-road-name'
        })
        jobs.push(add(group, text, elevation(road.coordZOffset, 'surface')))
      }
      return jobs
    })
  }

  function personPois(group, people, stage) {
    const overview = stage === 'attendance'
    const onFloor = stage === 'floor'
    let indoorIndex = 0
    return people.map(async person => {
      const icon = personIcons[person.role]
      if (!icon) throw new Error(`未配置人员图标：${person.role}`)
      const [lng, lat, altitude] = overview ? person.coordinate : person.indoor
      const center = [lng, lat]
      const distance = overview ? 700 : 2000
      const id = `campus-${stage}-person-${person.id}`
      const label = labelOptions([person.name], center, altitude, distance)
      Object.assign(label.options.poiStyle, {
        markerVisible: true, markerNormalUrl: personIconBase + icon,
        markerActivateUrl: personIconBase + 'ry5-67851510.png',
        markerSize: [32, 40], markerOffset: [0, onFloor ? -48 : 0]
      })
      label.options.poiStyle.labelStyle.visible = false
      const poi = new app.CustomPoi({ ...label.options, customId: id })
      const location = [lng, lat, altitude]
      group.people.set(person.id, { person, location, distance })
      if (onFloor) {
        // 人员图标压在房间轮廓内时只由原生点击处理，避免投影拾取同时进入房间。
        group.shapes.push({ key: null, center, top: altitude, label: {
          width: 32, height: 40, offset: [-16, 8], distance, altitude
        } })
      }
      const side = overview && person.building ? indoorIndex++ % 2 : null
      await add(group, poi, elevation(altitude), { key: `person:${person.id}` })
      if (overview && person.building) {
        const windowStyle = splitWindowStyle(person.floor, side)
        const button = new app.Window({
          customId: `${id}-split`, entityName: `拆楼-${person.floor}F`,
          location, windowStyle, visible2D: personWindowVisibility(distance)
        })
        // Window 不保证派发原生点击，按同一窗口尺寸和偏移进行屏幕拾取。
        const { size: [width, height], offset: [x, y] } = windowStyle
        const shape = { key: `split:${person.id}`, center, top: altitude,
          label: { width, height, offset: [x, -y], distance, altitude } }
        group.shapes.push(shape)
        await add(group, button, undefined, shape)
      }
    })
  }

  async function hidePerson(group) {
    if (!group.selected) return
    const { win } = group.selected
    resultOf(await win.Delete(), '移除人员信息')
    group.entities = group.entities.filter(entity => entity !== win)
    group.selected = null
  }

  async function togglePerson(stage, id) {
    const group = groups.get(stage)
    const point = group?.people.get(id)
    if (!point) throw new Error('当前场景未找到人员点位')
    const previous = group.selected
    await hidePerson(group)
    if (previous?.id === id) return
    const { person, location, distance } = point
    const win = new app.Window({
      customId: `campus-${stage}-person-${id}-detail`, entityName: `人员信息-${person.name}`,
      location, windowStyle: personWindowStyle(person, stage === 'floor'),
      visible2D: personWindowVisibility(distance)
    })
    await add(group, win)
    group.selected = { id, win }
  }

  async function attendance(people) {
    const heat = new app.HeatMap({
      customId: 'campus-attendance', entityName: '今日在校人数热力图',
      heatMapStyle: {
        type: 'fit', brushDiameter: 144, mappingValueRange: [0, 100],
        mappingHeightRange: [-1000000, 1000000],
        gradientSetting: ['3525b74d', '344ce983', '32ee72a6', 'ffb31cbd', 'e5091bce']
      },
      points: heatFrame(people, 0)
    })
    await build('attendance', group => [
      add(group, heat, elevation(0, 'ground')),
      ...personPois(group, people, 'attendance')
    ])
    const group = groups.get('attendance')
    let frame = 0
    async function refresh() {
      if (activeStage() === 'attendance') {
        try {
          resultOf(await heat.Update({ points: heatFrame(people, ++frame) }, elevation(0, 'ground')), '更新人员热力')
        } catch (error) {
          console.warn('[校园交互] 更新人员热力失败：', error)
        }
      }
      if (groups.get('attendance') === group) group.timer = setTimeout(refresh, 3000)
    }
    group.timer = setTimeout(refresh, 3000)
  }

  function thematic(theme) {
    const areas = themeAreas(theme)
    const labelStyle = createThemeLabelStyle(theme)
    return build(theme, group => areas.flatMap(area => {
      const { id, key, name, polygon, ground, roof, lines, color, anchor } = area
      const center = anchor ?? polygonStats(polygon).center
      const label = labelOptions(lines, center, roof + 2, theme === 'assets' ? 1000 : 2000, labelStyle(area))
      const shape = { key, center, polygon, bottom: ground, top: roof, closed: true, label }
      const customId = `campus-${theme}-${id}`
      const building = key.startsWith('building:')
      return [
        range(group, shape, { entityName: `${name}·${lines[0]}`, customId },
          { type: building ? 'box_solid_line' : 'technology_01', fillAreaType: 'solid', height: 2,
            color: building ? `${color}00` : color, fillAreaColor: color + (theme === 'assets' ? '24' : '99') },
          elevation(1, 'surface')),
        add(group, new app.CustomPoi({ ...label.options, customId: `${customId}-label` }), elevation(label.altitude), shape)
      ]
    }))
  }

  function facade({ facade, levels }) {
    const polygon = facade.slice(0, (facade.length + 1) / 2)
    return build('building', group => levels.slice(0, -1).map((bottom, index) => {
      const floor = index + 1
      const top = levels[index + 1]
      const shape = { key: `floor:${floor}`, polygon, center: polygon[0], bottom, top, closed: false, hoverOnly: true }
      return range(group, shape, { entityName: `楼层立面-${floor}F`, customId: `campus-facade-${floor}`,
        polygon2D: { coordinates: [facade] } },
      { type: 'box_solid', fillAreaType: 'none', height: top - bottom, color: '3fe0ff00', fillAreaColor: '3fe0ff00' }, elevation(bottom))
    }))
  }

  function rooms(list, theme, people = []) {
    return build('floor', group => list.flatMap(({ no, ground, polygon, devices }) => {
      const { area, center } = polygonStats(polygon)
      const lines = [no, `${area.toFixed(1)}㎡`]
      if (theme === 'assets') lines.push(`资产 ${devices.length} 台件`)
      const shape = { key: `room:${no}`, center, polygon, bottom: ground, top: ground + 1, closed: true }
      const text = new app.Text3D({
        location: [...center, 0],
        rotator: { pitch: -90, yaw: 0, roll: 0 },
        scale3d: [2, 2, 2],
        text3DStyle: { text: lines.join('\n'), color: 'ffffff', type: 'plain', outline: 0.08, portrait: false, space: 0, faceToCamera: false },
        visible2D: { camera: { hideDistance: 500 } },
        entityName: `房间文字-${no}`,
        customId: `campus-room-label-${no}`
      })
      return [
        range(group, shape, { entityName: `房间-${no}`, customId: `campus-room-${no}` },
          { type: 'box_solid', fillAreaType: 'solid', height: 1, color: '79CDCD', fillAreaColor: 'rgba(121,205,205,0.12)' }, elevation(ground - 0.7)),
        add(group, text, elevation(ground + 0.4), shape)
      ]
    }).concat(personPois(group, people, 'floor')))
  }

  function deviceWindows(devices, people = []) {
    return build('room', group => devices.map(async device => {
      const [lng, lat] = device.position
      const win = new app.Window({
        customId: `campus-device-${device.code}`,
        entityName: device.name,
        location: device.coordinate ? [...device.coordinate] : [lng, lat, 0],
        windowStyle: deviceWindowStyle(device)
      })
      await add(group, win, device.coordinate ? undefined : elevation(0, 'surface'))
    }).concat(personPois(group, people, 'room')))
  }

  async function visible(stage, flag) {
    const group = groups.get(stage)
    if (!group) return
    if (!flag) await hidePerson(group)
    const results = await Promise.allSettled(group.entities.map(async entity => {
      // 恢复图层时只显示常驻实体，楼栋及楼层轮廓由悬停单独显示。
      if (flag && group.shapes.some(shape => shape.hoverOnly && shape.entity === entity)) return
      resultOf(await entity.SetVisible(flag), '切换图层显示')
    }))
    const failure = results.find(r => r.status === 'rejected')
    if (failure) throw failure.reason
  }

  return {
    overview, attendance, thematic, facade, rooms, togglePerson, deviceWindows, visible, clear, hover,
    shapes: () => groups.get(activeStage())?.shapes || [],
    disconnect() {
      clearTimeout(fadeTimer)
      clearTimeout(groups.get('attendance')?.timer)
      groups.clear()
    }
  }
}
