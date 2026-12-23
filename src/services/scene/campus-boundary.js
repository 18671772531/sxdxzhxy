import { CAMPUS_POLYGON } from '../../config/scene/campus-boundary.js'

const BOUNDARY_ID = 'campus-boundary'

export async function showCampusBoundary(app) {
  const existing = await app.Scene.GetByCustomId([BOUNDARY_ID])
  if (existing?.success && existing.result?.length) {
    for (const entity of existing.result) await entity.Delete()
  }
  const range = new app.Range({
    polygon2D: { coordinates: [CAMPUS_POLYGON] },
    rangeStyle: {
      type: 'loop_line',
      fillAreaType: 'solid',
      height: 15,
      strokeWeight: 2,
      color: '#00FFFF',
      fillAreaColor: '#808000',
      bBlocked: false
    },
    entityName: '校园区域轮廓',
    customId: BOUNDARY_ID
  })
  const result = await app.Scene.Add(range, {
    calculateCoordZ: { coordZRef: 'Surface', coordZOffset: 1 }
  })
  if (!result?.success) throw new Error(result?.message || '添加校园区域轮廓失败')
}
