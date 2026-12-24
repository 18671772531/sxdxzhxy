import test from 'node:test'
import assert from 'node:assert/strict'
import { CAMPUS_POLYGON } from '../../src/config/scene/campus-boundary.js'
import { campusImage, compassRadius, getMinimapFlight, minimapLocation, projectMinimap } from '../../src/services/scene/minimap.js'

test('校园影像和圆形视窗完整覆盖校园边界，北上东右', () => {
  const { x, y, width, height } = campusImage
  for (const point of CAMPUS_POLYGON) {
    const [u, v] = projectMinimap(point)
    assert.ok(u >= x && u <= x + width && v >= y && v <= y + height)
    assert.ok(Math.hypot(u, v) < compassRadius)
  }
  const [u, v] = projectMinimap([111.3119, 30.7237])
  const [east, north] = projectMinimap([111.312, 30.7238])
  assert.ok(east > u && north < v)
})

test('临时影像中的体育学院、大学路路口与南端道路均落在对应地物附近', () => {
  const { x, y, width, height } = campusImage
  // 在 2466 × 2862 影像中量取控制点，临时图允许 10 米偏差。
  for (const [pixelX, pixelY, lng, lat] of [
    [842, 962, 111.30907225, 30.72755124],
    [638, 1490, 111.30757, 30.72426],
    [347, 2774, 111.3054967, 30.716344]
  ]) {
    const [u, v] = projectMinimap([lng, lat])
    assert.ok(Math.hypot(x + width * pixelX / 2466 - u, y + height * pixelY / 2862 - v) < 10)
  }
})

test('校内点击还原原始 WGS84 坐标，校外和边界凹口不能触发定位', async () => {
  const position = [111.3119, 30.7237]
  assert.deepEqual(minimapLocation(...projectMinimap(position)), position)
  for (const point of [[111.311, 30.732], [111.318, 30.718], [111, 30]]) {
    assert.equal(minimapLocation(...projectMinimap(point)), null)
    await assert.rejects(getMinimapFlight({}, ...point), /校园范围/)
  }
})

test('小地图定位以点击处的实际地表为中心，保留水平朝向并拉近镜头', async () => {
  const click = [111.3119, 30.7237]
  const coordinate = {
    async TransformPointsByCoordZRef({ points, coordZRef, coordZOffset }) {
      assert.deepEqual(points, [[...click, 0]])
      assert.equal(coordZRef, 'surface')
      assert.equal(coordZOffset, 0)
      return { success: true, result: { points: [[...click, 88.1]] } }
    }
  }
  const app = {
    Tools: { Coordinate: coordinate },
    CameraControl: {
      GetCameraPose: async () => ({ success: true, result: { rotation: { yaw: -72 } } })
    }
  }
  assert.deepEqual(await getMinimapFlight(app, ...click), {
    targetPosition: [...click, 88.1],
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
  const click = [111.3119, 30.7237]
  for (const response of [{ success: false }, { success: true, result: { points: [[...click, null]] } }]) {
    app.Tools.Coordinate.TransformPointsByCoordZRef = async () => response
    await assert.rejects(getMinimapFlight(app, ...click), /地表高度/)
  }
  app.Tools.Coordinate.TransformPointsByCoordZRef = async () => ({ success: true, result: { points: [[...click, 0]] } })
  await assert.rejects(getMinimapFlight(app, ...click), /相机朝向/)
})
