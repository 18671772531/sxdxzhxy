<template>
  <header class="kt-top">
    <!-- 左侧：时间 / 天气 -->
    <div class="kt-top__left">
      <div class="kt-clock">
        <b class="kt-clock__time">{{ currentTime }}</b>
        <span class="kt-clock__date">{{ currentDate }}</span>
      </div>
      <div class="kt-weather">
        <i class="ic ic-weather" aria-hidden="true"></i>
        <b class="kt-weather__temp">{{ weather.temp }}°</b>
      </div>
    </div>

    <!-- 中间：LOGO + 标题 -->
    <div class="kt-brand">
      <img class="kt-brand__logo" :src="logoImg" alt="三峡大学" />
      <div class="kt-brand__txt">
        <span class="kt-brand__name">三峡大学智慧校园IOC</span>
        <span class="kt-brand__en">SMART CAMPUS · IOC</span>
      </div>
      <h1 class="kt-brand__screen">资产管理一张图</h1>
    </div>

    <!-- 右侧：工具按钮 -->
    <div class="kt-top__tools">
      <button class="kt-tool kt-tool--lang" type="button" title="切换语言" @click="toggleLang">
        <i class="ic ic-globe" aria-hidden="true"></i>
        <span>{{ lang }}</span>
      </button>
      <button class="kt-tool kt-tool--plain" type="button" title="面板">
        <i class="ic ic-columns" aria-hidden="true"></i>
      </button>
      <button class="kt-tool kt-tool--plain" type="button" title="返回" @click="goBack">
        <i class="ic ic-arrow-left" aria-hidden="true"></i>
      </button>
      <button class="kt-tool kt-tool--circle" type="button" title="设置">
        <i class="ic ic-setting" aria-hidden="true"></i>
      </button>
    </div>
  </header>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import logoImg from '@/assets/imgs/logo.png'

const router = useRouter()

// 时间
const currentTime = ref('')
const currentDate = ref('')
let timer = null
function updateTime() {
  const now = new Date()
  const h = String(now.getHours()).padStart(2, '0')
  const m = String(now.getMinutes()).padStart(2, '0')
  const s = String(now.getSeconds()).padStart(2, '0')
  currentTime.value = `${h}:${m}:${s}`
  const y = now.getFullYear()
  const mo = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  currentDate.value = `${y}/${mo}/${d}`
}

// 天气
const weather = ref({ temp: 23 })

// 语言
const lang = ref('中')
function toggleLang() {
  lang.value = lang.value === '中' ? 'EN' : '中'
}

// 返回：固定回到 jsc/zc 页面
function goBack() {
  router.push('/jsc/zc')
}

onMounted(() => {
  updateTime()
  timer = setInterval(updateTime, 1000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<style lang="scss" scoped>
// ============ 顶栏 ============
.kt-top {
  position: relative;
  z-index: 10;
  display: flex;
  align-items: center;
  width: 100%;
  height: 64px;
  padding: 0 28px;
  flex: none;
  background: linear-gradient(180deg, rgba(4, 12, 26, 0.96) 0%, rgba(4, 12, 26, 0.74) 66%, rgba(4, 12, 26, 0.30) 100%);

  // 底部点状装饰线
  &::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 2px;
    background-image: radial-gradient(circle, rgba(63, 224, 255, 0.75) 1px, transparent 1.4px);
    background-size: 9px 2px;
    background-repeat: repeat-x;
    opacity: 0.8;
  }
}

// ============ 左侧：时间 / 天气 ============
.kt-top__left {
  display: flex;
  align-items: center;
  gap: 26px;
  flex: none;
}

.kt-clock {
  display: flex;
  flex-direction: column;
  gap: 2px;

  &__time {
    font-size: 22px;
    font-weight: 700;
    line-height: 1;
    letter-spacing: 1px;
    color: #ffffff;
    font-variant-numeric: tabular-nums;
    text-shadow: 0 0 12px rgba(120, 200, 255, 0.45);
  }

  &__date {
    font-size: 12px;
    line-height: 1;
    color: rgba(200, 220, 240, 0.55);
    font-variant-numeric: tabular-nums;
  }
}

.kt-weather {
  display: flex;
  align-items: center;
  gap: 8px;

  &__temp {
    font-size: 17px;
    font-weight: 700;
    color: #ffffff;
  }

  .ic-weather {
    width: 30px;
    height: 30px;
  }
}

// ============ 中间：LOGO + 标题 ============
.kt-brand {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  gap: 14px;
  white-space: nowrap;

  &__logo {
    width: 40px;
    height: 40px;
    flex: none;
    object-fit: contain;
    filter: drop-shadow(0 0 8px rgba(63, 180, 255, 0.6));
  }

  &__txt {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  &__name {
    font-size: 20px;
    font-weight: 700;
    letter-spacing: 1px;
    color: #ffffff;
    text-shadow: 0 0 14px rgba(63, 180, 255, 0.5);
  }

  &__en {
    font-size: 9px;
    font-weight: 500;
    letter-spacing: 3.4px;
    color: rgba(170, 200, 230, 0.72);
  }

  &__screen {
    margin: 0 0 0 10px;
    padding: 2px 4px;
    font-size: 30px;
    font-weight: 800;
    font-style: italic;
    letter-spacing: 2px;
    background: linear-gradient(180deg, #c8f4ff 0%, #5fd0ff 46%, #2f8dff 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    filter: drop-shadow(0 0 10px rgba(63, 190, 255, 0.55));
  }
}

// ============ 右侧工具栏 ============
.kt-top__tools {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-left: auto;
  flex: none;
}

.kt-tool {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  background: none;
  color: #8fdcff;
  cursor: pointer;
  transition: background 0.2s, color 0.2s, box-shadow 0.2s;

  &--lang {
    gap: 6px;
    height: 30px;
    padding: 0 13px;
    border-radius: 16px;
    border: 1px solid rgba(120, 200, 255, 0.35);
    background: rgba(20, 60, 100, 0.35);
    font-size: 13px;
    letter-spacing: 1px;
    color: #eaf6ff;

    .ic { width: 16px; height: 16px; }

    &:hover { background: rgba(63, 224, 255, 0.16); }
  }

  &--plain {
    width: 30px;
    height: 30px;

    &:hover { color: #ffffff; }
  }

  &--circle {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    border: 1px solid rgba(120, 200, 255, 0.45);
    background: rgba(30, 90, 150, 0.35);
    box-shadow: 0 0 10px rgba(63, 200, 255, 0.25);

    &:hover { background: rgba(63, 224, 255, 0.25); }
  }
}

// ============ 图标（统一用 <i class="ic ic-xxx"> 调用） ============
.ic {
  display: inline-block;
  width: 18px;
  height: 18px;
  flex: none;
  background-color: currentColor;
  -webkit-mask: var(--ic) center / contain no-repeat;
  mask: var(--ic) center / contain no-repeat;
}

.ic-globe {
  --ic: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='12' cy='12' r='10'/%3E%3Cpath d='M2 12h20'/%3E%3Cpath d='M12 2a15 15 0 0 1 0 20'/%3E%3Cpath d='M12 2a15 15 0 0 0 0 20'/%3E%3C/svg%3E");
}

.ic-columns {
  --ic: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23000'%3E%3Crect x='4' y='4' width='4.6' height='16' rx='1.4'/%3E%3Crect x='9.7' y='4' width='4.6' height='16' rx='1.4'/%3E%3Crect x='15.4' y='4' width='4.6' height='16' rx='1.4'/%3E%3C/svg%3E");
}

.ic-arrow-left {
  --ic: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 12H4'/%3E%3Cpath d='m10 6-6 6 6 6'/%3E%3C/svg%3E");
}

.ic-setting {
  --ic: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48' fill='none' stroke='%23000' stroke-width='3'%3E%3Ccircle cx='24' cy='24' r='5'/%3E%3Cpath d='M38.6 24c0-1 .1-2 .2-3l4-2.9-4-7-4.7 1.9c-2.3-2-4.8-3.7-7.6-4.9L25.7 3h-3.4l-.8 5.1c-2.8 1.2-5.3 2.9-7.6 4.9L9.2 11l-4 7 4 2.9c.1 1 .2 2 .2 3s-.1 2-.2 3l-4 2.9 4 7 4.7-1.9c2.3 2 4.8 3.7 7.6 4.9l.8 5.1h3.4l.8-5.1c2.8-1.2 5.3-2.9 7.6-4.9l4.7 1.9 4-7-4-2.9c-.1-1-.2-2-.2-3z'/%3E%3C/svg%3E");
}

// 彩色天气图标（太阳 + 云），保留原配色
.ic-weather {
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48' fill='none'%3E%3Ccircle cx='19' cy='18' r='8' fill='%23FFD66B'/%3E%3Cg stroke='%23FFD66B' stroke-width='2.4' stroke-linecap='round'%3E%3Cpath d='M19 5v3M19 28v3M6 18h3M29 18h3M10 9l2 2M26 9l-2 2M10 27l2-2M26 27l-2 2'/%3E%3C/g%3E%3Cpath d='M16 34a8 8 0 0 1 15-3 6 6 0 0 1-1 12H18a6 6 0 0 1-2-9z' fill='%23A9C4EA'/%3E%3C/svg%3E") center / contain no-repeat;
}
</style>
