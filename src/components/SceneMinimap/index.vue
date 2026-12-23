<template>
  <div
    class="scene-minimap"
    :class="{ 'is-expanded': expanded, 'is-right-collapsed': rightCollapsed, 'has-ticker': hasTicker }"
  >
    <div class="scene-minimap__map" ref="mapRef"></div>
    <div v-if="mapError" class="scene-minimap__message" role="status">{{ mapError }}</div>
    <template v-else>
      <div v-if="!mapReady" class="scene-minimap__message" role="status">地图加载中…</div>
      <div v-else-if="syncStatus" class="scene-minimap__status" role="status">{{ syncStatus }}</div>
      <div v-if="mapReady && !expanded" class="scene-minimap__needle" :style="{ transform: `translate(-50%, -50%) rotate(${bearing}deg)` }">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 5 21l7-4 7 4Z" /></svg>
      </div>
      <template v-if="mapReady && !expanded">
        <span class="scene-minimap__north">N</span>
        <span class="scene-minimap__south">S</span>
        <span class="scene-minimap__west">W</span>
        <span class="scene-minimap__east">E</span>
      </template>
      <div v-if="mapReady && expanded" class="scene-minimap__controls">
        <button type="button" @click="toggleExpanded" title="收起小地图">收起</button>
        <button type="button" @click="toggleMapType">
          {{ satellite ? '标准图' : '卫星图' }}
        </button>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import { dtpScene } from '@/services/scene/dtp-scene'
import { loadAmap, wgs84ToGcj02, getMinimapFlight, cameraHeightToZoom } from '@/services/scene/minimap'
import { resultOf } from '@/services/scene/wdp'

defineProps({
  rightCollapsed: Boolean,
  hasTicker: Boolean
})

const mapRef = ref(null)
const mapError = ref('')
const syncStatus = ref('')
const mapReady = ref(false)
const expanded = ref(false)
const satellite = ref(false)
const bearing = ref(0)
let map = null
let amap = null
let satelliteLayer = null
let marker = null
let pose = null
let timer = null
let busy = false
let disposed = false
let jumping = false
let sceneGeneration = 0

function updateInteraction() {
  if (!map) return
  map.setStatus({
    dragEnable: expanded.value,
    zoomEnable: true,
    scrollWheel: expanded.value,
    doubleClickZoom: expanded.value,
    touchZoom: expanded.value,
    keyboardEnable: false
  })
  if (expanded.value && pose) map.setCenter(wgs84ToGcj02(pose.lng, pose.lat), true)
  if (marker) expanded.value ? marker.show() : marker.hide()
  nextTick(() => {
    if (map && typeof map.resize === 'function') map.resize()
  })
}

function toggleExpanded() {
  expanded.value = !expanded.value
  updateInteraction()
}

function toggleMapType() {
  if (!map || !amap) return
  try {
    if (satelliteLayer) {
      map.remove(satelliteLayer)
      satelliteLayer = null
      satellite.value = false
    } else {
      satelliteLayer = new amap.TileLayer.Satellite()
      map.add(satelliteLayer)
      satellite.value = true
    }
  } catch (error) {
    console.warn('[小地图] 切换底图失败：', error)
    ElMessage.error('切换底图失败，请检查地图服务配置')
  }
}

function syncCamera() {
  if (disposed || !map || !dtpScene.ready.value || !dtpScene.app || busy || timer) return
  void readCamera()
}

async function readCamera() {
  busy = true
  const generation = sceneGeneration
  try {
    const result = await dtpScene.app.CameraControl.GetCameraPose()
    if (disposed || !dtpScene.ready.value || generation !== sceneGeneration) return
    const location = result?.result?.location
    const rotation = result?.result?.rotation
    if (!result?.success || !Array.isArray(location) || !location.slice(0, 3).every(Number.isFinite) || location.length < 3 || !Number.isFinite(rotation?.yaw)) {
      throw new Error(result?.message || '相机位置或朝向无效')
    }
    pose = { lng: location[0], lat: location[1], height: location[2], yaw: rotation.yaw }
    bearing.value = pose.yaw + 90
    const position = wgs84ToGcj02(pose.lng, pose.lat)
    if (!marker) {
      marker = new amap.Marker({
        map,
        position,
        angle: bearing.value,
        offset: new amap.Pixel(-12, -12),
        clickable: false,
        content: '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M12 2 5 21l7-4 7 4Z" fill="#ff9b35" stroke="#fff" stroke-width="1.5"/></svg>'
      })
      if (!expanded.value) marker.hide()
    } else {
      marker.setPosition(position)
      marker.setAngle(bearing.value)
    }
    if (expanded.value) marker.show()
    if (!expanded.value) {
      map.setCenter(position, true)
      map.setZoom(cameraHeightToZoom(pose.height, pose.lat), true)
    }
    syncStatus.value = ''
  } catch (error) {
    if (!disposed && dtpScene.ready.value && generation === sceneGeneration) {
      if (syncStatus.value !== '相机同步失败，正在重试') console.warn('[小地图] 相机同步失败：', error)
      syncStatus.value = '相机同步失败，正在重试'
    }
  } finally {
    busy = false
    if (!disposed && map && dtpScene.ready.value) {
      timer = setTimeout(() => {
        timer = null
        syncCamera()
      }, 250)
    }
  }
}

async function onMapClick(event) {
  if (jumping) return
  if (!expanded.value) {
    toggleExpanded()
    return
  }
  if (!dtpScene.ready.value || !dtpScene.app || !pose) {
    ElMessage.warning('三维场景尚未就绪，无法定位')
    return
  }
  if (!event?.lnglat) {
    ElMessage.error('无法获取地图点击位置')
    return
  }
  const mapLng = event.lnglat.getLng()
  const mapLat = event.lnglat.getLat()
  if (!Number.isFinite(mapLng) || !Number.isFinite(mapLat)) {
    ElMessage.error('地图点击位置无效')
    return
  }
  const generation = sceneGeneration
  const app = dtpScene.app
  jumping = true
  try {
    const flight = await getMinimapFlight(app, mapLng, mapLat)
    if (disposed || !expanded.value || !dtpScene.ready.value || generation !== sceneGeneration) return
    resultOf(await app.CameraControl.FlyTo(flight), '相机定位')
    if (!disposed && generation === sceneGeneration) {
      expanded.value = false
      updateInteraction()
    }
  } catch (error) {
    console.warn('[小地图] 相机定位失败：', error)
    if (!disposed) ElMessage.error('相机定位失败，请检查场景连接')
  } finally {
    jumping = false
  }
}

function onKeydown(event) {
  if (event.target instanceof HTMLElement && (event.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName))) return
  if (event.key.toLowerCase() === 'm' && mapReady.value) toggleExpanded()
  else if (event.key === 'Escape' && expanded.value) toggleExpanded()
}

watch([() => dtpScene.ready.value, () => dtpScene.error.value], ([ready, error], previous) => {
  if (!ready) {
    if (previous?.[0]) sceneGeneration++
    clearTimeout(timer)
    timer = null
    pose = null
    if (marker) marker.hide()
    syncStatus.value = error ? '三维场景连接失败' : '等待三维场景就绪'
  } else {
    syncCamera()
  }
}, { immediate: true })

onMounted(async () => {
  document.addEventListener('keydown', onKeydown)
  const key = import.meta.env.VITE_AMAP_KEY?.trim()
  if (!key) {
    mapError.value = '请配置高德地图密钥后重启前端'
    return
  }
  try {
    amap = await loadAmap(key, import.meta.env.VITE_AMAP_SERVICE_HOST?.trim())
    if (disposed) return
    map = new amap.Map(mapRef.value, {
      center: wgs84ToGcj02(111.31122572607077, 30.726104468911927),
      zoom: 16,
      viewMode: '2D',
      rotateEnable: false,
      pitchEnable: false,
      animateEnable: false,
      zooms: [3, 20]
    })
    map.on('click', onMapClick)
    updateInteraction()
    mapReady.value = true
    if (dtpScene.ready.value) syncCamera()
    else syncStatus.value = dtpScene.error.value ? '三维场景连接失败' : '等待三维场景就绪'
  } catch (error) {
    console.warn('[小地图] 初始化失败：', error)
    if (map) map.destroy()
    map = null
    if (!disposed) mapError.value = error?.message || '地图加载失败'
  }
})

onUnmounted(() => {
  disposed = true
  clearTimeout(timer)
  document.removeEventListener('keydown', onKeydown)
  if (map) map.destroy()
  map = null
})
</script>

<style scoped lang="scss">
.scene-minimap {
  position: absolute;
  right: calc(20vw + 28px);
  bottom: 18px;
  width: min(180px, 30vw);
  aspect-ratio: 1;
  border: 2px solid rgba(180, 226, 255, 0.9);
  border-radius: 50%;
  background: #10243a;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
  z-index: 10;
  overflow: hidden;
  transition: right 0.3s;

  &.is-right-collapsed { right: 18px; }
  &.has-ticker { bottom: 58px; }
  &.is-expanded {
    position: fixed;
    inset: 5vh 5vw;
    width: auto;
    height: 90vh;
    aspect-ratio: auto;
    border-radius: 12px;
    z-index: 200;
    box-shadow: 0 0 0 100vmax rgba(3, 14, 28, 0.78);
  }

  &__map { position: relative; z-index: 0; width: 100%; height: 100%; }
  &:not(.is-expanded) &__map,
  &:not(.is-expanded) &__map :deep(.amap-maps) { cursor: zoom-in; }
  &__message {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    color: #d7edff;
    font-size: 13px;
    text-align: center;
    background: #10243a;
  }
  &__status {
    position: absolute;
    left: 15%;
    right: 15%;
    bottom: 18px;
    color: #fff;
    background: rgba(3, 18, 35, 0.85);
    font-size: 11px;
    text-align: center;
    pointer-events: none;
  }
  &__needle {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 24px;
    height: 24px;
    pointer-events: none;
    svg { width: 100%; height: 100%; fill: #ff9b35; stroke: #fff; stroke-width: 1.5; }
  }
  &__north, &__south, &__west, &__east {
    position: absolute;
    color: #fff;
    font-size: 11px;
    font-weight: 700;
    text-shadow: 0 0 4px #000;
    pointer-events: none;
  }
  &__north { top: 3px; left: 50%; transform: translateX(-50%); }
  &__south { bottom: 3px; left: 50%; transform: translateX(-50%); }
  &__west { left: 5px; top: 50%; transform: translateY(-50%); }
  &__east { right: 5px; top: 50%; transform: translateY(-50%); }
  &__controls {
    position: absolute;
    top: 18px;
    right: 18px;
    display: flex;
    gap: 8px;
    button {
      border: 1px solid #65b5d8;
      border-radius: 4px;
      padding: 4px 7px;
      background: rgba(5, 28, 49, 0.85);
      color: #e6f8ff;
      cursor: pointer;
    }
  }
}
</style>
