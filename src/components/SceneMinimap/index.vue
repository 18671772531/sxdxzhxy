<template>
  <div
    class="scene-minimap"
    :class="{ 'is-expanded': expanded, 'is-right-collapsed': rightCollapsed, 'has-ticker': hasTicker }"
  >
    <svg
      class="scene-minimap__map"
      :viewBox="viewBox"
      aria-label="三峡大学校园地图"
      @pointerdown="startDrag"
      @pointermove="moveDrag"
      @pointerup="endDrag"
      @pointercancel="drag = null"
      @wheel.prevent="onWheel"
    >
      <defs>
        <clipPath :id="clipId"><polygon :points="campusOutline" /></clipPath>
      </defs>
      <image
        v-bind="campusImage"
        preserveAspectRatio="none"
        :clip-path="`url(#${clipId})`"
        @load="mapReady = true"
        @error="mapError = '校园底图加载失败，请检查图片路径'"
      />
      <polygon class="scene-minimap__outline" :points="campusOutline" vector-effect="non-scaling-stroke" />
      <g v-if="marker" :transform="marker" class="scene-minimap__needle">
        <circle r="12" fill="#071e36" fill-opacity=".72" />
        <path d="M0 -10 -7 9 0 5 7 9Z" fill="#ff9b35" stroke="#fff" stroke-width="1.5" />
      </g>
    </svg>
    <div v-if="mapError" class="scene-minimap__message" role="status">{{ mapError }}</div>
    <template v-else>
      <div v-if="!mapReady" class="scene-minimap__message" role="status">地图加载中…</div>
      <div v-else-if="syncStatus" class="scene-minimap__status" role="status">{{ syncStatus }}</div>
      <template v-if="mapReady && !expanded">
        <span class="scene-minimap__north">N</span>
        <span class="scene-minimap__south">S</span>
        <span class="scene-minimap__west">W</span>
        <span class="scene-minimap__east">E</span>
      </template>
      <div v-if="mapReady && expanded" class="scene-minimap__controls">
        <button type="button" title="缩小" :disabled="zoom <= 1" @click="setZoom(zoom / 1.5)">−</button>
        <button type="button" title="放大" :disabled="zoom >= 6" @click="setZoom(zoom * 1.5)">＋</button>
        <button type="button" @click="setZoom(1)">全校</button>
        <button type="button" @click="toggleExpanded" title="收起小地图">收起</button>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, ref, useId, watch, onMounted, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import { dtpScene } from '@/services/scene/dtp-scene'
import {
  campusImage, campusOutline, campusRadius, compassRadius,
  getMinimapFlight, minimapLocation, projectMinimap
} from '@/services/scene/minimap'
import { resultOf } from '@/services/scene/wdp'

defineProps({
  rightCollapsed: Boolean,
  hasTicker: Boolean
})

const clipId = `campus-${useId()}`
const mapError = ref('')
const syncStatus = ref('')
const mapReady = ref(false)
const expanded = ref(false)
const pose = ref(null)
const zoom = ref(1)
const center = ref([0, 0])
let drag = null
let timer = null
let busy = false
let disposed = false
let jumping = false
let sceneGeneration = 0

const radius = computed(() => expanded.value ? campusRadius / zoom.value : compassRadius)
const viewBox = computed(() => {
  const [x, y] = center.value
  const r = radius.value
  return `${x - r} ${y - r} ${2 * r} ${2 * r}`
})

const marker = computed(() => {
  if (!pose.value) return null
  const [x, y] = projectMinimap(pose.value.location)
  // 环校漫游时相机可能在地图外，缩略图沿相机所在方向贴边提示。
  const ratio = expanded.value ? 1 : Math.min(1, compassRadius * 0.8 / Math.hypot(x, y))
  const scale = radius.value / (expanded.value ? 300 : 88)
  return `translate(${x * ratio} ${y * ratio}) rotate(${pose.value.yaw + 90}) scale(${scale})`
})

function toggleExpanded() {
  drag = null
  expanded.value = !expanded.value
  setZoom(1)
}

function panTo(x, y) {
  const limit = campusRadius * (1 - 1 / zoom.value)
  center.value = [x, y].map(v => Math.max(-limit, Math.min(limit, v)))
}

function setZoom(value, [x, y] = center.value) {
  const previous = zoom.value
  zoom.value = Math.max(1, Math.min(6, value))
  const k = previous / zoom.value
  panTo(x + (center.value[0] - x) * k, y + (center.value[1] - y) * k)
}

// 使用 SVG 屏幕矩阵一并还原大屏缩放、等比留白和拖拽位移。
function mapPoint(event, inverse = event.currentTarget.getScreenCTM().inverse()) {
  return new DOMPoint(event.clientX, event.clientY).matrixTransform(inverse)
}

function onWheel(event) {
  if (!expanded.value || drag) return
  const { x, y } = mapPoint(event)
  setZoom(zoom.value * (event.deltaY < 0 ? 1.25 : 0.8), [x, y])
}

function startDrag(event) {
  if (!event.isPrimary || event.button !== 0 || !mapReady.value || jumping) return
  event.currentTarget.setPointerCapture(event.pointerId)
  const inverse = event.currentTarget.getScreenCTM().inverse()
  drag = {
    id: event.pointerId, inverse, start: mapPoint(event, inverse), center: center.value,
    x: event.clientX, y: event.clientY, moved: false
  }
}

function moveDrag(event) {
  if (drag?.id !== event.pointerId) return
  if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 4) return
  drag.moved = true
  if (!expanded.value || zoom.value === 1) return
  const point = mapPoint(event, drag.inverse)
  panTo(drag.center[0] + drag.start.x - point.x, drag.center[1] + drag.start.y - point.y)
}

function endDrag(event) {
  if (drag?.id !== event.pointerId) return
  const { moved, start } = drag
  drag = null
  if (moved) return
  if (!expanded.value) return toggleExpanded()
  const point = minimapLocation(start.x, start.y)
  if (point) void locate(point)
}

function syncCamera() {
  if (disposed || !dtpScene.ready.value || !dtpScene.app || busy || timer) return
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
    pose.value = { location, yaw: rotation.yaw }
    syncStatus.value = ''
  } catch (error) {
    if (!disposed && dtpScene.ready.value && generation === sceneGeneration) {
      if (syncStatus.value !== '相机同步失败，正在重试') console.warn('[小地图] 相机同步失败：', error)
      syncStatus.value = '相机同步失败，正在重试'
    }
  } finally {
    busy = false
    if (!disposed && dtpScene.ready.value) {
      timer = setTimeout(() => {
        timer = null
        syncCamera()
      }, 250)
    }
  }
}

async function locate(point) {
  if (!dtpScene.ready.value || !dtpScene.app || !pose.value) {
    ElMessage.warning('三维场景尚未就绪，无法定位')
    return
  }
  const generation = sceneGeneration
  const app = dtpScene.app
  jumping = true
  try {
    const flight = await getMinimapFlight(app, ...point)
    if (disposed || !expanded.value || !dtpScene.ready.value || generation !== sceneGeneration) return
    resultOf(await app.CameraControl.FlyTo(flight), '相机定位')
    if (!disposed && expanded.value && generation === sceneGeneration) toggleExpanded()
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
    pose.value = null
    syncStatus.value = error ? '三维场景连接失败' : '等待三维场景就绪'
  } else {
    syncCamera()
  }
}, { immediate: true })

onMounted(() => {
  document.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  disposed = true
  clearTimeout(timer)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<style scoped lang="scss">
.scene-minimap {
  position: absolute;
  right: calc(20vw + 28px);
  bottom: 18px;
  width: min(180px, 30vw);
  aspect-ratio: 1;
  border: 2px solid rgba(106, 222, 255, 0.85);
  border-radius: 50%;
  background: radial-gradient(circle, #123653, #051526 80%);
  box-shadow: inset 0 0 14px #1687a966, 0 4px 20px rgba(0, 0, 0, 0.5);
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

  &__map { display: block; width: 100%; height: 100%; touch-action: none; cursor: zoom-in; }
  &.is-expanded &__map { cursor: crosshair; }
  &__outline {
    fill: none;
    stroke: #62faff;
    stroke-width: 1.5;
    stroke-linejoin: round;
    filter: drop-shadow(0 0 3px #13dcff);
  }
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
  &__needle { pointer-events: none; }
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
      &:disabled { opacity: 0.5; cursor: default; }
    }
  }
}
</style>
