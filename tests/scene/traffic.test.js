import test from 'node:test'
import assert from 'node:assert/strict'
import { createTraffic } from '../../src/services/scene/traffic.js'

test('hides only the configured road group and serializes shared toggles', async () => {
  const changes = []
  const state = {}
  const scene = {
    async GetByEids(ids) {
      return { success: true, result: [
        { eid: 'other', SetVisible: () => assert.fail('unrelated path') },
        { eid: ids[0], async SetVisible(flag) { changes.push(flag); return { success: true } } }
      ] }
    }
  }
  const traffic = createTraffic(scene, state)
  await traffic.init()
  assert.equal(state.visible, false)
  await Promise.all([traffic.toggle(), traffic.toggle()])
  assert.equal(state.visible, true)
  await traffic.toggle()
  assert.deepEqual(changes, [false, true, false])
})

test('does not claim visibility changed on a missing entity or failed command', async () => {
  const state = { visible: false }
  const scene = { async GetByEids() { return { success: true, result: [] } } }
  const traffic = createTraffic(scene, state)
  await assert.rejects(traffic.init(), /未找到道路路径/)
  scene.GetByEids = async ([eid]) => ({ success: true, result: [{ eid, SetVisible: async () => ({ success: false }) }] })
  await assert.rejects(traffic.toggle(), /切换路况失败/)
  assert.deepEqual(state, { busy: false, visible: false })
})
