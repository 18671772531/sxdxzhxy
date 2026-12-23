import test from 'node:test'
import assert from 'node:assert/strict'
import { cameraHeightToZoom, gcj02ToWgs84, getMinimapFlight, loadAmap, wgs84ToGcj02 } from '../../src/services/scene/minimap.js'

test('校园坐标转为高德坐标后可近似还原', () => {
  const original = [111.31122572607077, 30.726104468911927]
  const converted = wgs84ToGcj02(...original)
  assert.notDeepEqual(converted, original)
  const restored = gcj02ToWgs84(...converted)
  assert.ok(Math.abs(restored[0] - original[0]) < 0.00005)
  assert.ok(Math.abs(restored[1] - original[1]) < 0.00005)
})

test('小地图定位以点击处的实际地表为中心，保留水平朝向并拉近镜头', async () => {
  const click = wgs84ToGcj02(111.3119, 30.7237)
  const coordinate = {
    async TransformPointsByCoordZRef({ points, coordZRef, coordZOffset }) {
      const [[lng, lat]] = points
      assert.ok(Math.abs(lng - 111.3119) < 0.00005)
      assert.ok(Math.abs(lat - 30.7237) < 0.00005)
      assert.equal(coordZRef, 'surface')
      assert.equal(coordZOffset, 0)
      return { success: true, result: { points: [[lng, lat, 88.1]] } }
    }
  }
  const app = {
    Tools: { Coordinate: coordinate },
    CameraControl: {
      GetCameraPose: async () => ({ success: true, result: { location: [111, 30, 3400], rotation: { yaw: -72 } } })
    }
  }
  const flight = await getMinimapFlight(app, ...click)
  assert.deepEqual(flight, {
    targetPosition: [...gcj02ToWgs84(...click), 88.1],
    rotation: { pitch: -45, yaw: -72 },
    distance: 300,
    flyTime: 1.5
  })
})

test('地表查询失败、高度或相机朝向无效时不生成飞行指令', async () => {
  const app = {
    Tools: { Coordinate: {} },
    CameraControl: { GetCameraPose: async () => ({ success: true, result: { rotation: {} } }) }
  }
  for (const response of [{ success: false }, { success: true, result: { points: [[111, 30, null]] } }]) {
    app.Tools.Coordinate.TransformPointsByCoordZRef = async () => response
    await assert.rejects(getMinimapFlight(app, 111, 30), /地表高度/)
  }
  app.Tools.Coordinate.TransformPointsByCoordZRef = async () => ({ success: true, result: { points: [[111, 30, 0]] } })
  await assert.rejects(getMinimapFlight(app, 111, 30), /相机朝向/)
})

test('中国境外坐标不转换，相机高度越高地图缩放越小', () => {
  assert.deepEqual(wgs84ToGcj02(-74, 40), [-74, 40])
  assert.deepEqual(gcj02ToWgs84(-74, 40), [-74, 40])
  assert.ok(cameraHeightToZoom(100, 30) > cameraHeightToZoom(10000, 30))
  assert.ok(cameraHeightToZoom(100, 30) <= 19)
  assert.ok(cameraHeightToZoom(10000000, 30) >= 4)
})

test('SDK 加载共享请求，失败后可重试', async () => {
  const previousWindow = globalThis.window
  const previousDocument = globalThis.document
  const scripts = []
  globalThis.window = { location: { origin: 'http://localhost:5173' } }
  globalThis.document = {
    createElement: () => ({ remove() { this.removed = true } }),
    head: { appendChild: script => scripts.push(script) }
  }
  try {
    const first = loadAmap('test-key', '/_AMapService')
    assert.equal(loadAmap('test-key', '/_AMapService'), first)
    assert.equal(scripts.length, 1)
    assert.equal(window._AMapSecurityConfig.serviceHost, 'http://localhost:5173/_AMapService')
    scripts[0].onerror()
    await assert.rejects(first, /高德地图加载失败/)
    assert.equal(scripts[0].removed, true)

    const retry = loadAmap('test-key', 'https://maps.example.org/_AMapService')
    assert.equal(window._AMapSecurityConfig.serviceHost, 'https://maps.example.org/_AMapService')
    assert.equal(scripts.length, 2)
    window.AMap = { Map: class {} }
    const callback = new URL(scripts[1].src).searchParams.get('callback')
    window[callback]()
    assert.equal(await retry, window.AMap)
    assert.equal(window[callback], undefined)
  } finally {
    globalThis.window = previousWindow
    globalThis.document = previousDocument
  }
})
