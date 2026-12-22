import { ref, onMounted, onUnmounted } from 'vue'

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
  error: ref('')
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
  t.wait = null
  t.video = null
  t.buffer = null
}

function finishSceneLoading() {
  if (!dtpScene.loading.value) return
  setScenePercent(100)
  stopSceneTimers()
  dtpScene.timers.done = setTimeout(() => { dtpScene.loading.value = false }, 500)
}

function failSceneLoading(msg) {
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
    dtpScene.timers.buffer = setInterval(watchBufferProgress, 300)
    watchBufferProgress()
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
  return host
}

// 页面进入：把场景容器挂到当前页面的挂载位并显示
export function attachDtpScene(slot) {
  const host = ensureSceneHost()
  if (slot && host.parentElement !== slot) slot.appendChild(host)
  host.style.display = 'block'
  // 重新挂载后若视频被浏览器暂停，恢复播放
  const video = dtpScene.videoEl
  if (video && video.paused) video.play().catch(() => {})
}

// 页面离开：仅隐藏并移到 body 下，保持 DOM 与视频流存活
export function detachDtpScene() {
  const host = dtpScene.host
  if (!host) return
  host.style.display = 'none'
  document.body.appendChild(host)
}

// 页面内使用：传入场景挂载位的 ref，自动在挂载/卸载时挂接与隐藏场景
export function useDtpScene(slotRef) {
  onMounted(() => {
    attachDtpScene(slotRef && slotRef.value)
    initDtpScene()
  })
  onUnmounted(() => {
    detachDtpScene()
  })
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
          func: () => console.log('[孪生场景] 云渲染已停止')
        }
      ])
      // 场景数据真正就绪（比视频流更靠后的阶段）
      dtpScene.app.Renderer.RegisterSceneEvent([
        {
          name: 'OnWdpSceneIsReady',
          func: () => {
            console.log('[孪生场景] 场景已就绪')
            setScenePercent(98)
            finishSceneLoading()
          }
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
