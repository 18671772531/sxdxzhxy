import { toMeters } from '../../utils/scene/geo.js'
import { createProjector, resultOf } from './wdp.js'

export function pointInPolygon(point, polygon) {
  const [x, y] = point
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i]
    const [xj, yj] = polygon[j]
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

// bottom/top 为同序的屏幕坐标点；closed=false 表示折线立面（只有侧面）。
export function prismFaces(bottom, top, closed = true) {
  const faces = closed ? [bottom, top] : []
  const count = closed ? bottom.length : bottom.length - 1
  for (let i = 0; i < count; i++) {
    const next = (i + 1) % bottom.length
    faces.push([bottom[i], bottom[next], top[next], top[i]])
  }
  return faces
}

// targets: [{ key, faces: [[[x,y],...], ...], depth }]，命中多个时取离相机最近的。
export function hitTest(point, targets) {
  let best = null
  for (const target of targets) {
    if (!target.faces.some(face => face.every(Boolean) && pointInPolygon(point, face))) continue
    if (!best || target.depth < best.depth) best = target
  }
  return best
}

async function projectShapes(app, shapes, pose) {
  const project = await createProjector(app, pose)
  const camera = pose.location
  return shapes.map(({ key, polygon, closed, bottom, top, center, label }) => {
    const ring = z => polygon.map(([x, y]) => project([x, y, z]))
    const faces = polygon ? prismFaces(ring(bottom), ring(top), closed) : []
    const depth = Math.hypot(...toMeters(camera, center), camera[2] - top)
    const anchor = label && project([...center, label.altitude])
    if (anchor && depth <= label.distance) {
      const x = anchor[0] + label.offset[0]
      const y = anchor[1] + label.offset[1]
      faces.push([[x, y], [x + label.width, y], [x + label.width, y + label.height], [x, y + label.height]])
    }
    return { key, faces, depth }
  })
}

export function attachPicker({ app, element, toPoint, getShapes, hover, activate }) {
  let cache
  let down
  let pending
  let running = false
  let timer
  let nextHoverAt = 0
  let sequence = 0

  async function pick(point) {
    const shapes = getShapes()
    if (!shapes.length) return null
    const pose = resultOf(await app.CameraControl.GetCameraPose(), '读取相机位置')
    const key = JSON.stringify([pose.location, pose.rotation, element.clientWidth, element.clientHeight])
    if (cache?.shapes !== shapes || cache.key !== key) {
      cache = { shapes, key, targets: projectShapes(app, shapes, pose) }
    }
    try {
      const targets = await cache.targets
      return getShapes() === shapes ? hitTest(point, targets)?.key : null
    } catch (error) {
      cache = null
      throw error
    }
  }

  function scheduleHover() {
    if (running || timer || !pending) return
    const delay = nextHoverAt - Date.now()
    if (delay > 0) timer = setTimeout(updateHover, delay)
    else void updateHover()
  }

  async function updateHover() {
    timer = null
    if (!pending) return
    const current = sequence
    const point = pending
    nextHoverAt = Date.now() + 100
    pending = null
    running = true
    try {
      const target = await pick(point)
      if (current === sequence) hover(target)
    } catch (error) {
      console.warn('[校园交互] 悬停拾取失败：', error)
    } finally {
      running = false
      scheduleHover()
    }
  }

  function cancel() {
    sequence++
    clearTimeout(timer)
    timer = null
    down = pending = null
    hover(null)
  }
  function move(event) {
    if (down && Math.hypot(event.clientX - down.x, event.clientY - down.y) > 6) down = null
    if (event.buttons) return
    pending = toPoint(event)
    scheduleHover()
  }
  function press(event) {
    cancel()
    if (event.button === 0) down = { x: event.clientX, y: event.clientY }
  }
  async function release(event) {
    const start = down
    down = null
    if (!start || event.button !== 0 || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) return
    const current = sequence
    const point = toPoint(event)
    if (!point) return
    try {
      const key = await pick(point)
      if (key && current === sequence) await activate(key)
    } catch (error) {
      console.warn('[校园交互] 点击拾取失败：', error)
    }
  }
  const events = { pointermove: move, pointerdown: press, pointerup: release, pointerleave: cancel, pointercancel: cancel }
  for (const [name, handler] of Object.entries(events)) element.addEventListener(name, handler, true)
  return () => {
    cancel()
    for (const [name, handler] of Object.entries(events)) element.removeEventListener(name, handler, true)
  }
}
