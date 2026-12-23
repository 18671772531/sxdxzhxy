<template>
  <SceneTrafficButton class="zc-traffic" />
  <CampusSceneNav class="zc-scene-nav" />
  <header class="kt-top">

    <!-- 右侧：斜切的导航标签 -->
    <nav class="kt-nav">
      <a
        v-for="(item, i) in navList"
        :key="item.path"
        class="kt-nav__item"
        :class="{ 'is-active': activeMenu === item.path }"
        @click="goMenu(item.path)"
      >
        <span class="kt-nav__txt">{{ item.name }}</span>
        <i v-if="i < navList.length - 1" class="kt-nav__line"></i>
      </a>
    </nav>
  </header>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SceneTrafficButton from '@/components/SceneTrafficButton/index.vue'
import CampusSceneNav from '@/components/CampusSceneNav/index.vue'

const route = useRoute()
const router = useRouter()

const navList = [
  { name: '首页', path: '/jsc/ks/zc/index' },
  { name: '房产管理', path: '/jsc/ks/zc/fcgl' },
  { name: '大型仪器', path: '/jsc/ks/zc/dxyq' },
  { name: '经营管理', path: '/jsc/ks/zc/jygl' },
  { name: '能耗管理', path: '/jsc/ks/zc/nhgl' }
]

const activeMenu = ref(route.path)
function goMenu(path) {
  activeMenu.value = path
  if (route.path !== path) router.push(path)
}
</script>

<style lang="scss" scoped>
.zc-traffic {
  position: absolute;
  left: calc(20vw + 36px);
  bottom: 72px;
  z-index: 10;
  height: 44px;
  min-width: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 12px;
  border-radius: 24px;
  border: 1px solid rgba(150, 235, 215, 0.52);
  background: rgba(9, 30, 40, 0.8);
  cursor: pointer;
}
:global(.zc-home.left-collapsed .zc-traffic) { left: 16px; }
.zc-scene-nav :deep(.campus-nav) { bottom: 72px; }

// ============ 顶栏 ============
.kt-top {
    bottom: 0;
  position: absolute;
  z-index: 10;
  display: flex;
  align-items: center;
  width: 100%;
  height: 56px;
  padding: 0 24px 0 40px;
  background: linear-gradient(180deg, rgba(9, 26, 48, 0.94), rgba(5, 16, 32, 0.88));
  border-bottom: 1px solid rgba(63, 224, 255, 0.18);
  box-shadow: 0 6px 20px rgba(0, 10, 30, 0.45);
}

.kt-top__left {
  display: flex;
  align-items: center;
  flex: none;
}

.kt-top__ico {
  color: #3fe0ff;
  filter: drop-shadow(0 0 6px rgba(63, 224, 255, 0.7));
}

// 图标后的虚线（点状）装饰
.kt-top__dots {
  width: 340px;
  height: 2px;
  margin-left: 14px;
  background-image: radial-gradient(circle, rgba(63, 224, 255, 0.65) 1px, transparent 1px);
  background-size: 8px 2px;
  background-repeat: repeat-x;
  background-position: 0 center;
  opacity: 0.85;
}

// ============ 导航 ============
.kt-nav {
  position: absolute;
  left: 50%;
  top: 0;
  height: 100%;
  transform: translateX(-50%);
  display: flex;
  align-items: stretch;
}

.kt-nav__item {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 132px;
  padding: 0 0;

  color: #cfe6ff;
  font-size: 14px;
  letter-spacing: 1px;
  white-space: nowrap;
  cursor: pointer;
  transition: color 0.2s;

  &:hover { color: #ffffff; }

  &.is-active {
    color: #ffffff;
    font-weight: 700;

    // 斜切高亮块
    &::before {
      content: "";
      position: absolute;
      inset: 0;
      z-index: 0;
      transform: skewX(-18deg);
      background: linear-gradient(180deg, #3ae4e2, #14b6c8);
      box-shadow: 0 0 18px rgba(48, 226, 224, 0.55);
    }

    .kt-nav__txt { position: relative; z-index: 1; }
    .kt-nav__line { display: none; }
  }
}

.kt-nav__txt {
  position: relative;
  z-index: 1;
}

// 斜向分隔线
.kt-nav__line {
  position: absolute;
  right: 0;
  top: 50%;
  width: 1px;
  height: 22px;
  transform: translateY(-50%) skewX(-18deg);
  background: linear-gradient(180deg, rgba(120, 200, 255, 0), rgba(120, 200, 255, 0.55) 50%, rgba(120, 200, 255, 0));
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

.ic-clip {
  --ic: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='5' y='4.6' width='14' height='15.8' rx='2'/%3E%3Cpath d='M9 4.6V3.2h6v1.4'/%3E%3Cpath d='m8.8 12.6 2.2 2.2 4.4-4.6'/%3E%3C/svg%3E");
}
</style>
