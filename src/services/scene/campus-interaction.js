import { BUILDING_DETAILS, EYE_HEIGHT } from '../../config/scene/campus-detail.js'
import { CAMPUS_BUILDINGS } from '../../config/scene/campus-geo.js'
import { PROPERTY_VIEWS, THEME_VIEW } from '../../config/scene/campus-themes.js'
import { polygonStats } from '../../utils/scene/geo.js'
import { createCampusLayers } from './campus-layers.js'
import { deviceWindowAnchors } from './device-window.js'
import { attendancePoints } from './campus-themes.js'
import { attachPicker } from './scene-picker.js'
import { splitBuilding, UnconfirmedSplitError } from './split-building.js'
import { resultOf } from './wdp.js'

export function initialCampusState() {
  return { theme: 'overview', people: [], stage: 'overview', building: null, floor: null, hasRooms: false, room: null, devices: [], busy: false }
}

const themeView = theme => PROPERTY_VIEWS[theme] ?? THEME_VIEW

export function createCampusInteraction({ app, roam, notify = (type, message) => console.warn(message) }) {
  const state = initialCampusState()
  const listeners = new Set()
  const activeLayer = () => state.stage === 'overview' ? state.theme : state.stage
  const layers = createCampusLayers(app, activate, () => state.busy ? null : activeLayer())
  let initialized
  let splitModel
  let pendingTheme

  function emit() {
    listeners.forEach(listener => listener({ ...state }))
  }

  function init() {
    if (!initialized) {
      initialized = layers.overview().catch(error => {
        initialized = null
        throw error
      })
    }
    return initialized
  }

  function activate(key) {
    if (state.busy) return
    const [kind, value] = key.split(':')
    if (kind === 'person' && state.theme === 'attendance') {
      return transition('查看人员信息', () => layers.togglePerson(activeLayer(), value))
    }
    if (kind === 'split' && state.theme === 'attendance') {
      return locatePerson(state.people.find(person => person.id === value))
    }
    if (kind === 'site' && state.stage === 'overview') {
      const site = layers.shapes().find(shape => shape.key === key)
      return transition('定位区域', async () => {
        resultOf(await app.CameraControl.FlyTo({
          targetPosition: [...site.center, site.top], rotation: { pitch: -45, yaw: 0 }, distance: 220, flyTime: 1
        }), '定位区域')
      })
    }
    if (kind === 'building' && state.stage === 'overview') return enterBuilding(value)
    if (kind === 'floor' && state.stage === 'building') return explodeFloor(Number(value))
    if (kind === 'room' && state.stage === 'floor') return enterRoom(value)
  }

  async function setCameraPose({ location, rotation }) {
    resultOf(await app.CameraControl.SetCameraPose({ location, rotation, flyTime: 1 }), '切换视角')
  }

  async function captureCamera() {
    if (state.busy) throw new Error('镜头切换中，请稍后再取')
    await roam.hold('camera-debug')
    const pose = resultOf(await app.CameraControl.GetCameraPose(), '读取镜头')
    const { location, rotation } = pose ?? {}
    if (!Array.isArray(location) || location.length !== 3 || !location.every(Number.isFinite) ||
        !Number.isFinite(rotation?.pitch) || !Number.isFinite(rotation?.yaw) ||
        (rotation.roll != null && !Number.isFinite(rotation.roll))) {
      throw new Error('镜头坐标或角度无效，请重新获取')
    }
    const { pitch, yaw, roll } = rotation
    return { location: [...location], rotation: roll == null ? { pitch, yaw } : { pitch, yaw, roll } }
  }

  async function restoreSplit() {
    if (!splitModel) return
    await splitBuilding(app, splitModel, null)
    splitModel = null
  }

  function clearBuildingLayers() {
    return Promise.all([layers.clear('room'), layers.clear('floor'), layers.clear('building')])
  }

  // SDK 原生事件和投影拾取可能命中同一次点击。串行切换，确认成功后才发布新层级。
  async function transition(action, task, rollback) {
    if (state.busy) return
    state.busy = true
    layers.hover(null)
    emit()
    try {
      const next = await task()
      Object.assign(state, next)
    } catch (error) {
      console.warn(`[校园交互] ${action}失败：`, error)
      notify('error', `${action}失败，请稍后重试`)
      try {
        await rollback?.(error)
      } catch (recoveryError) {
        console.warn('[校园交互] 恢复图层失败：', recoveryError)
        notify('error', '场景恢复失败，请返回全局重试')
      }
    } finally {
      state.busy = false
      emit()
      if (pendingTheme) {
        const theme = pendingTheme
        pendingTheme = null
        await setTheme(theme)
      }
    }
  }

  function setTheme(theme) {
    // 切页或快速切换标签时，等正在执行的拆楼/图层请求结束，只应用最后一次选择。
    if (state.busy) {
      pendingTheme = theme
      return
    }
    if (theme === state.theme) return state.stage === 'overview' ? undefined : reset()
    const previous = activeLayer()
    return transition('切换场景专题', async () => {
      await init()
      await roam.hold()
      const people = theme === 'attendance' ? attendancePoints() : []
      if (theme === 'attendance') await layers.attendance(people)
      else if (theme !== 'overview') await layers.thematic(theme)
      if (theme !== 'overview') await setCameraPose(themeView(theme))
      await layers.visible(previous, false)
      if (theme === 'overview') await layers.visible('overview', true)
      await restoreSplit()
      await clearBuildingLayers()
      if (state.theme !== 'overview') await layers.clear(state.theme)
      if (theme === 'overview') roam.release()
      return { ...initialCampusState(), theme, people }
    }, async () => {
      if (theme !== 'overview') await layers.clear(theme)
      else await layers.visible('overview', false)
      await layers.visible(previous, true)
      if (previous === 'overview') roam.release()
    })
  }

  async function locatePerson(person) {
    if (state.busy || state.stage !== 'overview' || !state.people.includes(person) || !person.building) {
      return notify('warning', '请在人员分布中选择室内人员')
    }
    await enterBuilding(person.building)
    if (state.theme === 'attendance' && state.stage === 'building' && state.building.id === person.building) {
      await explodeFloor(person.floor)
    }
  }

  function indoorPeople(floor, room) {
    return state.people.filter(person => person.building === state.building.id &&
      person.floor === floor && (!room || person.room === room))
  }

  function enterBuilding(id) {
    const building = CAMPUS_BUILDINGS.find(item => item.id === id)
    if (!building || state.stage !== 'overview') return notify('warning', '请在全局视角选择有效楼栋')
    const detail = BUILDING_DETAILS[id]
    return transition('进入楼栋', async () => {
      await init()
      await roam.hold()
      await layers.visible(state.theme, false)
      if (detail) {
        await setCameraPose(detail.sideView)
        await layers.facade(detail)
      } else {
        const { center } = polygonStats(building.polygon)
        resultOf(await app.CameraControl.FlyTo({
          targetPosition: [...center, building.ground], rotation: { pitch: -30, yaw: 0 }, distance: 400, flyTime: 1
        }), '定位楼栋')
        notify('info', '该楼栋暂未接入分层模型，暂不支持楼层拆解')
      }
      return { stage: 'building', building: { id, name: building.name, explodable: !!detail } }
    }, async () => {
      if (state.theme === 'overview') roam.release()
      await layers.visible(state.theme, true)
    })
  }

  function explodeFloor(floor) {
    const detail = BUILDING_DETAILS[state.building?.id]
    if (state.stage !== 'building' || !detail || !Number.isInteger(floor) || floor < 1 || floor >= detail.levels.length) {
      return notify('warning', '当前楼栋未配置该楼层')
    }
    const rooms = detail.rooms[floor] || []
    return transition('楼层拆解', async () => {
      await layers.visible('building', false)
      await splitBuilding(app, detail, floor)
      splitModel = detail
      await setCameraPose(detail.topView)
      await layers.rooms(rooms, state.theme, indoorPeople(floor))
      if (!rooms.length) notify('info', `${floor}F 暂无房间空间数据`)
      return { stage: 'floor', floor, hasRooms: !!rooms.length }
    }, async error => {
      // 未收到回执且探测失败时，模型仍可能已拆开；明确拒绝的请求则不必复原。
      if (error instanceof UnconfirmedSplitError) splitModel = detail
      await layers.visible('building', true)
      await restoreSplit()
      await setCameraPose(detail.sideView)
    })
  }

  function enterRoom(no) {
    const detail = BUILDING_DETAILS[state.building?.id]
    const room = detail?.rooms[state.floor]?.find(item => item.no === no)
    if (state.stage !== 'floor' || !room) return notify('warning', '当前楼层未配置该房间')
    return transition('进入房间', async () => {
      await layers.visible('floor', false)
      await setCameraPose({ location: [...room.eye.position, room.ground + EYE_HEIGHT], rotation: room.eye.rotation })
      const showDevices = state.theme !== 'attendance' && state.theme !== 'construction'
      const anchors = showDevices ? await deviceWindowAnchors(app.Scene, room, detail.levels[state.floor]) : null
      const devices = room.devices.map(device => ({
        ...device, location: `${state.floor}F ${no}`, coordinate: anchors?.get(device.eid)
      }))
      if (showDevices) await layers.deviceWindows(devices)
      else if (state.theme === 'attendance') await layers.roomPeople(indoorPeople(state.floor, no))
      return {
        stage: 'room',
        room: { no, type: room.type, area: Number(polygonStats(room.polygon).area.toFixed(1)) },
        devices
      }
    }, () => Promise.all([layers.clear('room'), layers.visible('floor', true), setCameraPose(detail.topView)]))
  }

  function reset() {
    return transition('返回全局', async () => {
      if (state.theme !== 'overview') await setCameraPose(themeView(state.theme))
      await restoreSplit()
      await layers.visible(state.theme, true)
      await clearBuildingLayers()
      if (state.theme === 'overview') roam.release()
      return { ...initialCampusState(), theme: state.theme, people: state.people }
    })
  }

  function back() {
    const detail = BUILDING_DETAILS[state.building?.id]
    if (state.stage === 'room') {
      return transition('返回楼层', async () => {
        await setCameraPose(detail.topView)
        await layers.visible('floor', true)
        await layers.clear('room')
        return { stage: 'floor', room: null, devices: [] }
      })
    }
    if (state.stage === 'floor') {
      return transition('返回楼栋', async () => {
        await restoreSplit()
        await setCameraPose(detail.sideView)
        await layers.visible('building', true)
        await layers.clear('floor')
        return { stage: 'building', floor: null, hasRooms: false }
      })
    }
    if (state.stage === 'building') return reset()
  }

  return {
    init, setTheme, locatePerson, enterBuilding, explodeFloor, enterRoom, back, reset,
    captureCamera,
    releaseCamera: () => roam.release('camera-debug'),
    disconnect() {
      pendingTheme = null
      listeners.clear()
      layers.disconnect()
    },
    getState: () => ({ ...state }),
    subscribe(listener) {
      listeners.add(listener)
      listener({ ...state })
      return () => listeners.delete(listener)
    },
    attachPointer(element, toPoint) {
      return attachPicker({ app, element, toPoint, getShapes: layers.shapes, hover: layers.hover, activate })
    }
  }
}
