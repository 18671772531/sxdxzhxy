import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSceneRoam } from '../../src/services/scene/scene-roam.js'

const success = { success: true }
const flightEnd = { result: { cameraMotionReason: 'E_API_FocusToPosition' } }
const CENTER = [111.31122572607077, 30.726104468911927, 0]
const drag = () => Object.assign(new Event('pointermove'), { buttons: 1 })
const tickAsync = () => new Promise(resolve => setImmediate(resolve))

test('hovering does not stop roaming and an earlier click does not delay the first orbit', async () => {
  const host = new EventTarget()
  const calls = []
  let resolveFlightStarted
  const flightStarted = new Promise(resolve => { resolveFlightStarted = resolve })
  const roam = createSceneRoam(host)
  host.dispatchEvent(new Event('pointerdown'))
  host.dispatchEvent(new Event('pointerup'))
  const starting = roam.start({
    async ToggleCameraSelfRotate() { return success },
    async FlyTo() { calls.push('fly'); resolveFlightStarted(); return success },
    async Around() { calls.push('around'); return success },
    async Stop() { calls.push('stop'); return success }
  })

  await flightStarted
  host.dispatchEvent(new Event('pointermove'))
  roam.onCameraMotionEnd(flightEnd)
  await starting
  host.dispatchEvent(new Event('pointermove'))
  await tickAsync()
  assert.deepEqual(calls, ['fly', 'around'])
})

test('focuses on the campus center before roaming and stops on interaction', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const host = new EventTarget()
  const calls = []
  let resolveFlightStarted
  const flightStarted = new Promise(resolve => { resolveFlightStarted = resolve })
  const camera = {
    async ToggleCameraSelfRotate(value) { calls.push(['selfRotate', value]); return success },
    async FlyTo(options) { calls.push(['fly', options]); resolveFlightStarted(); return success },
    async Around(options) { calls.push(['around', options]); return success },
    async Stop() { calls.push(['stop']); return success }
  }
  const roam = createSceneRoam(host)

  const starting = roam.start(camera)
  await flightStarted
  roam.onCameraMotionEnd({ result: { cameraMotionReason: 'E_DeviceInput' } })
  assert.equal(calls.length, 2)
  roam.onCameraMotionEnd(flightEnd)
  await starting
  await roam.start(camera)
  host.dispatchEvent(new Event('wheel'))
  await tickAsync()

  assert.deepEqual(calls, [
    ['selfRotate', false],
    ['fly', { targetPosition: CENTER, rotation: { pitch: -60, yaw: 0 }, distance: 3500, flyTime: 2 }],
    ['around', { direction: 'clockwise', velocity: 10 }],
    ['stop']
  ])
})

test('flies back to the campus center keeping the current heading after 10 idle seconds', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const host = new EventTarget()
  const calls = []
  let flights = 0
  let resolveFlight
  let flightStarted = new Promise(resolve => { resolveFlight = resolve })
  const roam = createSceneRoam(host)
  const starting = roam.start({
    async ToggleCameraSelfRotate() { return success },
    async GetCameraPose() { calls.push('pose'); return { success: true, result: { rotation: { yaw: 120 } } } },
    async FlyTo(options) {
      calls.push(['fly', options.targetPosition, options.rotation.yaw])
      flights += 1
      resolveFlight()
      return success
    },
    async Around() { calls.push('around'); return success },
    async Stop() { calls.push('stop'); return success }
  })

  await flightStarted
  roam.onCameraMotionEnd(flightEnd)
  await starting
  host.dispatchEvent(drag())
  await tickAsync()
  t.mock.timers.tick(9000)
  host.dispatchEvent(drag())
  t.mock.timers.tick(9999)
  await tickAsync()
  assert.deepEqual(calls, [['fly', CENTER, 0], 'around', 'stop'])

  flightStarted = new Promise(resolve => { resolveFlight = resolve })
  t.mock.timers.tick(1)
  await flightStarted
  assert.equal(flights, 2)
  roam.onCameraMotionEnd(flightEnd)
  await tickAsync()
  assert.deepEqual(calls, [['fly', CENTER, 0], 'around', 'stop', 'pose', ['fly', CENTER, 120], 'around'])
})

test('does not resume while the mouse is held down', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const host = new EventTarget()
  const calls = []
  const roam = createSceneRoam(host)
  host.dispatchEvent(new Event('pointerdown'))
  await roam.start({
    async GetCameraPose() { return { success: true, result: { rotation: { yaw: 0 } } } },
    async FlyTo() { calls.push('fly'); return success },
    async Around() { calls.push('around'); return success }
  })
  t.mock.timers.tick(20000)
  assert.deepEqual(calls, [])

  host.dispatchEvent(new Event('pointerup'))
  t.mock.timers.tick(10000)
  await tickAsync()
  assert.deepEqual(calls, ['fly'])
  roam.onCameraMotionEnd(flightEnd)
  await tickAsync()
  assert.deepEqual(calls, ['fly', 'around'])
})

test('a new interaction cancels a resume waiting for the stop request', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const host = new EventTarget()
  const calls = []
  let resolveStop
  let resolveFlightStarted
  const flightStarted = new Promise(resolve => { resolveFlightStarted = resolve })
  const roam = createSceneRoam(host)
  const starting = roam.start({
    async ToggleCameraSelfRotate() { return success },
    async GetCameraPose() { return { success: true, result: { rotation: { yaw: 0 } } } },
    async FlyTo() { calls.push('fly'); resolveFlightStarted(); return success },
    async Around() { calls.push('around'); return success },
    Stop() { return new Promise(resolve => { resolveStop = resolve }) }
  })

  await flightStarted
  roam.onCameraMotionEnd(flightEnd)
  await starting
  host.dispatchEvent(drag())
  t.mock.timers.tick(10000)
  host.dispatchEvent(drag())
  resolveStop(success)
  await tickAsync()
  assert.deepEqual(calls, ['fly', 'around'])

  t.mock.timers.tick(9999)
  await tickAsync()
  assert.deepEqual(calls, ['fly', 'around'])
  t.mock.timers.tick(1)
  await tickAsync()
  assert.deepEqual(calls, ['fly', 'around', 'fly'])
})

test('hold keeps roaming paused through idle time and release flies back to orbit', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const host = new EventTarget()
  const calls = []
  let resolveFlight
  let flightStarted = new Promise(resolve => { resolveFlight = resolve })
  const roam = createSceneRoam(host)
  const starting = roam.start({
    async ToggleCameraSelfRotate() { return success },
    async GetCameraPose() { return { success: true, result: { rotation: { yaw: 30 } } } },
    async FlyTo(options) { calls.push(['fly', options.rotation.yaw]); resolveFlight(); return success },
    async Around() { calls.push('around'); return success },
    async Stop() { calls.push('stop'); return success }
  })
  await flightStarted
  roam.onCameraMotionEnd(flightEnd)
  await starting

  await roam.hold()
  host.dispatchEvent(drag())
  t.mock.timers.tick(30000)
  await tickAsync()
  assert.deepEqual(calls, [['fly', 0], 'around', 'stop'])

  flightStarted = new Promise(resolve => { resolveFlight = resolve })
  roam.release()
  await flightStarted
  roam.onCameraMotionEnd(flightEnd)
  await tickAsync()
  assert.deepEqual(calls, [['fly', 0], 'around', 'stop', ['fly', 30], 'around'])
})

test('closing camera debug does not resume a paused campus view, or vice versa', async () => {
  const roam = createSceneRoam(new EventTarget())
  const calls = []
  await roam.hold()
  await roam.start({
    async GetCameraPose() { return { success: true, result: { rotation: { yaw: 0 } } } },
    async FlyTo() { calls.push('fly'); return success },
    async Around() { calls.push('around'); return success }
  })
  await roam.hold('camera-debug')
  roam.release('camera-debug')
  await tickAsync()
  assert.deepEqual(calls, [])
  await roam.hold('camera-debug')
  await roam.hold('camera-debug')
  roam.release()
  await tickAsync()
  assert.deepEqual(calls, [])
  roam.release('camera-debug')
  await tickAsync()
  roam.onCameraMotionEnd(flightEnd)
  await tickAsync()
  assert.deepEqual(calls, ['fly', 'around'])
})

test('does not start if the user interacts before the scene is ready', async () => {
  const host = new EventTarget()
  const roam = createSceneRoam(host)
  host.dispatchEvent(new Event('pointerdown'))

  await roam.start({
    ToggleCameraSelfRotate() { assert.fail('roaming should not start') }
  })
})

test('stops roaming if the user interacts while the start request is pending', async () => {
  const host = new EventTarget()
  let resolveAround
  let resolveStarted
  const started = new Promise(resolve => { resolveStarted = resolve })
  const calls = []
  const roam = createSceneRoam(host)
  const starting = roam.start({
    async ToggleCameraSelfRotate() { return success },
    async FlyTo() { return success },
    Around() {
      resolveStarted()
      return new Promise(resolve => { resolveAround = resolve })
    },
    async Stop() { calls.push('stop'); return success }
  })

  await tickAsync()
  roam.onCameraMotionEnd(flightEnd)
  await started
  host.dispatchEvent(new Event('pointerdown'))
  resolveAround(success)
  await starting
  assert.deepEqual(calls, ['stop'])
})

test('cancels the flight and never starts roaming on interaction', async () => {
  const host = new EventTarget()
  let resolveFlight
  let resolveFlightStarted
  const flightStarted = new Promise(resolve => { resolveFlightStarted = resolve })
  const calls = []
  const roam = createSceneRoam(host)
  const starting = roam.start({
    async ToggleCameraSelfRotate() { return success },
    FlyTo() {
      resolveFlightStarted()
      return new Promise(resolve => { resolveFlight = resolve })
    },
    Around() { assert.fail('roaming should not start') },
    async Stop() { calls.push('stop'); return success }
  })

  await flightStarted
  host.dispatchEvent(new Event('pointerdown'))
  resolveFlight(success)
  await starting
  assert.deepEqual(calls, ['stop'])
})

test('does not start roaming when disabling self rotation fails', async () => {
  const host = new EventTarget()
  const roam = createSceneRoam(host)
  const warnings = []
  const warn = console.warn
  console.warn = (...args) => warnings.push(args)
  try {
    await roam.start({
      async ToggleCameraSelfRotate() { return { success: false, message: 'unavailable' } },
      FlyTo() { assert.fail('roaming should not start') }
    })
  } finally {
    console.warn = warn
  }
  assert.equal(warnings.length, 1)
  assert.match(warnings[0][1].message, /unavailable/)
})
