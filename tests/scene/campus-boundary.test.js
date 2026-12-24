import test from 'node:test'
import assert from 'node:assert/strict'
import { CAMPUS_POLYGON } from '../../src/config/scene/campus-boundary.js'
import { showCampusBoundary } from '../../src/services/scene/campus-boundary.js'

function terrain(points) {
  return { success: true, result: { points: points.map(([lng, lat]) => [lng, lat, 52]) } }
}

test('replaces the outline with a closed fence from the lowest sample to 15 m above the highest ground', async () => {
  const calls = []
  const app = {
    Tools: { Coordinate: {
      async TransformPointsByCoordZRef({ points, coordZRef, coordZOffset }) {
        assert.equal(coordZRef, 'ground')
        assert.equal(coordZOffset, 0)
        const response = terrain(points)
        const mid = response.result.points.find(([x, y]) => !CAMPUS_POLYGON.some(([lng, lat]) => lng === x && lat === y))
        assert.ok(mid)
        mid[2] = 31.7
        return response
      }
    } },
    Scene: {
      async GetByCustomId(ids) {
        calls.push(['get', ids])
        return { success: true, result: [{ async Delete() { calls.push(['delete']); return { success: true } } }] }
      },
      async Add(entity, options) {
        calls.push(['add', entity, options])
        return { success: true }
      }
    },
    Range: class { constructor(options) { this.options = options } }
  }

  await showCampusBoundary(app)

  assert.deepEqual(CAMPUS_POLYGON.at(0), CAMPUS_POLYGON.at(-1))
  assert.deepEqual(calls.slice(0, 2), [['get', ['campus-boundary']], ['delete']])
  const { polygon2D, rangeStyle } = calls[2][1].options
  const { calculateCoordZ } = calls[2][2]
  assert.deepEqual(polygon2D.coordinates, [CAMPUS_POLYGON])
  assert.equal(rangeStyle.type, 'box_solid')
  assert.deepEqual(calculateCoordZ, { coordZRef: 'altitude', coordZOffset: 31.7 })
  assert.equal(calculateCoordZ.coordZOffset + rangeStyle.height, 52 + 15)
})

test('a missing terrain sample does not replace the existing boundary', async () => {
  const app = { Tools: { Coordinate: {
    async TransformPointsByCoordZRef({ points }) { return terrain(points.slice(1)) }
  } } }
  await assert.rejects(showCampusBoundary(app), /高度不完整/)
})

test('reports a failed outline add', async () => {
  const app = {
    Tools: { Coordinate: { async TransformPointsByCoordZRef({ points }) { return terrain(points) } } },
    Scene: {
      async GetByCustomId() { return { success: true, result: [] } },
      async Add() { return { success: false, message: 'add failed' } }
    },
    Range: class {}
  }
  await assert.rejects(showCampusBoundary(app), /add failed/)
})
