import { onMounted, onBeforeUnmount, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { dtpScene, attachDtpScene, detachDtpScene, initDtpScene } from '@/services/scene/dtp-scene'

export function useDtpScene(slotRef, theme) {
  onMounted(() => {
    attachDtpScene(slotRef.value)
    initDtpScene()
    if (theme) {
      watch([dtpScene.ready, theme], ([ready, selected]) => {
        if (ready) dtpScene.campus.setTheme(selected)
      }, { immediate: true })
    }
  })
  onBeforeUnmount(() => {
    const { stage, busy } = dtpScene.campusState.value
    if (theme || stage === 'room' || (stage === 'floor' && busy)) dtpScene.campus?.setTheme('overview')
    detachDtpScene()
  })
  return dtpScene
}

export function useCampusScene() {
  const call = name => (...args) => {
    if (!dtpScene.campus) return ElMessage.warning('场景尚未就绪')
    return dtpScene.campus[name](...args)
  }
  return {
    state: dtpScene.campusState,
    locatePerson: call('locatePerson'),
    enterBuilding: call('enterBuilding'),
    explodeFloor: call('explodeFloor'),
    enterRoom: call('enterRoom'),
    back: call('back'),
    reset: call('reset')
  }
}
