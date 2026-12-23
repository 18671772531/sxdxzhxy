import { resultOf } from './wdp.js'

const PI = Math.PI
const A = 6378245
const EE = 0.00669342162296594323

function outOfChina(lng, lat) {
  return !(lng > 73.66 && lng < 135.05 && lat > 3.86 && lat < 53.55)
}

function transformLat(lng, lat) {
  let value = -100 + 2 * lng + 3 * lat + 0.2 * lat * lat + 0.1 * lng * lat + 0.2 * Math.sqrt(Math.abs(lng))
  value += (20 * Math.sin(6 * lng * PI) + 20 * Math.sin(2 * lng * PI)) * 2 / 3
  value += (20 * Math.sin(lat * PI) + 40 * Math.sin(lat / 3 * PI)) * 2 / 3
  value += (160 * Math.sin(lat / 12 * PI) + 320 * Math.sin(lat * PI / 30)) * 2 / 3
  return value
}

function transformLng(lng, lat) {
  let value = 300 + lng + 2 * lat + 0.1 * lng * lng + 0.1 * lng * lat + 0.1 * Math.sqrt(Math.abs(lng))
  value += (20 * Math.sin(6 * lng * PI) + 20 * Math.sin(2 * lng * PI)) * 2 / 3
  value += (20 * Math.sin(lng * PI) + 40 * Math.sin(lng / 3 * PI)) * 2 / 3
  value += (150 * Math.sin(lng / 12 * PI) + 300 * Math.sin(lng / 30 * PI)) * 2 / 3
  return value
}

export function wgs84ToGcj02(lng, lat) {
  if (outOfChina(lng, lat)) return [lng, lat]
  let dLat = transformLat(lng - 105, lat - 35)
  let dLng = transformLng(lng - 105, lat - 35)
  const radLat = lat / 180 * PI
  const magic = 1 - EE * Math.sin(radLat) ** 2
  const sqrtMagic = Math.sqrt(magic)
  dLat = dLat * 180 / (A * (1 - EE) / (magic * sqrtMagic) * PI)
  dLng = dLng * 180 / (A / sqrtMagic * Math.cos(radLat) * PI)
  return [lng + dLng, lat + dLat]
}

export function gcj02ToWgs84(lng, lat) {
  if (outOfChina(lng, lat)) return [lng, lat]
  const [offsetLng, offsetLat] = wgs84ToGcj02(lng, lat)
  return [2 * lng - offsetLng, 2 * lat - offsetLat]
}

export async function getMinimapFlight(app, mapLng, mapLat) {
  const [lng, lat] = gcj02ToWgs84(mapLng, mapLat)
  const [surface, camera] = await Promise.all([
    app.Tools.Coordinate.TransformPointsByCoordZRef({
      points: [[lng, lat, 0]], coordZRef: 'surface', coordZOffset: 0
    }),
    app.CameraControl.GetCameraPose()
  ])
  const height = resultOf(surface, '查询地图点击位置的地表高度')?.points?.[0]?.[2]
  if (!Number.isFinite(height)) throw new Error('地图点击位置的地表高度无效')
  const yaw = resultOf(camera, '读取相机朝向')?.rotation?.yaw
  if (!Number.isFinite(yaw)) throw new Error('相机朝向无效')
  return {
    targetPosition: [lng, lat, height],
    rotation: { pitch: -45, yaw },
    distance: 300,
    flyTime: 1.5
  }
}

export function cameraHeightToZoom(height, latitude, diameter = 180) {
  const span = 0.15 * Math.max(1, height)
  const zoom = Math.log2(156543.03392 * Math.cos(latitude * PI / 180) / (span / diameter)) - 2
  return Math.max(4, Math.min(19, zoom))
}

let amapLoading = null

export function loadAmap(key, serviceHost) {
  if (window.AMap) return Promise.resolve(window.AMap)
  if (amapLoading) return amapLoading
  if (serviceHost) {
    window._AMapSecurityConfig = {
      serviceHost: serviceHost.startsWith('/') ? new URL(serviceHost, window.location.origin).href : serviceHost
    }
  }

  amapLoading = new Promise((resolve, reject) => {
    const callback = `__minimapAmapReady_${Date.now()}`
    const script = document.createElement('script')
    let timer
    const cleanup = () => {
      clearTimeout(timer)
      delete window[callback]
      script.onerror = null
    }
    const fail = message => {
      cleanup()
      script.remove()
      amapLoading = null
      reject(new Error(message))
    }
    window[callback] = () => {
      cleanup()
      if (window.AMap) resolve(window.AMap)
      else {
        script.remove()
        amapLoading = null
        reject(new Error('高德地图 SDK 未正常初始化'))
      }
    }
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(key)}&callback=${callback}`
    script.onerror = () => fail('高德地图加载失败，请检查密钥、安全代理和网络')
    timer = setTimeout(() => fail('高德地图加载超时，请检查密钥、安全代理和网络'), 15000)
    document.head.appendChild(script)
  })
  return amapLoading
}
