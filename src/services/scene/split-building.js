import { resultOf } from './wdp.js'

export class UnconfirmedSplitError extends Error {}

// 当前云端会执行 Customize.Run 但不一定回传结果，使用拆层后暴露的地面确认执行效果。
export async function splitBuilding(app, detail, floor) {
  const restoring = floor === null
  const index = restoring ? detail.levels.length - 1 : floor - 1
  const probe = detail.probes.find(item => index < item.through) || detail.probes.at(-1)
  const request = app.Customize.Run('CustomAPI_SplitBuildings', 'EC_SplitBuildByName', {
    guid: '', build_id: detail.buildId, floor: restoring ? '999' : String(floor)
  })
  let timer
  let timeout
  let stopped = false
  const confirmation = new Promise((resolve, reject) => {
    async function checkSurface() {
      try {
        const response = await app.Tools.Coordinate.TransformPointsByCoordZRef({
          points: [probe.position], coordZRef: 'surface', coordZOffset: 0
        })
        const z = response?.result?.points?.[0]?.[2]
        if (response?.success && Math.abs(z - detail.levels[index]) < 0.8) return resolve()
        if (!stopped) timer = setTimeout(checkSurface, 300)
      } catch (error) {
        reject(new UnconfirmedSplitError('无法查询楼层模型高度', { cause: error }))
      }
    }
    timer = setTimeout(checkSurface, 350)
    timeout = setTimeout(() => reject(new UnconfirmedSplitError('未确认楼层模型切换，请检查云场景')), 5000)
  })
  try {
    const ack = Promise.resolve(request).then(response => {
      if (response?.success === undefined) return confirmation
      resultOf(response, restoring ? '复原楼层' : '楼层拆解')
    })
    await Promise.race([ack, confirmation])
  } finally {
    stopped = true
    clearTimeout(timer)
    clearTimeout(timeout)
  }
}
