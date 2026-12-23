<template>
  <button
    class="ix-btn scene-traffic"
    type="button"
    title="路况"
    aria-label="路况"
    :aria-pressed="traffic.visible"
    :disabled="!ready || traffic.busy"
    @click="toggleTraffic"
  >
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
      <path d="M9 3 4 21M15 3l5 18M12 3v3m0 4v4m0 4v3" />
    </svg>
    <span>{{ traffic.visible ? '关闭路况' : '开启路况' }}</span>
  </button>
</template>

<script setup>
import { dtpScene, toggleTraffic } from '@/services/scene/dtp-scene'

const { ready, traffic } = dtpScene
</script>

<style scoped lang="scss">
.scene-traffic {
  color: #d9fff3;
  svg { flex: none; filter: drop-shadow(0 0 5px rgba(90, 240, 210, 0.9)); }
  span { overflow: hidden; max-width: 0; white-space: nowrap; font-size: 12px; transition: max-width 0.3s; }
  &:hover span { margin-left: 8px; max-width: 80px; }
  &:disabled { opacity: 0.55; cursor: wait; }
  &[aria-pressed="true"] { border-color: #86ffde; background: #08685e; }
}
</style>
