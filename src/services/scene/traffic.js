import { resultOf } from './wdp.js'

// 场景中的“道路路径”是一个组合实体，不要按类型批量切换其他 Path。
const TRAFFIC_EID = '921043657560162304'

export function createTraffic(scene, state) {
  let entity
  async function setVisible(visible) {
    if (state.busy) return
    state.busy = true
    try {
      if (!entity) {
        const items = resultOf(await scene.GetByEids([TRAFFIC_EID]), '查询路况路径')
        entity = items?.find(item => item.eid === TRAFFIC_EID)
        if (!entity) throw new Error('当前场景未找到道路路径')
      }
      resultOf(await entity.SetVisible(visible), '切换路况')
      state.visible = visible
    } finally {
      state.busy = false
    }
  }
  return { init: () => setVisible(false), toggle: () => setVisible(!state.visible) }
}
