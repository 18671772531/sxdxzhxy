import { CAMPUS_POLYGON } from '../../config/scene/campus-boundary.js'
import { toMeters } from '../../utils/scene/geo.js'
import { resultOf } from './wdp.js'

const BOUNDARY_ID = 'campus-boundary'

async function boundaryElevation(app) {
  // 最长边超过 300 米，不能只采样拐点，否则会遗漏中间低洼路段。
  const points = []
  for (let i = 1; i < CAMPUS_POLYGON.length; i++) {
    const start = CAMPUS_POLYGON[i - 1]
    const end = CAMPUS_POLYGON[i]
    const count = Math.ceil(Math.hypot(...toMeters(start, end)) / 25)
    for (let j = 0; j < count; j++) {
      const t = j / count
      points.push([start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t, 0])
    }
  }
  const terrain = resultOf(await app.Tools.Coordinate.TransformPointsByCoordZRef({
    points, coordZRef: 'ground', coordZOffset: 0
  }), '查询校区边界地面高度')
  const heights = terrain?.points?.map(point => point?.[2])
  if (heights?.length !== points.length || !heights.every(Number.isFinite)) {
    throw new Error('校区边界地面高度不完整')
  }
  return { base: Math.min(...heights), peak: Math.max(...heights) }
}

export async function showCampusBoundary(app) {
  const { base, peak } = await boundaryElevation(app)
  const existing = await app.Scene.GetByCustomId([BOUNDARY_ID])
  if (existing?.success && existing.result?.length) {
    for (const entity of existing.result) resultOf(await entity.Delete(), '删除原校园区域轮廓')
  }
  // 围栏从最低点起算，补足地形高差，使最高处仍露出 15 米。
  const range = new app.Range({
    polygon2D: { coordinates: [CAMPUS_POLYGON] },
    rangeStyle: {
      type: 'box_solid',
      fillAreaType: 'solid',
      height: peak - base + 15,
      strokeWeight: 2,
      color: '00ffff',
      fillAreaColor: '00ffff0d',
      bBlocked: false
    },
    entityName: '校园区域轮廓',
    customId: BOUNDARY_ID
  })
  resultOf(await app.Scene.Add(range, {
    calculateCoordZ: { coordZRef: 'altitude', coordZOffset: base }
  }), '添加校园区域轮廓')
}
