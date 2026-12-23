<template>
  <div class="zc-home">
    <!-- 孪生场景挂载位（全局单例） -->
    <div ref="dtpSlotRef" class="dtp-slot"></div>

    <!-- 顶栏 -->
    <TopBar />

    <!-- 左侧菜单 -->
    <nav class="nh-nav">
      <button
        v-for="m in menus"
        :key="m.key"
        class="nh-nav__item"
        :class="{ 'is-active': activeMenu === m.key && !panelClosed }"
        type="button"
        @click="selectMenu(m.key)"
      >
        <i class="ic nh-nav__ico" :class="m.icon" aria-hidden="true"></i>
        <span class="nh-nav__lbl">{{ m.label }}</span>
      </button>
    </nav>

    <!-- 右侧详情面板 -->
    <div v-if="!panelClosed" class="nh-panel">
      <!-- 综合能耗大盘 -->
      <div v-if="activeMenu === 'total'" class="nh-card">
        <div class="nh-card__hd">
          <i class="ic ic-hd ic-rise" aria-hidden="true"></i>
          <span class="nh-card__title">全校综合能耗与费用</span>
          <button class="nh-card__close" type="button" aria-label="关闭" @click="panelClosed = true">
            <i class="ic ic-close" aria-hidden="true"></i>
          </button>
        </div>
        <div class="nh-sec">
          <div class="nh-sec__lbl">今日总能耗</div>
          <div class="nh-big">18,500<i>kWh</i></div>
          <div class="nh-sub">较昨日 <b class="nh-up">↑1.1%</b> · 近 7 日均值 18,257 kWh</div>
        </div>
        <div class="nh-chart nh-chart--line" ref="totalChartRef"></div>
        <div class="nh-duo">
          <div class="nh-duo__card">
            <span class="nh-duo__lbl">今日总水耗</span>
            <b class="nh-duo__val">3,200<i>吨</i></b>
            <span class="nh-duo__sub">较昨日 <em class="nh-down">↓1.2%</em></span>
          </div>
          <div class="nh-duo__card nh-duo__card--fee">
            <span class="nh-duo__lbl">今日产生费用</span>
            <b class="nh-duo__val">1.6<i>万元</i></b>
            <span class="nh-duo__sub">电 1.15 万 + 水 0.45 万</span>
          </div>
        </div>
        <div class="nh-foot">
          <span class="nh-foot__txt">数据每 5 分钟刷新 · 含 32 栋楼宇计量</span>
          <button class="nh-foot__btn" type="button">查看明细 <i class="ic ic-chev-right" aria-hidden="true"></i></button>
        </div>
      </div>

      <!-- 水耗 / 电耗监测 -->
      <div v-else-if="activeMenu === 'water'" class="nh-card">
        <div class="nh-card__hd">
          <i class="ic ic-hd ic-drop" aria-hidden="true"></i>
          <span class="nh-card__title">水耗 / 电耗监测</span>
          <div class="nh-mini-wrap">
            <button class="nh-mini" type="button" @click="modeOpen = !modeOpen">
              {{ energyMode === 'water' ? '水耗监测' : '电耗监测' }}
              <i class="ic ic-chev-right nh-mini__chev" aria-hidden="true"></i>
            </button>
            <ul v-if="modeOpen" class="nh-mini__menu">
              <li :class="{ 'is-active': energyMode === 'water' }" @click="setMode('water')">水耗监测</li>
              <li :class="{ 'is-active': energyMode === 'power' }" @click="setMode('power')">电耗监测</li>
            </ul>
          </div>
          <button class="nh-card__close" type="button" aria-label="关闭" @click="panelClosed = true">
            <i class="ic ic-close" aria-hidden="true"></i>
          </button>
        </div>

        <!-- 水耗 -->
        <template v-if="energyMode === 'water'">
          <button class="nh-link" type="button">
            <i class="nh-link__dot"></i>查看全校水耗与管网漏损情况
          </button>
          <div class="nh-sec">
            <div class="nh-sec__lbl">全校今日总水耗</div>
            <div class="nh-big">3,200<i>吨</i></div>
            <div class="nh-sub">较昨日 <b class="nh-down">↓1.2%</b> · 近 7 日均值 3,224 吨</div>
          </div>
          <div class="nh-duo">
            <div class="nh-duo__card">
              <span class="nh-duo__lbl">管网总漏损率</span>
              <b class="nh-duo__val">6.8<i>%</i></b>
              <div class="nh-mini-track"><i style="width: 85%"></i></div>
              <span class="nh-duo__sub">控制线 8% · 处于正常区间</span>
            </div>
            <div class="nh-duo__card">
              <span class="nh-duo__lbl">今日产水费用</span>
              <b class="nh-duo__val">0.45<i>万元</i></b>
              <span class="nh-duo__sub">单价 1.40 元/吨 · 预算内</span>
            </div>
          </div>
          <div class="nh-subhd">用水结构 <em>按用途分区</em></div>
          <div class="nh-stack">
            <i class="nh-s1" style="width: 46%"></i>
            <i class="nh-s2" style="width: 31%"></i>
            <i class="nh-s3" style="width: 23%"></i>
          </div>
          <div class="nh-row" v-for="u in waterUse" :key="u.name">
            <i class="nh-row__dot" :class="u.cls"></i>
            <span class="nh-row__name">{{ u.name }}</span>
            <span class="nh-row__meta">{{ u.meta }}</span>
            <b class="nh-row__val">{{ u.pct }}% · {{ u.val }} 吨</b>
          </div>
        </template>

        <!-- 电耗 -->
        <template v-else>
          <button class="nh-link" type="button">
            <i class="nh-link__dot"></i>查看全校电耗与用电结构情况
          </button>
          <div class="nh-sec">
            <div class="nh-sec__lbl">全校今日总电耗</div>
            <div class="nh-big">18,500<i>kWh</i></div>
            <div class="nh-sub">较昨日 <b class="nh-up">↑1.1%</b> · 近 7 日均值 18,257 kWh</div>
          </div>
          <div class="nh-duo">
            <div class="nh-duo__card">
              <span class="nh-duo__lbl">实时总负荷</span>
              <b class="nh-duo__val">2,860<i>kW</i></b>
              <div class="nh-mini-track"><i style="width: 66%"></i></div>
              <span class="nh-duo__sub">今日峰值 3,120 kW（14:20）</span>
            </div>
            <div class="nh-duo__card">
              <span class="nh-duo__lbl">今日电费</span>
              <b class="nh-duo__val">1.15<i>万元</i></b>
              <span class="nh-duo__sub">综合单价 0.62 元/kWh</span>
            </div>
          </div>
          <div class="nh-subhd">用电结构 <em>按负荷类型</em></div>
          <div class="nh-stack">
            <i class="nh-e1" style="width: 42%"></i>
            <i class="nh-e2" style="width: 33%"></i>
            <i class="nh-s3" style="width: 25%"></i>
          </div>
          <div class="nh-row" v-for="u in powerUse" :key="u.name">
            <i class="nh-row__dot" :class="u.cls"></i>
            <span class="nh-row__name">{{ u.name }}</span>
            <span class="nh-row__meta">{{ u.meta }}</span>
            <b class="nh-row__val">{{ u.pct }}% · {{ u.val }} kWh</b>
          </div>
        </template>
      </div>

      <!-- 节能降耗 -->
      <div v-else class="nh-card">
        <div class="nh-card__hd">
          <i class="ic ic-hd ic-leaf" aria-hidden="true"></i>
          <span class="nh-card__title">节能成效与双碳管理</span>
          <button class="nh-card__close" type="button" aria-label="关闭" @click="panelClosed = true">
            <i class="ic ic-close" aria-hidden="true"></i>
          </button>
        </div>
        <div class="nh-save">
          <div class="nh-ring" ref="saveChartRef"></div>
          <ul class="nh-save__list">
            <li>
              <span>较去年同期节能</span>
              <b class="nh-green">↓ 12.5%</b>
            </li>
            <li>
              <span>新能源发电量</span>
              <b class="nh-green">4,500 <i>kWh</i></b>
              <em>屋顶光伏 · 占今日用电 24.3%</em>
            </li>
            <li>
              <span>累计减碳</span>
              <b class="nh-green">747 <i>t</i></b>
            </li>
          </ul>
        </div>
        <div class="nh-progress"><i style="width: 86%"></i></div>
        <div class="nh-foot">
          <span class="nh-foot__txt">年度节电目标 150 万 kWh · 已完成 128.6 万</span>
          <button class="nh-foot__btn" type="button">查看明细 <i class="ic ic-chev-right" aria-hidden="true"></i></button>
        </div>
      </div>
    </div>

    <!-- 底部栏 -->
    <BottomBar />
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import TopBar from './top.vue'
import BottomBar from './bottom.vue'
import { useDtpScene } from '@/composables/useDtpScene'

// 孪生场景挂载位（全局单例，首次访问加载，切页不重新加载）
const dtpSlotRef = ref(null)
useDtpScene(dtpSlotRef)

// 左侧菜单
const menus = [
  { key: 'total', label: '综合能耗大盘', icon: 'ic-chart' },
  { key: 'water', label: '水耗/电耗监测', icon: 'ic-drop' },
  { key: 'save', label: '节能降耗', icon: 'ic-leaf' }
]
const activeMenu = ref('total')
const panelClosed = ref(false)

function selectMenu(key) {
  activeMenu.value = key
  panelClosed.value = false
}

// 水耗 / 电耗监测切换
const energyMode = ref('water')
const modeOpen = ref(false)

function setMode(mode) {
  energyMode.value = mode
  modeOpen.value = false
}

// 用水结构
const waterUse = ref([
  { name: '宿舍', meta: '含 14 栋公寓', pct: 46, val: '1,472', cls: 'nh-dot--1' },
  { name: '教学', meta: '含实验楼', pct: 31, val: '992', cls: 'nh-dot--2' },
  { name: '家属区', meta: '含食堂', pct: 23, val: '736', cls: 'nh-dot--3' }
])

// 用电结构
const powerUse = ref([
  { name: '空调', meta: '含多联机 / 中央空调', pct: 42, val: '7,770', cls: 'nh-dot--e1' },
  { name: '动力', meta: '电梯 / 水泵 / 实验设备', pct: 33, val: '6,105', cls: 'nh-dot--e2' },
  { name: '照明', meta: '含路灯与景观', pct: 25, val: '4,625', cls: 'nh-dot--e3' }
])

// ECharts
const totalChartRef = ref(null)
const saveChartRef = ref(null)
let totalChart = null
let saveChart = null

function disposeCharts() {
  totalChart && totalChart.dispose()
  totalChart = null
  saveChart && saveChart.dispose()
  saveChart = null
}

function initTotalChart() {
  if (!totalChartRef.value) return
  totalChart = echarts.init(totalChartRef.value)
  totalChart.setOption({
    grid: { top: 14, left: 6, right: 10, bottom: 2, containLabel: true },
    tooltip: { trigger: 'axis' },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: ['10/24', '10/25', '10/26', '10/27', '10/28', '10/29', '10/30'],
      axisTick: { show: false },
      axisLine: { lineStyle: { color: 'rgba(120,170,235,0.3)' } },
      axisLabel: { color: '#8ba7c6', fontSize: 10 }
    },
    yAxis: { type: 'value', min: 17000, max: 19000, show: false },
    series: [{
      type: 'line',
      symbol: 'circle',
      symbolSize: 6,
      data: [17940, 18320, 18010, 18480, 18160, 18540, 18360],
      lineStyle: { color: '#5fe6ff', width: 2 },
      itemStyle: { color: '#0b1c33', borderColor: '#5fe6ff', borderWidth: 2 },
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(63,224,255,0.22)' },
          { offset: 1, color: 'rgba(63,224,255,0)' }
        ])
      }
    }]
  })
}

function initSaveChart() {
  if (!saveChartRef.value) return
  saveChart = echarts.init(saveChartRef.value)
  saveChart.setOption({
    title: {
      text: '85%',
      subtext: '年度目标完成率',
      left: '50%',
      top: '40%',
      textAlign: 'center',
      textVerticalAlign: 'middle',
      textStyle: { color: '#ffffff', fontSize: 30, fontWeight: 800 },
      subtextStyle: { color: '#9fb8d4', fontSize: 11 }
    },
    series: [{
      type: 'pie',
      radius: ['76%', '90%'],
      center: ['50%', '50%'],
      startAngle: 90,
      silent: true,
      label: { show: false },
      labelLine: { show: false },
      data: [
        {
          value: 85,
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 1, 1, [
              { offset: 0, color: '#5fe6ff' },
              { offset: 1, color: '#59f0b0' }
            ]),
            borderRadius: 4
          }
        },
        { value: 15, itemStyle: { color: 'rgba(42,74,110,0.45)' } }
      ]
    }]
  })
}

function renderCharts() {
  disposeCharts()
  if (panelClosed.value) return
  nextTick(() => {
    if (activeMenu.value === 'total') initTotalChart()
    if (activeMenu.value === 'save') initSaveChart()
  })
}

function handleResize() {
  totalChart && totalChart.resize()
  saveChart && saveChart.resize()
}

watch([activeMenu, panelClosed], renderCharts)

onMounted(() => {
  renderCharts()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  disposeCharts()
})
</script>

<style lang="scss" scoped src="@/assets/styles/jsc/zcstyle.scss"></style>
