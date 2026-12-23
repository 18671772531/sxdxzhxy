<template>
  <!-- <button type="button" class="camera-button" title="获取当前镜头（Alt+C）" :disabled="disabled" @click="capture">
    {{ reading ? '读取中…' : '取镜头' }}
  </button> -->
  <section v-if="open" class="camera-debug" aria-label="镜头调试">
    <header>
      <strong>镜头调试</strong>
      <span>已暂停自动漫游</span>
      <button type="button" class="camera-button" aria-label="关闭镜头调试" @click="close">×</button>
    </header>
    <p v-if="picking">{{ pickHint }}</p>
    <textarea v-else ref="output" readonly spellcheck="false" aria-label="镜头配置" :value="text"
      :placeholder="reading ? '正在读取镜头…' : '读取失败，请重新取镜头'" @focus="$event.target.select()" />
    <footer v-if="!picking">
      <span>移动后按 Alt+C 重新取镜头</span>
      <button v-if="devices.length" type="button" class="camera-button" :disabled="disabled" @click="startPicking">取设备点</button>
      <button type="button" class="camera-button" :disabled="!text" @click="copy">复制配置</button>
    </footer>
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { dtpScene, sceneScreenPoint } from '@/services/scene/dtp-scene'
import { pickDevicePoint } from '@/services/scene/device-window'
import { resultOf } from '@/services/scene/wdp'
import { BUILDING_DETAILS } from '@/config/scene/campus-detail'

const open = ref(false)
const reading = ref(false)
const text = ref('')
const output = ref(null)
const disabled = computed(() => !dtpScene.ready.value || dtpScene.campusState.value.busy || reading.value)
const devices = computed(() => {
  const { stage, theme, devices } = dtpScene.campusState.value
  return stage === 'room' && theme !== 'attendance' && theme !== 'construction' ? devices : []
})
const picking = ref(false)
const samples = ref([])
const pickHint = computed(() => {
  if (reading.value) return '正在定位…'
  const next = devices.value[samples.value.length]
  return next ? `固定镜头，点击「${next.name}」顶部中心` : `待窗口稳定，点击「${devices.value[0]?.name}」窗口底部箭头尖端`
})
let request = 0

function startPicking() {
  samples.value = []
  picking.value = true
}

async function pick(event) {
  if (!picking.value || event.button !== 0 || !dtpScene.host?.contains(event.target)) return
  const screen = sceneScreenPoint(event)?.map(Math.round)
  if (!screen || disabled.value) return
  const current = ++request
  const { building, floor, room } = dtpScene.campusState.value
  const device = devices.value[samples.value.length]
  if (!device) {
    const [x, y] = samples.value[0].screen
    text.value = JSON.stringify({ room: room.no, devices: samples.value, tipDelta: [screen[0] - x, screen[1] - y] }, null, 2)
    picking.value = false
    return
  }
  reading.value = true
  try {
    const detail = BUILDING_DETAILS[building.id]
    const config = detail.rooms[floor].find(item => item.no === room.no)
    const app = dtpScene.app
    const sample = await pickDevicePoint(app, screen, config, detail.levels[floor], device)
    if (request !== current) return
    const windows = resultOf(await app.Scene.GetByCustomId([`campus-device-${device.code}`]), '查询设备窗口')
    if (request !== current) return
    if (!windows?.[0]) throw new Error('未找到设备窗口，请重新进入房间')
    resultOf(await windows[0].SetLocation(sample.point), '预览设备落点')
    if (request === current) samples.value.push({ code: device.code, ...sample })
  } catch (error) {
    if (request === current) ElMessage.error(error.message)
  } finally {
    if (request === current) reading.value = false
  }
}

async function capture() {
  if (disabled.value) return
  picking.value = false
  const current = ++request
  open.value = true
  reading.value = true
  text.value = ''
  try {
    const pose = await dtpScene.campus.captureCamera()
    if (current === request) text.value = JSON.stringify(pose, null, 2)
  } catch (error) {
    if (current === request) ElMessage.error(error.message || '取镜头失败')
  } finally {
    if (current === request) reading.value = false
  }
}

function close() {
  if (!open.value) return
  request++
  picking.value = false
  open.value = false
  reading.value = false
  dtpScene.campus?.releaseCamera()
}

async function copy() {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text.value)
    } else {
      output.value.select()
      if (!document.execCommand('copy')) throw new Error('浏览器未允许复制')
    }
    ElMessage.success('镜头配置已复制')
  } catch (error) {
    console.warn('[镜头调试] 复制失败：', error)
    output.value?.select()
    ElMessage.warning('自动复制失败，请按 Ctrl+C 手动复制')
  }
}

function onKeydown(event) {
  if (event.repeat || event.defaultPrevented || event.isComposing) return
  if (event.key === 'Escape' && open.value) close()
  if (event.altKey && !event.ctrlKey && !event.shiftKey && !event.metaKey && event.code === 'KeyC') {
    event.preventDefault()
    if (!dtpScene.ready.value) return ElMessage.warning('三维场景尚未就绪')
    if (dtpScene.campusState.value.busy) return ElMessage.warning('镜头切换中，请稍后再取')
    capture()
  }
}

watch(dtpScene.ready, ready => { if (!ready) close() })
watch(dtpScene.campusState, () => { if (picking.value) close() })
onMounted(() => {
  document.addEventListener('keydown', onKeydown)
  document.addEventListener('pointerdown', pick, true)
})
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  document.removeEventListener('pointerdown', pick, true)
  close()
})
</script>

<style scoped lang="scss">
.camera-button {
  padding: 3px 10px;
  border: 1px solid #3fe0ff;
  border-radius: 4px;
  background: rgba(63, 224, 255, .12);
  color: #dff6ff;
  cursor: pointer;
  &:hover { background: rgba(63, 224, 255, .25); }
  &:disabled { opacity: .5; cursor: wait; }
}
.camera-debug {
  position: absolute;
  bottom: calc(100% + 10px);
  right: 0;
  width: min(370px, 90vw);
  padding: 12px;
  background: rgba(6, 26, 50, .97);
  border: 1px solid rgba(63, 224, 255, .5);
  border-radius: 8px;
  box-shadow: 0 8px 24px #0005;
  header, footer { display: flex; align-items: center; gap: 12px; }
  span { flex: 1; color: #98b9d9; font-size: 12px; }
  textarea {
    display: block;
    width: 100%;
    height: min(230px, 38vh);
    margin: 10px 0;
    padding: 8px;
    border: 1px solid #285272;
    border-radius: 4px;
    background: #061728;
    color: #abebff;
    font: 13px/17px Consolas, monospace;
    resize: none;
    user-select: text;
  }
}
</style>
