import { shallowRef, watch } from 'vue'
import { dtpScene } from '@/services/scene/dtp-scene'
import { createProjector, resultOf } from '@/services/scene/wdp'
import { CONSTRUCTION_SITES } from '@/config/scene/campus-themes'
import { toMeters } from '@/utils/scene/geo'

export function useSceneLabels(state) {
  const labels = shallowRef([])
  watch([state, dtpScene.ready], ([current, ready], _, onCleanup) => {
    labels.value = []
    if (!ready || current.busy || current.theme !== 'construction') return
    const points = CONSTRUCTION_SITES.map(site => ({ site, coordinate: [...site.center, site.roof ?? 75], distance: 360 }))
    let stopped = false
    let timer
    let previousPose
    let project
    onCleanup(() => {
      stopped = true
      clearTimeout(timer)
    })

    async function refresh() {
      try {
        const { app, videoEl: video } = dtpScene
        if (!video?.videoWidth || !video.videoHeight || document.hidden) return
        const pose = resultOf(await app.CameraControl.GetCameraPose(), '获取场景视角')
        if (stopped) return
        const key = JSON.stringify([pose.location, pose.rotation, video.videoWidth, video.videoHeight])
        if (key !== previousPose) {
          project = await createProjector(app, pose)
          previousPose = key
        }
        if (stopped) return
        const rect = video.getBoundingClientRect()
        if (!rect.width || !rect.height) return
        const projected = points.flatMap(item => {
          if (item.distance && Math.hypot(...toMeters(pose.location, item.coordinate), pose.location[2] - item.coordinate[2]) > item.distance) return []
          const point = project(item.coordinate)
          if (!point || point[0] < 0 || point[1] < 0 || point[0] > video.videoWidth || point[1] > video.videoHeight) return []
          return [{
            ...item,
            fromCenter: Math.hypot(point[0] - video.videoWidth / 2, point[1] - video.videoHeight / 2),
            left: rect.left + point[0] * rect.width / video.videoWidth,
            top: rect.top + point[1] * rect.height / video.videoHeight
          }]
        })
        // 近景只播放镜头中心最近的一路工地监控。
        labels.value = projected.sort((a, b) => a.fromCenter - b.fromCenter).slice(0, 1)
      } catch (error) {
        if (!stopped) {
          labels.value = []
          console.warn('[校园交互] 场景标签投影失败：', error)
        }
      } finally {
        if (!stopped) timer = setTimeout(refresh, 250)
      }
    }
    void refresh()
  }, { immediate: true })
  return labels
}
