import { cosImageUrl } from '../../utils/cos.js'

function labelImages(kind, env = import.meta.env, origin = globalThis.location?.origin) {
  if (!env) return null
  const source = env.VITE_BUILDING_LABEL_SOURCE ?? 'cos'
  try {
    const image = name => source === 'local'
      ? new URL(`scene/${name}`, new URL(env.BASE_URL ?? '/', origin)).href
      : cosImageUrl(name, env.VITE_COS_BASE_URL)
    const url = new URL(image(`${kind}-label.png`))
    // 云渲染机上的回环地址并不指向前端开发机。
    if (['local', 'cos'].includes(source) && ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password &&
        !/^(localhost\.?$|127\.|0\.0\.0\.0$|\[::1\]$)/i.test(url.hostname)) {
      return { normal: url.href, hover: image(`${kind}-label-hover.png`) }
    }
  } catch (error) {
    if (!(error instanceof TypeError)) throw error
  }
  console.warn(`[校园交互] ${kind === 'room' ? '房间' : '楼栋'}底图地址不可用（${source}），请配置云端可访问的 HTTP(S) 地址。暂用纯色标签。`)
  return null
}

export const buildingLabelImages = (env, origin) => labelImages('building', env, origin)
export const roomLabelImages = (env, origin) => labelImages('room', env, origin)

function labelFrame(images, width, height, markerHeight, pinY, offsetX = 0) {
  const top = images ? pinY : height
  const left = offsetX - width / 2
  return {
    marker: images && {
      markerVisible: true,
      markerNormalUrl: images.normal,
      markerActivateUrl: images.hover,
      markerSize: [width, markerHeight],
      markerOffset: [offsetX, pinY - markerHeight]
    },
    // WDP 的 Y 偏移向上为正；屏幕拾取向下为正。圆点中心对准场景锚点，文字层不含引线。
    hitOffset: [left, -top],
    panel: {
      width, height, visible: true, offset: [left, top],
      zIndex: 0, // 让 marker 接收悬停，避免透明文字层拦截激活图片。
      background: [images ? '00000000' : '08243bed', '']
    }
  }
}

export function buildingLabelStyle(name, images, minWidth = 116) {
  // 云端实测 12 号字每个汉字占 16px。图标占宽度的 1/5，面板取偶数宽以便居中。
  const textWidth = name.length * 16
  const contentWidth = images ? Math.max(minWidth, (textWidth + 14) / 0.8) : 24 + textWidth
  const width = Math.ceil(contentWidth / 2) * 2
  const height = 32
  return {
    ...labelFrame(images, width, height, 52, 48),
    text: {
      width, height, fontSize: 12, padding: images ? `7 10 0 ${Math.ceil(width / 5)}` : '7 10 0 10',
      color: 'f4fcffff', textAlign: 'center', autoWrap: false, scrollSpeed: 0, scrollPolicy: 'default'
    }
  }
}

// 房号和资产专题共用门形标牌，按原图比例对齐分隔线与定位圆点。
const iconRatio = 44 / 152

function roomFrame(images, width, height, fontSize, autoWrap, summaryColor = 'd4efffff', offsetX = 0) {
  const left = images ? Math.ceil(width * iconRatio) : 6
  const summaryHeight = Math.min(30, Math.round(height * 26 / 56))
  return {
    ...labelFrame(images, width, height, Math.round(height * 78 / 56), Math.round(height * 70 / 56), offsetX),
    text: {
      width, height: height - summaryHeight, fontSize, padding: `5 6 0 ${left}`,
      color: 'ffffffff', textAlign: 'center', autoWrap, scrollSpeed: 0, scrollPolicy: 'default'
    },
    specific: {
      content2: { width, height: summaryHeight, fontSize: 12, padding: `1 6 0 ${left}`, color: summaryColor, textAlign: 'center', autoWrap: false }
    }
  }
}

export function roomLabelStyle(images) {
  return roomFrame(images, 152, 56, 16, false)
}

export function spaceLabelStyle(name, images) {
  // 12 号字按每汉字 16px 预留，超长楼名在数量上方分两行显示。
  if (name.length > 11) return roomFrame(images, 224, 78, 12, true)
  if (name.length > 7) return roomFrame(images, 260, 68, 12, false)
  return roomFrame(images, 176, 52, 12, false)
}

export function assetLabelStyle(name, images) {
  const wrap = name.length > 11
  return roomFrame(images, 272, wrap ? 78 : 56, 12, wrap, 'ffd36bff')
}

function collegeLabelStyle(lines, images) {
  const longest = Math.max(...lines.map(line => line.length))
  const width = Math.ceil((longest * 16 + 10) / (1 - iconRatio) / 2) * 2
  const rowHeight = lines.length === 2 ? 32 : 19
  const frame = roomFrame(images, width, rowHeight * lines.length, 12, false)
  const padding = `${Math.floor((rowHeight - 16) / 2)} 6 0 ${images ? Math.ceil(width * iconRatio) : 6}`
  const text = { ...frame.text, height: rowHeight, padding }
  const specific = {}
  for (let i = 1; i < lines.length; i++) specific[`content${i + 1}`] = { ...text, color: 'd4efffff' }
  return { ...frame, text, specific }
}

export function createThemeLabelStyle(theme, env) {
  const building = ['college', 'func'].includes(theme) ? buildingLabelImages(env) : null
  const room = ['space', 'assets', 'college', 'turnover'].includes(theme) ? roomLabelImages(env) : null
  return ({ name, lines, color, labelOffsetX }) => {
    if (theme === 'space') return spaceLabelStyle(name, room)
    if (theme === 'assets') return assetLabelStyle(name, room)
    if (theme === 'college') return lines.length === 1
      ? buildingLabelStyle(lines[0], building)
      : collegeLabelStyle(lines, room)
    if (theme === 'func') return buildingLabelStyle(lines[0], building, 96)
    if (theme === 'turnover') return roomFrame(room, name.length <= 3 ? 154 : 178, 52, 12, false, `${color}ff`, labelOffsetX)
  }
}
