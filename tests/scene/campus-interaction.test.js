import test from 'node:test'
import assert from 'node:assert/strict'
import { createCampusInteraction } from '../../src/services/scene/campus-interaction.js'
import { createCampusLayers } from '../../src/services/scene/campus-layers.js'
import { deviceWindowAnchors, pickDevicePoint } from '../../src/services/scene/device-window.js'
import { buildingLabelImages, buildingLabelStyle, createThemeLabelStyle, roomLabelImages, spaceLabelStyle } from '../../src/services/scene/building-label.js'
import { themeAreas } from '../../src/services/scene/campus-themes.js'
import { pointInPolygon } from '../../src/services/scene/scene-picker.js'
import { createProjector, normalizeScreenPositions } from '../../src/services/scene/wdp.js'
import { CAMPUS_BUILDINGS } from '../../src/config/scene/campus-geo.js'
import { CAMPUS_POLYGON } from '../../src/config/scene/campus-boundary.js'
import { FUNCTION_SITES } from '../../src/config/scene/campus-themes.js'
import { BUILDING_DETAILS } from '../../src/config/scene/campus-detail.js'
import { cosImageUrl } from '../../src/utils/cos.js'
import { polygonStats, toMeters } from '../../src/utils/scene/geo.js'

const ok = { success: true }
const toScreen = ([lng, lat]) => [(lng - 111.3) * 1e5, (30.74 - lat) * 1e5]
const tick = () => new Promise(resolve => setImmediate(resolve))

function createMockApp() {
  const calls = []
  const scene = []
  class Entity {
    constructor(type, options) {
      this.type = type
      this.options = options
    }
    async Update(options) { calls.push(['update', this.options.customId, options]); return ok }
    async SetVisible(visible) { calls.push(['visible', this.options.customId, visible]); return ok }
    async Delete() { scene.splice(scene.indexOf(this), 1); return ok }
  }
  const app = {
    HeatMap: class extends Entity { constructor(o) { super('HeatMap', o) } },
    Range: class extends Entity { constructor(o) { super('Range', o) } },
    CustomPoi: class extends Entity { constructor(o) { super('CustomPoi', o) } },
    Window: class extends Entity { constructor(o) { super('Window', o) } },
    Text3D: class extends Entity { constructor(o) { super('Text3D', o) } },
    Scene: { async Add(entity, options) { scene.push(entity); entity.addOptions = options; return ok } },
    CameraControl: {
      async SetCameraPose(pose) { calls.push(['pose', pose]); return ok },
      async FlyTo(options) { calls.push(['fly', options]); return ok },
      async GetCameraPose() { return { success: true, result: { location: [111.31, 30.72, 800] } } }
    },
    Customize: { async Run(cls, fn, params) { calls.push(['split', cls, fn, params]); return ok } },
    Tools: {
      Coordinate: {
        async TransformPointsByCoordZRef({ points }) { return { success: true, result: { points: points.map(p => [p[0], p[1], 50]) } } },
        async GISToScreenPos(points) { return { success: true, result: { to: points.map(toScreen) } } }
      }
    }
  }
  const roam = {
    async hold() { calls.push(['hold']) },
    release() { calls.push(['release']) }
  }
  return { app, roam, calls, scene }
}

function pointer(type, point, extra = {}) {
  return Object.assign(new Event(type), { clientX: point[0], clientY: point[1], button: 0, buttons: 0, ...extra })
}

const byId = (scene, prefix) => scene.filter(entity => String(entity.options.customId).startsWith(prefix))

test('camera capture preserves precision and returns only reusable pose fields', async () => {
  const { app, roam } = createMockApp()
  const campus = createCampusInteraction({ app, roam })
  const pose = {
    location: [111.31120600654108, 30.723512894856754, 68.62604475966671],
    rotation: { pitch: -2.582145929336548, yaw: 3.7991549968719482, roll: 0 }
  }
  app.CameraControl.GetCameraPose = async () => ({ success: true, result: { ...pose, fov: 60 } })
  assert.deepEqual(await campus.captureCamera(), pose)
  app.CameraControl.GetCameraPose = async () => ({ success: true, result: { ...pose, rotation: { pitch: NaN, yaw: 0 } } })
  await assert.rejects(campus.captureCamera(), /角度无效/)
  app.CameraControl.GetCameraPose = async () => ({ success: false, message: '相机未连接' })
  await assert.rejects(campus.captureCamera(), /相机未连接/)
  campus.releaseCamera()
})

test('refreshes attendance heat, locates an indoor person and restores the model on switching to public rooms', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { app, roam, scene, calls } = createMockApp()
  const clicks = new Map()
  const add = app.Scene.Add
  app.Scene.Add = async (entity, options) => {
    await add(entity, options)
    return { success: true, result: { object: { onClick: fn => clicks.set(entity.options.customId, fn) } } }
  }
  const campus = createCampusInteraction({ app, roam })
  await campus.setTheme('attendance')
  const heat = scene.find(item => item.type === 'HeatMap')
  const { people } = campus.getState()
  const markers = byId(scene, 'campus-attendance-person-').filter(e => e.options.poiStyle?.markerVisible)
  assert.equal(markers.length, people.length)
  assert.equal(new Set(markers.map(e => e.options.poiStyle.markerNormalUrl)).size, 4)
  for (const person of people) {
    const marker = markers.find(e => e.options.customId === `campus-attendance-person-${person.id}`)
    assert.equal(marker.type, 'CustomPoi')
    assert.deepEqual(marker.options.location.slice(0, 2), person.coordinate.slice(0, 2))
    assert.equal(marker.addOptions.calculateCoordZ.coordZOffset, person.coordinate[2])
    assert.equal(marker.options.visible2D.camera.hideDistance, 700)
    assert.equal(marker.options.poiStyle.labelStyle.visible, false)
    assert.equal(clicks.has(`${marker.options.customId}-split`), !!person.indoor)
  }
  const { features } = heat.options.points
  const { brushDiameter, mappingValueRange: [min, max] } = heat.options.heatMapStyle
  assert.ok(features.every(({ point, value }) => pointInPolygon(point, CAMPUS_POLYGON) && value >= min && value <= max))
  for (const sample of [...CAMPUS_POLYGON, ...CAMPUS_BUILDINGS.map(b => polygonStats(b.polygon).center)]) {
    assert.ok(features.some(({ point }) => Math.hypot(...toMeters(sample, point)) <= brushDiameter / 2),
      `未覆盖校内位置 ${sample}`)
  }
  t.mock.timers.tick(3000)
  await tick()
  const updates = () => calls.filter(call => call[0] === 'update' && call[1] === 'campus-attendance')
  const refreshed = updates()[0][2].points.features
  assert.deepEqual(refreshed.map(item => item.point), features.map(item => item.point))
  assert.ok(refreshed.filter((item, i) => item.value !== features[i].value).length > people.length)
  for (const frame of [features, refreshed]) {
    const hot = frame.filter(({ value }) => value >= 80)
    assert.ok(hot.length < frame.length / 3, '高热区不应淹没全校的冷色底图')
    for (const { name, center } of FUNCTION_SITES) {
      assert.ok(hot.filter(({ point }) => Math.hypot(...toMeters(center, point)) < 80).length >= 3,
        `${name}附近应有成片热点`)
    }
  }
  const person = people.find(item => item.indoor)
  const indoorId = `campus-attendance-person-${person.id}`
  const outdoor = people.find(item => !item.indoor)
  const outdoorId = `campus-attendance-person-${outdoor.id}`
  const cards = () => scene.filter(e => e.options.customId?.endsWith('-detail'))
  assert.equal(cards().length, 0)
  for (const item of [outdoor, person]) {
    await clicks.get(`campus-attendance-person-${item.id}`)()
    assert.equal(cards().length, 1)
    const { location, visible2D, windowStyle } = cards()[0].options
    assert.deepEqual(location, item.coordinate)
    assert.equal(visible2D.camera.hideDistance, 700)
    assert.ok(windowStyle.offset[1] - windowStyle.size[1] > markers[0].options.poiStyle.markerSize[1])
    const html = await (await fetch(windowStyle.url)).text()
    for (const field of [item.name, item.role, item.place]) assert.ok(html.includes(field))
  }
  await clicks.get(indoorId)()
  assert.equal(cards().length, 0)
  // 不依赖 Window 的原生点击：让拆楼按钮的三维锚点投影到屏幕中心。
  const [lng, lat, z] = person.coordinate
  app.CameraControl.GetCameraPose = async () => ({
    success: true, result: { location: [lng, lat, z + 200], rotation: { pitch: -90, yaw: 0 } }
  })
  app.Tools.Coordinate.GISToScreenPos = async () => ({
    success: true, result: { to: [[640, 360], [768, 360], [640, 232]] }
  })
  const host = new EventTarget()
  const detach = campus.attachPointer(host, event => [event.clientX, event.clientY])
  const { offset: [x, y], size: [width, height] } = byId(scene, `${indoorId}-split`)[0].options.windowStyle
  const point = [640 + x + width / 2, 360 - y + height / 2]
  host.dispatchEvent(pointer('pointerdown', point))
  host.dispatchEvent(pointer('pointerup', point))
  await tick()
  detach()
  assert.equal(campus.getState().building.id, person.building)
  assert.equal(campus.getState().floor, person.floor)
  assert.equal(campus.getState().stage, 'floor')
  const floorMarker = byId(scene, `campus-floor-person-${person.id}`)[0]
  assert.equal(floorMarker.addOptions.calculateCoordZ.coordZOffset, person.indoor[2])
  await clicks.get(floorMarker.options.customId)()
  assert.equal(campus.getState().stage, 'floor')
  assert.ok(cards()[0].options.windowStyle.offset[1] < floorMarker.options.poiStyle.markerOffset[1])
  await clicks.get(`campus-room-label-${person.room}`)()
  assert.equal(campus.getState().stage, 'room')
  assert.equal(cards().length, 0)
  assert.deepEqual(byId(scene, 'campus-room-person-').map(e => e.options.customId), [`campus-room-person-${person.id}`])
  const devices = BUILDING_DETAILS[person.building].rooms[person.floor].find(room => room.no === person.room).devices
  assert.equal(byId(scene, 'campus-device-').length, devices.length)
  for (const device of devices) {
    const win = byId(scene, `campus-device-${device.code}`)[0]
    assert.equal(win.type, 'Window')
    assert.deepEqual(win.options.location, device.position)
  }
  await clicks.get(`campus-room-person-${person.id}`)()
  assert.equal(cards().length, 1)
  await campus.back()
  assert.equal(byId(scene, 'campus-room-person-').length, 0)
  assert.equal(byId(scene, 'campus-device-').length, 0)
  await campus.enterRoom(person.room)
  await campus.setTheme('space')
  assert.equal(calls.filter(call => call[0] === 'split').at(-1)[3].floor, '999')
  assert.equal(byId(scene, 'campus-attendance').length, 0)
  assert.equal(byId(scene, 'campus-device-').length, 0)
  assert.equal(scene.some(item => item.options.customId?.includes('-person-')), false)
  const before = calls.length
  await clicks.get(`${indoorId}-split`)()
  await clicks.get(outdoorId)()
  assert.equal(calls.length, before)
  assert.match(byId(scene, 'campus-space-scl-label')[0].options.poiStyle.labelContent[1], /公用房 \d+ 间/)
  t.mock.timers.tick(9000)
  assert.equal(updates().length, 1)
})

async function checkThemeLabels(theme, summaryPattern) {
  const { app, roam, scene, calls } = createMockApp()
  const campus = createCampusInteraction({ app, roam })
  await campus.setTheme(theme)
  const labelStyle = createThemeLabelStyle(theme, { VITE_COS_BASE_URL: 'https://images.example.com/' })
  const areas = themeAreas(theme)
  const labels = byId(scene, `campus-${theme}-`).filter(entity => entity.type === 'CustomPoi')
  assert.equal(labels.length, areas.length)
  const pose = calls.find(call => call[0] === 'pose')[1]
  // 1280 × 720、水平视场角 90° 的中心及两个标定点。
  app.Tools.Coordinate.GISToScreenPos = async () => ({
    success: true, result: { to: [[640, 360], [768, 360], [640, 232]] }
  })
  const project = await createProjector(app, theme === 'assets'
    ? { ...pose, location: [pose.location[0], pose.location[1], 1050] }
    : pose)
  const boxes = []
  for (const label of labels) {
    const { location, poiStyle, customId } = label.options
    const building = areas.find(item => `campus-${theme}-${item.id}-label` === customId)
    assert.ok(pointInPolygon(location, building.polygon), building.name)
    if (summaryPattern) {
      assert.equal(poiStyle.labelContent[0], building.name)
      assert.match(poiStyle.labelContent[1], summaryPattern)
    }
    const { marker, panel, text, specific, hitOffset } = labelStyle(building)
    assert.match(marker.markerNormalUrl, /\/(room|building)-label\.png$/)
    assert.equal(marker.markerActivateUrl, marker.markerNormalUrl.replace('.png', '-hover.png'))
    assert.deepEqual(hitOffset, [marker.markerOffset[0] - panel.width / 2, -panel.offset[1]])
    const rows = [text, ...Object.values(specific ?? {})]
    assert.equal(rows.length, poiStyle.labelContent.length)
    assert.equal(rows.reduce((height, row) => height + row.height, 0), panel.height)
    const titles = theme === 'college' ? poiStyle.labelContent : poiStyle.labelContent.slice(0, 1)
    for (const [i, title] of titles.entries()) {
      const [, right, , left] = rows[i].padding.split(' ').map(Number)
      const capacity = Math.floor((panel.width - left - right) / 16)
      assert.ok(capacity * (rows[i].autoWrap ? 2 : 1) >= title.length, title)
    }
    const [x, y] = project([location[0], location[1], label.addOptions.calculateCoordZ.coordZOffset])
    const l = x + hitOffset[0]
    const t = y + hitOffset[1]
    for (const box of boxes) {
      assert.ok(l >= box.r || l + panel.width <= box.l || t >= box.b || t + panel.height <= box.t,
        `${building.name} overlaps ${box.name}`)
    }
    boxes.push({ l, t, r: l + panel.width, b: t + panel.height, name: building.name })
  }
}

test('public room POIs keep the full building names and separate adjacent markers in the initial view', async () => {
  await checkThemeLabels('space', /^公用房 \d+ 间$/)
})

test('asset POIs separate adjacent buildings when zoomed in and keep counts and values together', async () => {
  await checkThemeLabels('assets', /^[\d,]+台件 · [\d,]+万元$/)
})

test('property markers keep shared college rows, function sites and housing statuses separate', async () => {
  await checkThemeLabels('college')
  await checkThemeLabels('func')
  await checkThemeLabels('turnover', /^(空置|维修) \d+ 套$/)
})

test('asset labels show value and counts, room counts match the devices and back keeps the asset theme', async () => {
  const { app, roam, scene, calls } = createMockApp()
  const campus = createCampusInteraction({ app, roam })
  await campus.setTheme('assets')
  const label = byId(scene, 'campus-assets-scl-label')[0].options
  assert.match(label.poiStyle.labelContent[1], /台件.*万元/)
  assert.ok(label.visible2D.camera.hideDistance < calls.find(call => call[0] === 'pose')[1].location[2] - 90)
  await campus.enterBuilding('scl')
  await campus.explodeFloor(1)
  const summary = byId(scene, 'campus-room-label-105')[0].options.text3DStyle.text
  await campus.enterRoom('105')
  assert.equal(summary, `105\n${campus.getState().room.area.toFixed(1)}㎡\n资产 ${campus.getState().devices.length} 台件`)
  assert.equal(scene.filter(entity => entity.type === 'Window').length, 3)
  await campus.reset()
  assert.equal(scene.some(entity => entity.type === 'Window'), false)
  assert.equal(campus.getState().theme, 'assets')
  assert.equal(calls.some(call => call[0] === 'release'), false)
  await campus.setTheme('overview')
  assert.equal(byId(scene, 'campus-assets-').length, 0)
  assert.deepEqual(calls.at(-1), ['release'])
})

test('property themes merge colleges, replace areas and focus the selected construction site', async () => {
  const { app, roam, scene, calls } = createMockApp()
  const clicks = new Map()
  const add = app.Scene.Add
  app.Scene.Add = async (entity, options) => {
    entity.onClick = fn => clicks.set(entity.options.customId, fn)
    return add(entity, options)
  }
  const campus = createCampusInteraction({ app, roam })
  await campus.setTheme('college')
  const shared = byId(scene, 'campus-college-scl-label')
  assert.equal(shared.length, 1)
  assert.match(shared[0].options.poiStyle.labelContent.join(''), /材料与化工学院.*生物与制药学院/)
  const humanities = byId(scene, 'campus-college-wk-label')[0].options.poiStyle
  assert.equal(humanities.labelContent.join('、').split('、').length, 5)
  assert.equal(humanities.labelContent.at(-1), '田家炳教育学院')
  await campus.setTheme('func')
  assert.equal(byId(scene, 'campus-college-').length, 0)
  assert.equal(new Set(byId(scene, 'campus-func-').filter(item => item.type === 'Range').map(item => item.options.rangeStyle.color)).size, 8)
  await campus.setTheme('turnover')
  const housing = byId(scene, 'campus-turnover-').filter(item => item.type === 'CustomPoi')
  assert.equal(new Set(housing.map(item => item.options.poiStyle.labelContent[0])).size, 3)
  assert.equal(new Set(housing.map(item => item.options.poiStyle.labelContent[1].split(' ')[0])).size, 2)
  for (const { options } of housing) {
    const range = byId(scene, options.customId.replace('-label', '')).find(item => item.type === 'Range')
    assert.equal(options.poiStyle.specificLabelStyle.content2.color, `${range.options.rangeStyle.color}ff`)
  }
  await clicks.get('campus-turnover-talent-b-label')()
  assert.equal(calls.at(-1)[0], 'fly')
  const turnoverPose = calls.filter(call => call[0] === 'pose').at(-1)
  await campus.reset()
  assert.deepEqual(calls.filter(call => call[0] === 'pose').at(-1), turnoverPose)
  await campus.setTheme('construction')
  await clicks.get('campus-turnover-talent-a')()
  await clicks.get('campus-construction-c01-label')()
  assert.equal(calls.filter(call => call[0] === 'fly').length, 2)
  assert.equal(campus.getState().stage, 'overview')
  await campus.setTheme('overview')
  assert.equal(byId(scene, 'campus-construction-').length, 0)
})

test('a page change during a pending theme switch only applies the last requested theme', async () => {
  const { app, roam, scene } = createMockApp()
  const campus = createCampusInteraction({ app, roam })
  const switching = campus.setTheme('college')
  campus.setTheme('turnover')
  campus.setTheme('overview')
  await switching
  assert.equal(campus.getState().theme, 'overview')
  assert.equal(byId(scene, 'campus-college-').length + byId(scene, 'campus-turnover-').length, 0)
})

test('walks overview → building → floor → room and back to overview with cleanup', async () => {
  const { app, roam, calls, scene } = createMockApp()
  const campus = createCampusInteraction({ app, roam })
  await campus.init()
  assert.equal(byId(scene, 'campus-building-').length, 13)
  assert.equal(byId(scene, 'campus-label-').length, CAMPUS_BUILDINGS.length)
  assert.equal(byId(scene, 'campus-road-name').length, 9)

  await campus.enterBuilding('scl')
  assert.equal(campus.getState().stage, 'building')
  assert.ok(calls.some(call => call[0] === 'hold'))
  assert.ok(calls.some(call => call[0] === 'visible' && call[1] === 'campus-building-scl' && call[2] === false))
  assert.ok(calls.some(call => call[0] === 'visible' && call[1] === 'campus-label-scl' && call[2] === false))
  const facades = byId(scene, 'campus-facade-')
  assert.equal(facades.length, 8)
  assert.ok(facades.every(({ options }) => options.bVisible === false))
  assert.ok(facades.every(({ options }) => options.rangeStyle.type === 'box_solid' && options.rangeStyle.fillAreaType === 'none'))
  const third = byId(scene, 'campus-facade-3')[0]
  assert.equal(third.addOptions.calculateCoordZ.coordZOffset, 62.81)

  await campus.explodeFloor(1)
  assert.deepEqual(calls.filter(call => call[0] === 'split').at(-1)[3], { guid: '', build_id: 'Building_SCL', floor: '1' })
  const labels = byId(scene, 'campus-room-label-')
  assert.equal(labels.length, 2)
  for (const no of ['102', '105']) {
    const room = byId(scene, `campus-room-${no}`)[0]
    const { center, area } = polygonStats(room.options.polygon2D.coordinates[0])
    const label = byId(scene, `campus-room-label-${no}`)[0]
    assert.equal(label.type, 'Text3D')
    assert.deepEqual(label.options.location, [...center, 0])
    assert.equal(label.options.text3DStyle.text, `${no}\n${area.toFixed(1)}㎡`)
    assert.equal(label.options.text3DStyle.faceToCamera, false)
    assert.ok(label.addOptions.calculateCoordZ.coordZOffset > room.addOptions.calculateCoordZ.coordZOffset + room.options.rangeStyle.height)
  }

  await campus.enterRoom('105')
  const state = campus.getState()
  assert.equal(state.stage, 'room')
  const pose = calls.filter(call => call[0] === 'pose').at(-1)[1]
  assert.ok(Math.abs(pose.location[2] - (52.663 + 1.7)) < 1e-9)
  assert.equal(state.devices.length, 3)
  assert.equal(state.devices[0].location, '1F 105')
  for (const device of state.devices) {
    const win = byId(scene, `campus-device-${device.code}`)[0]
    assert.equal(win.type, 'Window')
    assert.deepEqual(win.options.location, device.position)
    assert.equal(win.addOptions?.calculateCoordZ, undefined)
    const { size, offset } = win.options.windowStyle
    const [x, y] = toScreen(device.position)
    const tip = [x + offset[0] + size[0] / 2, y - offset[1] + size[1]]
    assert.deepEqual(tip, [x, y])
    const html = await (await fetch(win.options.windowStyle.url)).text()
    for (const field of ['name', 'type', 'code', 'status', 'hours', 'location']) {
      assert.ok(html.includes(device[field]), field)
    }
  }

  await campus.back()
  assert.equal(scene.some(entity => entity.type === 'Window'), false)
  assert.equal(campus.getState().stage, 'floor')
  assert.equal(campus.getState().devices.length, 0)
  for (const label of labels) {
    const changes = calls.filter(call => call[0] === 'visible' && call[1] === label.options.customId)
    assert.deepEqual(changes.map(call => call[2]), [false, true])
  }

  await campus.back()
  assert.equal(campus.getState().stage, 'building')
  assert.equal(calls.some(([op, id, visible]) => op === 'visible' && id.startsWith('campus-facade-') && visible), false)
  assert.equal(calls.filter(call => call[0] === 'split').at(-1)[3].floor, '999')
  assert.equal(byId(scene, 'campus-room').length, 0)

  await campus.reset()
  assert.equal(campus.getState().stage, 'overview')
  assert.equal(byId(scene, 'campus-facade-').length, 0)
  assert.ok(calls.some(call => call[0] === 'visible' && call[1] === 'campus-label-scl' && call[2] === true))
  assert.equal(calls.some(([op, id, visible]) => op === 'visible' && id.startsWith('campus-building-') && visible), false)
  assert.deepEqual(calls.at(-1), ['release'])
})

test('hovering highlights the building under the pointer and a click enters it', async () => {
  const { app, roam, calls, scene } = createMockApp()
  app.Tools.Coordinate.TransformPointsByCoordZRef = async () => ({ success: false })
  const scl = CAMPUS_BUILDINGS.find(building => building.id === 'scl')
  app.CameraControl.GetCameraPose = async () => ({
    success: true, result: { location: [...polygonStats(scl.polygon).center, 400], rotation: { pitch: -90, yaw: 0 } }
  })
  app.Tools.Coordinate.GISToScreenPos = async points => points.length > 3
    ? { success: false }
    : { success: true, result: { to: [[640, 360], [768, 360], [640, 232]] } }
  const campus = createCampusInteraction({ app, roam })
  await campus.init()
  assert.ok(byId(scene, 'campus-building-').every(({ options }) => options.bVisible === false))
  assert.equal(byId(scene, 'campus-building-scl')[0].options.rangeStyle.color, 'FFC53D')
  const outlines = () => calls.filter(([op, id]) => op === 'visible' && id.startsWith('campus-building-'))
  const host = new EventTarget()
  campus.attachPointer(host, event => [event.clientX, event.clientY])
  const point = [640, 360]

  host.dispatchEvent(pointer('pointermove', point))
  await tick()
  await tick()
  assert.deepEqual(outlines(), [['visible', 'campus-building-scl', true]])
  host.dispatchEvent(pointer('pointerleave', point))
  assert.equal(calls.some(call => call[0] === 'update' && call[1] === 'campus-label-scl'), false)
  assert.deepEqual(outlines().at(-1), ['visible', 'campus-building-scl', false])

  host.dispatchEvent(pointer('pointerdown', point))
  host.dispatchEvent(pointer('pointerup', [point[0] + 20, point[1]]))
  await tick()
  assert.equal(campus.getState().stage, 'overview')

  host.dispatchEvent(pointer('pointerdown', point))
  host.dispatchEvent(pointer('pointerup', point))
  for (let i = 0; i < 5; i++) await tick()
  assert.equal(campus.getState().stage, 'building')
  assert.equal(campus.getState().building.id, 'scl')
})

test('only the hovered floor is visible and leaving cancels pending fade frames', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { app, calls } = createMockApp()
  const layers = createCampusLayers(app, () => {}, () => 'building')
  await layers.facade(BUILDING_DETAILS.scl)
  const colors = floor => calls.filter(([op, id]) => op === 'update' && id === `campus-facade-${floor}`).map(([, , data]) => data.rangeStyle.color)
  layers.hover('floor:1')
  t.mock.timers.tick(70)
  layers.hover('floor:2')
  t.mock.timers.tick(70)
  t.mock.timers.tick(70)
  layers.hover(null)
  assert.deepEqual(calls.filter(([op]) => op === 'visible'), [
    ['visible', 'campus-facade-1', true],
    ['visible', 'campus-facade-1', false],
    ['visible', 'campus-facade-2', true],
    ['visible', 'campus-facade-2', false]
  ])
  assert.deepEqual(colors(1), ['ffc53d33', 'ffc53d66'])
  assert.deepEqual(colors(2), ['ffc53d33', 'ffc53d66', 'ffc53d99'])
})

test('buildings without a layered model fly to the building and report it', async () => {
  const { app, roam, calls } = createMockApp()
  const messages = []
  const campus = createCampusInteraction({ app, roam, notify: (type, text) => messages.push([type, text]) })
  await campus.enterBuilding('jg')
  assert.equal(campus.getState().building.explodable, false)
  assert.equal(calls.filter(call => call[0] === 'fly').length, 1)
  assert.deepEqual(messages, [['info', '该楼栋暂未接入分层模型，暂不支持楼层拆解']])
})

test('a failed split is reported and is not restored later', async () => {
  const { app, roam, calls } = createMockApp()
  const messages = []
  app.Customize.Run = async (...args) => { calls.push(['split', ...args]); return { success: false, message: 'not found' } }
  const campus = createCampusInteraction({ app, roam, notify: (type, text) => messages.push([type, text]) })
  const warn = console.warn
  console.warn = () => {}
  try {
    await campus.enterBuilding('scl')
    await campus.explodeFloor(3)
  } finally {
    console.warn = warn
  }
  assert.deepEqual(messages, [['error', '楼层拆解失败，请稍后重试']])
  assert.equal(campus.getState().busy, false)
  assert.equal(campus.getState().stage, 'building')
  await campus.back()
  assert.equal(calls.filter(call => call[0] === 'split').length, 1)
})

test('device calibration checks the picked model and screen position before previewing', async () => {
  const { app } = createMockApp()
  const room = BUILDING_DETAILS.scl.rooms[1].find(room => room.no === '102')
  const [cytometer, cabinet] = room.devices
  const hit = { eid: cytometer.eid, point: cytometer.position }
  app.Tools.Picker = { async PickWorldPointByScreenPos() { return { success: true, result: hit } } }
  const screen = toScreen(hit.point).map(Math.round)
  const pick = device => pickDevicePoint(app, screen, room, 58.86, device)
  assert.deepEqual((await pick(cytometer)).point, hit.point)
  await assert.rejects(pick(cabinet), /点到了流式细胞仪/)
  hit.eid = ''
  screen[0] += 20
  await assert.rejects(pick(cytometer), /镜头不匹配/)
  hit.point = [...cytometer.position.slice(0, 2), room.ground]
  await assert.rejects(pick(cytometer), /未命中/)
})

test('measured device points take precedence over model and surface anchors in a mixed room', async t => {
  const { app, scene } = createMockApp()
  const warn = t.mock.method(console, 'warn', () => {})
  const room = BUILDING_DETAILS.scl.rooms[1].find(room => room.no === '105')
  const [stirrer, cleaner, evaporator] = room.devices.map(d => ({ ...d, position: d.position.slice(0, 2) }))
  const measured = { ...room.devices[0], code: 'measured', eid: 'measured' }
  const devices = [measured, stirrer, cleaner, evaporator]
  app.Scene.GetByEids = async eids => {
    assert.deepEqual(eids, [stirrer.eid, cleaner.eid, evaporator.eid])
    return { success: true, result: [evaporator, stirrer] }
  }
  app.Scene.GetBoundingBox = async ([model]) => ({
    success: true, result: { entitiesBound: {
      center: [...model.position, 53.2], max: [...model.position, model === stirrer ? 54.05 : 72]
    } }
  })
  const anchors = await deviceWindowAnchors(app.Scene, { ...room, devices }, 58.86)
  const layers = createCampusLayers(app)
  await layers.deviceWindows(devices.map(d => ({ ...d, coordinate: anchors.get(d.eid) })))
  const win = device => byId(scene, `campus-device-${device.code}`)[0]
  assert.deepEqual(win(measured).options.location, measured.position)
  assert.deepEqual(win(stirrer).options.location, [...stirrer.position, 54.05])
  for (const device of [cleaner, evaporator]) {
    assert.deepEqual(win(device).options.location, [...device.position, 0])
    assert.deepEqual(win(device).addOptions.calculateCoordZ, { coordZRef: 'surface', coordZOffset: 0 })
  }
  assert.equal(warn.mock.callCount(), 2)
})

test('failed device window creation removes partial windows and restores the floor view for retry', async t => {
  const { app, roam, scene, calls } = createMockApp()
  const messages = []
  const campus = createCampusInteraction({ app, roam, notify: (...args) => messages.push(args) })
  await campus.enterBuilding('scl')
  await campus.explodeFloor(1)
  const floorPose = calls.filter(call => call[0] === 'pose').at(-1)
  const add = app.Scene.Add
  let count = 0
  app.Scene.Add = async (entity, options) => {
    if (entity.type === 'Window' && ++count === 2) return { success: false, message: 'Window 添加失败' }
    return add(entity, options)
  }
  t.mock.method(console, 'warn', () => {})
  await campus.enterRoom('102')
  assert.equal(messages[0][0], 'error')
  assert.equal(campus.getState().stage, 'floor')
  assert.deepEqual(calls.filter(call => call[0] === 'pose').at(-1), floorPose)
  assert.equal(scene.some(entity => entity.type === 'Window'), false)
  assert.ok(calls.some(([op, id, visible]) => op === 'visible' && id === 'campus-room-label-102' && visible))
  await campus.enterRoom('102')
  assert.equal(scene.filter(entity => entity.type === 'Window').length, 2)
})

test('binds returned WDP entities and ignores duplicate or stale layer clicks', async () => {
  const { app, roam, calls, scene } = createMockApp()
  const clicks = new Map()
  const hovers = new Map()
  const add = app.Scene.Add
  app.Scene.Add = async (entity, options) => {
    await add(entity, options)
    return { success: true, result: [{ object: {
      onClick(fn) { clicks.set(entity.options.customId, fn) },
      onMouseEnter(fn) { hovers.set(entity.options.customId, fn) }
    } }] }
  }
  const campus = createCampusInteraction({ app, roam })
  await campus.init()
  await Promise.all([clicks.get('campus-label-scl')(), clicks.get('campus-building-scl')()])
  assert.equal(calls.filter(call => call[0] === 'hold').length, 1)
  await clicks.get('campus-facade-1')()
  hovers.get('campus-room-label-102')()
  assert.equal(calls.at(-1)[1], 'campus-room-102')
  assert.equal(calls.at(-1)[2].rangeStyle.color, 'FFC53D')
  await clicks.get('campus-room-label-102')()
  await clicks.get('campus-room-105')()
  await clicks.get('campus-label-jg')()
  assert.equal(campus.getState().room.no, '102')
  assert.equal(campus.getState().devices.length, 2)
  assert.equal(scene.filter(entity => entity.type === 'Window').length, 2)
  await campus.setTheme('space')
  assert.equal(scene.some(entity => entity.type === 'Window'), false)
})

test('resolves image names under the COS directory without treating filename characters as URL delimiters', () => {
  assert.equal(cosImageUrl('楼 #1.png', 'https://images.example.com/729/yicang'),
    'https://images.example.com/729/yicang/%E6%A5%BC%20%231.png')
})

test('switches native building backgrounds between COS and the deployed site', () => {
  const env = { VITE_COS_BASE_URL: 'https://images.example.com/729/yicang/', BASE_URL: '/campus/' }
  assert.deepEqual(buildingLabelImages(env), {
    normal: 'https://images.example.com/729/yicang/building-label.png',
    hover: 'https://images.example.com/729/yicang/building-label-hover.png'
  })
  const local = buildingLabelImages({ ...env, VITE_BUILDING_LABEL_SOURCE: 'local' }, 'https://campus.example.com')
  assert.deepEqual(local, {
    normal: 'https://campus.example.com/campus/scene/building-label.png',
    hover: 'https://campus.example.com/campus/scene/building-label-hover.png'
  })
})

test('public room theme markers keep both COS images and align the two text rows above the pin', () => {
  const images = roomLabelImages({ VITE_COS_BASE_URL: 'https://images.example.com/campus' })
  const { panel, marker, text, specific, hitOffset } = spaceLabelStyle('理科楼', images)
  assert.equal(marker.markerNormalUrl, 'https://images.example.com/campus/room-label.png')
  assert.equal(marker.markerActivateUrl, 'https://images.example.com/campus/room-label-hover.png')
  assert.equal(panel.offset[0] + marker.markerSize[0] / 2, 0)
  assert.equal(panel.offset[1], marker.markerSize[1] + marker.markerOffset[1])
  assert.deepEqual(hitOffset, [panel.offset[0], -panel.offset[1]])
  assert.equal(text.height + specific.content2.height, panel.height)
})

test('aligns the native marker pin with the roof and keeps label hits above the anchor', () => {
  const images = buildingLabelImages({ VITE_COS_BASE_URL: 'https://images.example.com/' })
  for (const { name } of CAMPUS_BUILDINGS) {
    const { panel, marker, text, hitOffset } = buildingLabelStyle(name, images)
    const [, right, , left] = text.padding.split(' ').map(Number)
    assert.ok(left >= panel.width * 0.19)
    assert.ok(text.width - left - right >= name.length * 16)
    assert.deepEqual(panel.background, ['00000000', ''])
    assert.equal(marker.markerNormalUrl, images.normal)
    assert.equal(marker.markerActivateUrl, images.hover)
    assert.equal(panel.offset[0] + marker.markerSize[0] / 2, 0)
    assert.equal(marker.markerSize[1] + marker.markerOffset[1], 48)
    assert.equal(panel.offset[1], 48)
    assert.deepEqual(hitOffset, [panel.offset[0], -panel.offset[1]])
    assert.equal(hitOffset[1] + text.height, -16)
  }
})

test('falls back to plain labels instead of passing inline or loopback images to WDP', t => {
  const warn = t.mock.method(console, 'warn', () => {})
  for (const url of ['', 'data:image/png;base64,AA==', 'http://localhost:5173/']) {
    assert.equal(buildingLabelImages({ VITE_COS_BASE_URL: url }), null)
  }
  assert.equal(buildingLabelImages({ VITE_BUILDING_LABEL_SOURCE: 'local' }, 'http://127.0.0.1:5173'), null)
  assert.equal(warn.mock.callCount(), 4)
})

test('anchors each full building name to its rooftop as a native POI', async () => {
  const { app, roam, scene } = createMockApp()
  await createCampusInteraction({ app, roam }).init()
  for (const { id, name, polygon, roof } of CAMPUS_BUILDINGS) {
    const poi = scene.find(entity => entity.options.customId === `campus-label-${id}`)
    assert.equal(poi.type, 'CustomPoi')
    assert.deepEqual(poi.options.location, [...polygonStats(polygon).center, 0])
    assert.deepEqual(poi.addOptions.calculateCoordZ, { coordZRef: 'altitude', coordZOffset: roof })
    const { labelContent, labelStyle, generalLabelStyle } = poi.options.poiStyle
    assert.deepEqual(labelContent, [name])
    const [, right, , left] = generalLabelStyle.padding.split(' ').map(Number)
    assert.ok(labelStyle.width - left - right >= name.length * generalLabelStyle.fontSize)
    assert.equal(labelStyle.background[1], '')
    assert.equal(poi.options.visible2D.camera.hideDistance, 1500)
  }
})

test('confirms a split without a Customize reply and allows retrying a failed restore', async () => {
  const { app, roam } = createMockApp()
  const campus = createCampusInteraction({ app, roam, notify() {} })
  await campus.enterBuilding('scl')
  app.Customize.Run = () => new Promise(() => {})
  app.Tools.Coordinate.TransformPointsByCoordZRef = async () => ({ success: true, result: { points: [[111, 30, 52.61]] } })
  await campus.explodeFloor(1)
  assert.equal(campus.getState().stage, 'floor')
  let attempts = 0
  app.Customize.Run = async () => ({ success: ++attempts === 2 })
  await campus.reset()
  assert.equal(campus.getState().stage, 'floor')
  await campus.reset()
  assert.equal(attempts, 2)
  assert.equal(campus.getState().stage, 'overview')
})

test('normalizes wrapped screen projection results', () => {
  assert.deepEqual(normalizeScreenPositions({ to: [[1, 2], { x: 3, y: 4 }] }), [[1, 2], [3, 4]])
  assert.deepEqual(normalizeScreenPositions({ 1: [5, 6], 0: [7, 8] }), [[7, 8], [5, 6]])
  assert.deepEqual(normalizeScreenPositions([[NaN, 1]]), [null])
})

test('projects the visible first-floor facade even when its endpoints lie off screen', async () => {
  const { app } = createMockApp()
  app.Tools.Coordinate.GISToScreenPos = async () => ({
    success: true, result: { to: [[1271.97, 612.06], [1526.37, 612.06], [1271.97, 357.38]] }
  })
  const project = await createProjector(app, {
    location: [111.31120600654, 30.72351289486, 68.626],
    rotation: { pitch: -2.582146, yaw: 3.799155 }
  })
  const [x, y] = project([111.31155, 30.7235, 55.5])
  assert.ok(Math.abs(x - 1243.54) < 3 && Math.abs(y - 1054.10) < 3)
  assert.ok(project([111.311702213, 30.72401763, 52.61])[0] < 0)
  assert.equal(project([111.31, 30.7235, 55.5]), null)
})
