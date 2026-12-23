import { ref, reactive, shallowRef } from 'vue'
import { ElMessage } from 'element-plus'
import { createSceneRoam } from './scene-roam'
import { showCampusBoundary } from './campus-boundary'
import { createCampusInteraction, initialCampusState } from './campus-interaction'
import { createTraffic } from './traffic'

// 孪生场景云渲染配置（由 vite.config.js 的 define 注入，见 __DTP_RENDER_CONFIG__）
const dtpConfig = __DTP_RENDER_CONFIG__
/**
 * 孪生场景全局单例
 * 首次访问时初始化，之后在各页面间保持运行：
 * 切页只把场景容器挂到新页面的挂载位 / 隐藏，不重新下单、不重新加载。
 */
export const dtpScene = {
  app: null, // WdpApi 实例
  host: null, // 场景容器（<video> 的父节点）
  started: false, // 是否已发起初始化
  videoEl: null,
  timers: { wait: null, video: null, buffer: null, done: null },
  loading: ref(true),
  percent: ref(0),
  wait: ref(0),
  error: ref(''),
  ready: ref(false),
  traffic: reactive({ visible: false, busy: false }),
  campusState: shallowRef(initialCampusState()),
  campus: null
}
let sceneRoam = null
let traffic
let detachPointer

function reportError(error) {
  console.warn('[孪生场景]', error)
  ElMessage.error(error.message)
}

export function toggleTraffic() {
  if (!dtpScene.ready.value || !traffic) return ElMessage.warning('场景尚未就绪')
  return traffic.toggle().catch(reportError)
}

export function sceneScreenPoint(event) {
  const video = dtpScene.videoEl
  const rect = video?.getBoundingClientRect()
  if (!rect?.width || !rect.height || !video.videoWidth || !video.videoHeight) return null
  return [
    (event.clientX - rect.left) * video.videoWidth / rect.width,
    (event.clientY - rect.top) * video.videoHeight / rect.height
  ]
}

function bindPointer() {
  if (detachPointer || !dtpScene.campus || dtpScene.host.style.display === 'none') return
  detachPointer = dtpScene.campus.attachPointer(dtpScene.host, sceneScreenPoint)
}

function onSceneReady(event) {
  if (event?.result?.progress !== 100 || dtpScene.ready.value) return
  const { app } = dtpScene
  dtpScene.ready.value = true
  traffic = createTraffic(app.Scene, dtpScene.traffic)
  void traffic.init().catch(reportError)
  setScenePercent(98)
  finishSceneLoading()
  void showCampusBoundary(app).catch(reportError)
  void sceneRoam.start(app.CameraControl)
  dtpScene.campus = createCampusInteraction({
    app, roam: sceneRoam, notify: (type, message) => ElMessage({ type, message })
  })
  dtpScene.campus.subscribe(value => { dtpScene.campusState.value = value })
  void dtpScene.campus.init().then(bindPointer).catch(reportError)
}

// 仅允许进度前进，避免阶段回调乱序导致回退
function setScenePercent(pct) {
  if (pct > dtpScene.percent.value) dtpScene.percent.value = pct
}

function stopSceneTimers() {
  const t = dtpScene.timers
  clearInterval(t.wait)
  clearInterval(t.video)
  clearInterval(t.buffer)
  clearTimeout(t.done)
  t.wait = null
  t.video = null
  t.buffer = null
  t.done = null
}

function finishSceneLoading() {
  if (!dtpScene.loading.value || dtpScene.timers.done || !dtpScene.ready.value) return
  // 云端可能先报告场景就绪，再发送一帧 2×2 的占位黑图。
  const video = dtpScene.videoEl
  if (!video || video.readyState < 2 || video.paused || video.videoWidth <= 2 || video.videoHeight <= 2) return
  dtpScene.error.value = ''
  setScenePercent(100)
  stopSceneTimers()
  dtpScene.timers.done = setTimeout(() => {
    dtpScene.timers.done = null
    dtpScene.loading.value = false
  }, 500)
}

function failSceneLoading(msg) {
  dtpScene.loading.value = true
  dtpScene.error.value = msg || '场景服务不可用'
  stopSceneTimers()
  console.warn('[孪生场景] 加载失败：', dtpScene.error.value)
}

// 视频流真实缓冲进度：缓冲时长达到 3s 视为该阶段完成（85% → 98%）
function watchBufferProgress() {
  const v = dtpScene.videoEl
  if (!v || !v.buffered || !v.buffered.length) return
  const buffered = v.buffered.end(v.buffered.length - 1) - v.buffered.start(0)
  if (!Number.isFinite(buffered)) return
  setScenePercent(85 + Math.round(Math.min(buffered / 3, 1) * 13))
}

// 等待云渲染 <video> 真实挂载并监听其播放状态
function watchVideoStream() {
  dtpScene.timers.video = setInterval(() => {
    const video = document.getElementById('streamingVideo')
    if (!video) return
    clearInterval(dtpScene.timers.video)
    dtpScene.timers.video = null
    dtpScene.videoEl = video
    setScenePercent(60)

    if (video.readyState >= 2) setScenePercent(75)
    video.addEventListener('loadeddata', () => setScenePercent(75))
    video.addEventListener('playing', () => {
      setScenePercent(95)
      finishSceneLoading()
    })
    video.addEventListener('resize', finishSceneLoading)
    dtpScene.timers.buffer = setInterval(watchBufferProgress, 300)
    watchBufferProgress()
    finishSceneLoading()
  }, 200)
}

// 创建（或复用）场景容器，仅首次访问时执行
function ensureSceneHost() {
  if (dtpScene.host) return dtpScene.host
  const host = document.createElement('div')
  host.id = dtpConfig.id
  host.className = 'dtp-player'
  host.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;'
  host.style.display = 'none'
  document.body.appendChild(host)
  dtpScene.host = host
  sceneRoam = createSceneRoam(host)
  return host
}

// 页面进入：把场景容器挂到当前页面的挂载位并显示
export function attachDtpScene(slot) {
  const host = ensureSceneHost()
  if (slot && host.parentElement !== slot) slot.appendChild(host)
  host.style.display = 'block'
  // 重新挂载后若视频被浏览器暂停，恢复播放
  const video = dtpScene.videoEl
  if (video && video.paused) video.play().catch(reportError)
  bindPointer()
}

// 页面离开：仅隐藏并移到 body 下，保持 DOM 与视频流存活
export function detachDtpScene() {
  const host = dtpScene.host
  if (!host) return
  detachPointer?.()
  detachPointer = null
  host.style.display = 'none'
  document.body.appendChild(host)
}

// 初始化孪生场景云渲染（全局只执行一次）
export function initDtpScene() {
  if (dtpScene.started) return
  dtpScene.started = true
  dtpScene.timers.wait = setInterval(() => { dtpScene.wait.value += 1 }, 1000)
  setScenePercent(5)

  import('wdpapi')
    .then(({ default: WdpApi }) => {
      dtpScene.app = new WdpApi(dtpConfig)
      setScenePercent(15)
      dtpScene.app.Renderer.RegisterEvent([
        {
          name: 'onVideoStreamLoaded',
          func: () => {
            console.log('[孪生场景] 视频流已加载')
            setScenePercent(90)
          }
        },
        {
          name: 'onStopedRenderCloud',
          func: () => {
            dtpScene.ready.value = false
            detachPointer?.()
            detachPointer = null
            dtpScene.campus?.disconnect()
            dtpScene.campus = null
            dtpScene.campusState.value = initialCampusState()
            failSceneLoading('云渲染连接已断开，请刷新页面重试')
          }
        }
      ])
      // 场景数据真正就绪（比视频流更靠后的阶段）
      dtpScene.app.Renderer.RegisterSceneEvent([
        {
          name: 'OnWdpSceneIsReady',
          func: onSceneReady
        },
        {
          name: 'OnCameraMotionEndEvent',
          func: (event) => sceneRoam.onCameraMotionEnd(event)
        }
      ])
      return dtpScene.app.Renderer.Start()
    })
    .then((res) => {
      // 下单（申请渲染席位）结果
      if (res && res.success === false) {
        failSceneLoading(res.message || res.msg)
        return
      }
      setScenePercent(40)
      watchVideoStream()
    })
    .catch((err) => {
      failSceneLoading(err && err.message)
    })
}
