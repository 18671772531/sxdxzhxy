<template>
  <header class="topbar topbar--banner">
    <div class="topbar__inner">
      <div class="topbar__brand">
        <div class="brand__logo">
          <img class="brand__logo-img" :src="logoImg" alt="三峡大学" />
        </div>
        <a class="brand__title" href="/">三峡大学智慧校园IOC</a>
      </div>

      <nav class="nav">
        <template v-for="(item, idx) in menuList" :key="item.path">
          <a
            class="nav__item"
            :class="{ 'is-active': activeMenu === item.path }"
            @click="goMenu(item.path)"
          >{{ item.name }}</a>
          <i v-if="idx < menuList.length - 1" class="nav__dot"></i>
        </template>
      </nav>

      <div class="topbar__right">
        <div class="clock">
          <i class="meta__ico ic ic-clock" aria-hidden="true"></i>
          <div class="clock__txt">
            <div class="clock__time">{{ currentTime }}</div>
            <div class="clock__date">{{ currentDate }}</div>
          </div>
        </div>

        <span class="meta__sep"></span>

        <div class="weather">
          <i class="meta__ico ic ic-weather" aria-hidden="true"></i>
          <span class="weather__temp">{{ weather.temp }}°</span>
          <span class="weather__city">{{ weather.city }}</span>
        </div>

        <span class="meta__sep"></span>

        <button class="topbar__lang" type="button" @click="toggleLang" title="切换语言">
          <i class="ic ic-globe" aria-hidden="true"></i>
          <span>{{ lang }}</span>
        </button>

        <button class="meta__set" type="button" title="设置">
          <i class="ic ic-setting" aria-hidden="true"></i>
        </button>
      </div>
    </div>
  </header>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import logoImg from '@/assets/imgs/logo.png'

const route = useRoute()
const router = useRouter()

const menuList = [
  { name: '概览', path: '/jsc' },
  { name: '资产', path: '/jsc/zc' },
  { name: '人员', path: '/jsc/ry' },
  { name: '安全', path: '/jsc/aq' },
  { name: '教研', path: '/jsc/jy' }
]
const activeMenu = ref('')
function goMenu(path) {
  activeMenu.value = path
  if (route.path !== path) router.push(path)
}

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

// 语言
const lang = ref('中')
function toggleLang() {
  lang.value = lang.value === '中' ? 'EN' : '中'
}

// 天气
const weather = ref({ temp: 23, city: '宜昌' })

onMounted(() => {
  updateTime()
  timer = setInterval(updateTime, 1000)
  activeMenu.value = route.path
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<style lang="scss" scoped src="@/assets/styles/jsc/xld/top.scss"></style>
