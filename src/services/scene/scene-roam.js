import { CAMPUS_CENTER } from '../../config/scene/campus-boundary.js'

const FLY_TIMEOUT_MS = 15000
const IDLE_TIMEOUT_MS = 10000
const AROUND_OPTIONS = { direction: 'clockwise', velocity: 10 }

function checkResult(result, action) {
  if (!result || !result.success) {
    throw new Error(result?.message || `${action}失败`)
  }
}

export function createSceneRoam(host) {
  let camera = null
  let attempted = false
  let generation = 0
  let lastInteraction = null
  let idleTimer = null
  let motionActive = false
  let requestInFlight = false
  let stopping = null
  let command = null
  let finishFlight = null
  const holds = new Set()
  const activePointers = new Set()
  const eventRoot = host.ownerDocument || host

  function stop() {
    if (!motionActive) return Promise.resolve()
    if (stopping) return stopping
    stopping = (async () => {
      try {
        checkResult(await camera.Stop(), '停止漫游')
        motionActive = false
      } catch (error) {
        console.warn('[孪生场景] 停止漫游失败：', error)
      }
    })().finally(() => { stopping = null })
    return stopping
  }

  function track(action) {
    const pending = action()
    command = pending
    pending.then(
      () => { if (command === pending) command = null },
      error => {
        if (command === pending) command = null
        console.warn('[孪生场景] 漫游操作失败：', error)
      }
    )
    return pending
  }

  // Around 绕当前视角焦点旋转，用户改变视角后焦点会偏离校园中心（鼠标旋转后甚至是相机自身），
  // 因此每次环绕前都先飞回校园中心。
  async function flyToCenterAndOrbit(current, yaw) {
    let keepRunning = false
    try {
      const flight = new Promise(resolve => {
        const timer = setTimeout(() => finishFlight('timeout'), FLY_TIMEOUT_MS)
        finishFlight = status => {
          clearTimeout(timer)
          finishFlight = null
          resolve(status)
        }
      })
      motionActive = true
      requestInFlight = true
      try {
        checkResult(await camera.FlyTo({
          targetPosition: CAMPUS_CENTER,
          rotation: { pitch: -60, yaw },
          distance: 3500,
          flyTime: 2
        }), '定位校园中心')
      } finally {
        requestInFlight = false
      }
      if (current !== generation) return
      const flightStatus = await flight
      if (flightStatus === 'cancelled') return
      if (flightStatus === 'timeout') throw new Error('等待相机定位完成超时')
      requestInFlight = true
      checkResult(await camera.Around(AROUND_OPTIONS), '启动漫游')
      requestInFlight = false
      keepRunning = current === generation
    } catch (error) {
      console.warn('[孪生场景] 启动漫游失败：', error)
    } finally {
      requestInFlight = false
      if (finishFlight) finishFlight('cancelled')
      if (!keepRunning) await stop()
    }
  }

  async function currentYaw() {
    try {
      const pose = await camera.GetCameraPose()
      checkResult(pose, '读取相机朝向')
      const yaw = pose.result?.rotation?.yaw
      if (Number.isFinite(yaw)) return yaw
      throw new Error('相机朝向无效')
    } catch (error) {
      console.warn('[孪生场景] 读取相机朝向失败，按默认朝向回到校园中心：', error)
      return 0
    }
  }

  function scheduleResume() {
    clearTimeout(idleTimer)
    idleTimer = null
    if (holds.size || !camera || activePointers.size || lastInteraction === null) return
    const delay = Math.max(0, IDLE_TIMEOUT_MS - (Date.now() - lastInteraction))
    const current = generation
    idleTimer = setTimeout(() => {
      idleTimer = null
      void resume(current)
    }, delay)
  }

  async function resume(current) {
    if (command) await command
    if (stopping) await stopping
    if (current !== generation || holds.size || activePointers.size || !camera || motionActive) return
    if (Date.now() - lastInteraction < IDLE_TIMEOUT_MS) {
      scheduleResume()
      return
    }

    await track(async () => {
      const yaw = await currentYaw()
      if (current === generation) await flyToCenterAndOrbit(current, yaw)
    })
  }

  function onInteraction() {
    generation += 1
    lastInteraction = Date.now()
    if (finishFlight) finishFlight('cancelled')
    if (holds.size) return
    if (!requestInFlight) void stop()
    scheduleResume()
  }

  eventRoot.addEventListener('pointerdown', event => {
    if (host.style?.display === 'none') return
    activePointers.add(event.pointerId)
    onInteraction()
  })
  // 仅悬停不会改变视角，只有按住拖动才算交互。
  eventRoot.addEventListener('pointermove', event => {
    if (event.buttons && host.style?.display !== 'none') onInteraction()
  }, { passive: true })
  function onPointerEnd(event) {
    if (!activePointers.delete(event.pointerId)) return
    onInteraction()
  }
  eventRoot.addEventListener('pointerup', onPointerEnd)
  eventRoot.addEventListener('pointercancel', onPointerEnd)
  eventRoot.addEventListener('wheel', () => {
    if (host.style?.display !== 'none') onInteraction()
  }, { passive: true })
  eventRoot.addEventListener('keydown', () => {
    if (host.style?.display !== 'none') onInteraction()
  })
  eventRoot.defaultView?.addEventListener('blur', () => {
    if (!activePointers.size) return
    activePointers.clear()
    onInteraction()
  })

  return {
    async start(cameraControl) {
      if (attempted) return
      attempted = true
      camera = cameraControl
      if (holds.size) return
      if (activePointers.size) {
        scheduleResume()
        return
      }
      const current = generation
      return track(async () => {
        try {
          checkResult(await camera.ToggleCameraSelfRotate(false), '关闭自动旋转')
        } catch (error) {
          console.warn('[孪生场景] 启动漫游失败：', error)
          return
        }
        if (current === generation) await flyToCenterAndOrbit(current, 0)
      })
    },
    onCameraMotionEnd(event) {
      if (event?.result?.cameraMotionReason === 'E_API_FocusToPosition' && finishFlight) {
        finishFlight('complete')
      }
    },
    // 专题与取镜头工具可以同时暂停漫游，同一来源重复暂停只需释放一次。
    async hold(owner = 'campus') {
      holds.add(owner)
      generation += 1
      clearTimeout(idleTimer)
      idleTimer = null
      if (finishFlight) finishFlight('cancelled')
      if (command) await command
      await stop()
    },
    // 解除暂停并立即飞回校园中心继续环绕。
    release(owner = 'campus') {
      if (!holds.delete(owner) || holds.size || !camera) return
      lastInteraction = 0
      generation += 1
      void resume(generation)
    }
  }
}
