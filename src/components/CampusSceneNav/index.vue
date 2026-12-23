<template>
  <div class="campus-nav-layer">
    <div class="campus-nav" :class="{ 'has-ticker': hasTicker }">
      <nav class="campus-nav__crumbs" aria-label="场景层级">
        <button type="button" class="campus-nav__crumb" :disabled="state.busy || (state.stage === 'overview' && state.theme === 'overview')" @click="campus.reset()">全局鸟瞰</button>
        <template v-if="state.building">
          <span class="campus-nav__sep">›</span>
          <span class="campus-nav__crumb is-text">{{ state.building.name }}</span>
        </template>
        <template v-if="state.floor">
          <span class="campus-nav__sep">›</span>
          <span class="campus-nav__crumb is-text">{{ state.floor }}F</span>
        </template>
        <template v-if="state.room">
          <span class="campus-nav__sep">›</span>
          <span class="campus-nav__crumb is-text">{{ state.room.no }}（{{ state.room.area }}㎡）</span>
        </template>
      </nav>
      <span class="campus-nav__hint">{{ state.busy ? '镜头切换中…' : hint }}</span>
      <button v-if="state.stage !== 'overview'" type="button" class="campus-nav__back" :disabled="state.busy" @click="campus.back()">返回上一级</button>
      <CameraDebug v-if="cameraDebugEnabled" />
    </div>

    <div v-if="project" :key="project.site.id" class="campus-device scene-project"
      :style="{ left: project.left + 'px', top: project.top + 'px' }">
      <div class="campus-device__title"><i></i>{{ project.site.name }}</div>
      <div class="campus-device__row"><span>承建单位</span><b>{{ project.site.contractor }}</b></div>
      <div class="campus-device__row"><span>预计竣工</span><b>{{ project.site.completion }}</b></div>
      <div class="campus-device__row"><span>建设进度</span><b>{{ project.site.progress }}%</b></div>
      <div class="campus-device__row"><span>实时监控</span>
        <b v-if="!project.site.videoUrl">未接入</b>
        <b v-else-if="videoError">加载失败</b>
      </div>
      <video v-if="project.site.videoUrl" :src="project.site.videoUrl" muted autoplay playsinline controls @error="videoError = true" />
    </div>

  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useCampusScene } from '@/composables/useDtpScene'
import { useSceneLabels } from '@/composables/useSceneLabels'
import CameraDebug from './CameraDebug.vue'

defineProps({
  hasTicker: Boolean
})

const campus = useCampusScene()
const cameraDebugEnabled = import.meta.env.DEV || new URLSearchParams(location.search).get('cameraDebug') === '1'
const state = campus.state
const labels = useSceneLabels(state)
const project = computed(() => labels.value[0])
const videoError = ref(false)
watch(() => project.value?.site.id, () => { videoError.value = false })

const THEME_HINTS = {
  attendance: '拉近查看人员，点击人物查看信息，室内人员可拆楼定位',
  space: '公用房分布 · 点击楼栋查看',
  assets: '拉近查看楼栋资产数量和总价值，点击楼栋进入',
  college: '学院分布 · 拉近查看共用楼栋的学院',
  func: '房屋功能分类 · 拉近查看各区域用途',
  turnover: '周转房 · 黄色为空置，红色为维修',
  construction: '点击在建楼栋或拉近查看工程进度与监控'
}

const HINTS = {
  overview: '拉近镜头查看建筑名称，点击楼栋进入',
  building: '点击楼栋外立面拆解对应楼层',
  floor: '点击房间进入室内视角',
  room: '室内视角：人眼高度 1.7m'
}

const hint = computed(() => {
  if (state.value.stage === 'overview') return THEME_HINTS[state.value.theme] ?? HINTS.overview
  if (state.value.stage === 'building' && state.value.building && !state.value.building.explodable) return '该楼栋暂不支持楼层拆解'
  if (state.value.stage === 'floor' && !state.value.hasRooms) return '该楼层暂无房间空间数据'
  return HINTS[state.value.stage]
})

</script>

<style scoped lang="scss">
.campus-nav {
  position: absolute;
  left: 50%;
  bottom: 18px;
  transform: translateX(-50%);
  z-index: 12;
  display: flex;
  align-items: center;
  gap: 14px;
  max-width: calc(100% - 48vw);
  padding: 7px 14px;
  border: 1px solid rgba(82, 170, 255, 0.4);
  border-radius: 8px;
  background: rgba(6, 26, 50, 0.82);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
  color: #dce9fb;
  font-size: 13px;
  white-space: nowrap;

  &.has-ticker { bottom: 58px; }

  &__crumbs { display: flex; align-items: center; gap: 6px; min-width: 0; overflow: hidden; }
  &__crumb {
    border: 0;
    padding: 0;
    background: none;
    color: #6fd3ff;
    font-size: 13px;
    cursor: pointer;
    overflow: hidden;
    text-overflow: ellipsis;

    &:disabled, &.is-text { color: #eaf8ff; cursor: default; }
  }
  &__sep { color: rgba(150, 190, 232, 0.7); }
  &__hint { color: rgba(170, 205, 240, 0.85); font-size: 12px; }
  &__back {
    border: 1px solid #3fe0ff;
    border-radius: 4px;
    padding: 3px 10px;
    background: rgba(63, 224, 255, 0.12);
    color: #dff6ff;
    cursor: pointer;

    &:disabled { opacity: 0.5; cursor: wait; }
  }
}

.campus-device {
  position: fixed;
  z-index: 60;
  min-width: 160px;
  padding: 8px 12px 9px;
  border: 1px solid rgba(63, 224, 255, 0.45);
  border-radius: 7px;
  background: linear-gradient(180deg, rgba(10, 42, 70, 0.96), rgba(6, 26, 45, 0.97));
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.45);
  color: #dff6ff;
  font-size: 11px;
  line-height: 1.6;
  transform: translate(-50%, -108%);
  white-space: nowrap;
  pointer-events: none;

  &::after {
    content: '';
    position: absolute;
    left: 50%;
    bottom: -6px;
    width: 10px;
    height: 10px;
    margin-left: -5px;
    border-right: 1px solid rgba(63, 224, 255, 0.45);
    border-bottom: 1px solid rgba(63, 224, 255, 0.45);
    background: rgba(8, 32, 56, 0.97);
    transform: rotate(45deg);
  }

  &__title {
    display: flex;
    align-items: center;
    margin-bottom: 3px;
    color: #eaf8ff;
    font-size: 12.5px;
    font-weight: 700;

    i {
      width: 6px;
      height: 6px;
      margin-right: 6px;
      border-radius: 50%;
      background: #3fe0ff;
      box-shadow: 0 0 7px #3fe0ff;
    }
  }
  &__row {
    display: flex;
    justify-content: space-between;
    gap: 12px;

    span { color: rgba(150, 190, 232, 0.78); }
    b { color: #cfeaff; font-weight: 500; }
  }
}

.scene-project {
  width: 228px;
  pointer-events: auto;
  transform: translate(-50%, 12px);
  &::after { top: -6px; transform: rotate(225deg); }
  video { display: block; width: 100%; aspect-ratio: 16 / 9; background: #000; }
}
</style>
