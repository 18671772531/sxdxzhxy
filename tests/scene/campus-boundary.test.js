import test from 'node:test'
import assert from 'node:assert/strict'
import { CAMPUS_POLYGON } from '../../src/config/scene/campus-boundary.js'
import { showCampusBoundary } from '../../src/services/scene/campus-boundary.js'

test('replaces the previous outline and adds a closed campus polygon', async () => {
  const calls = []
  const app = {
    Scene: {
      async GetByCustomId(ids) {
        calls.push(['get', ids])
        return { success: true, result: [{ async Delete() { calls.push(['delete']) } }] }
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
  assert.deepEqual(calls[2][1].options.polygon2D.coordinates, [CAMPUS_POLYGON])
  assert.equal(calls[2][1].options.rangeStyle.type, 'loop_line')
  assert.deepEqual(calls[2][2], { calculateCoordZ: { coordZRef: 'Surface', coordZOffset: 1 } })
})

test('reports a failed outline add', async () => {
  const app = {
    Scene: {
      async GetByCustomId() { return { success: true, result: [] } },
      async Add() { return { success: false, message: 'add failed' } }
    },
    Range: class {}
  }
  await assert.rejects(showCampusBoundary(app), /add failed/)
})
