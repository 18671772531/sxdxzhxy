<template>
  <div
    class="zc-home"
  >
    <!-- 孪生场景挂载位（全局单例） -->
    <div ref="dtpSlotRef" class="dtp-slot"></div>

    <!-- 顶栏 -->
    <TopBar />

    <!-- 左边面板（黑色渐隐层和面板内容层） -->
      <aside class="side left side--top">
        <!-- 实验设备资产金额 -->
        <div class="asset-total">
          <span class="asset-total__lbl">实验设备资产金额</span>
          <div class="asset-total__num">238,636<i>万元</i></div>
          <div class="asset-total__sub">在账 159,531 套 · 合同 1,972 单</div>
        </div>

        <!-- 模块入口 -->
        <div class="lab-nav">
          <div
            class="lab-nav__item"
            v-for="n in labNav"
            :key="n.key"
            :class="{ 'is-active': activeNav === n.key }"
            @click="toggleNav(n.key)"
          >
            <i class="ic lab-nav__ico" :class="n.icon" aria-hidden="true"></i>
            <span>{{ n.label }}</span>
          </div>
        </div>

        <!-- 弹出的数据面板 -->
        <div class="lab-panel" v-if="activeNav">
          <div class="lab-panel__hd">
            <i class="ic lab-panel__ico" :class="activeItem.icon" aria-hidden="true"></i>
            <span class="lab-panel__title">{{ activeItem.title }}</span>
            <button class="lab-panel__close" type="button" @click="activeNav = null" aria-label="关闭">×</button>
          </div>

          <div class="lab-panel__body">
            <!-- 实验室使用率排行 -->
            <template v-if="activeNav === 'rate'">
              <div class="lab-list">
                <div class="lab-row" v-for="r in rateRank" :key="r.name">
                  <span class="lab-row__name">{{ r.name }}</span>
                  <div class="lab-row__bar"><i :style="{ width: r.pct + '%', background: r.color }"></i></div>
                  <span class="lab-row__val">{{ r.pct }}%</span>
                </div>
              </div>
              <div class="lab-kv" v-for="k in rateSummary" :key="k.label">
                <span>{{ k.label }}</span><b>{{ k.value }}</b>
              </div>
              <p class="lab-note">使用率为年度实际开课与开放机时 ÷ 可用机时，数据按实验室逐间统计。</p>
            </template>

            <!-- 学院开课与人时数 -->
            <template v-else-if="activeNav === 'course'">
              <div class="lab-chart" ref="courseChartRef"></div>
              <div class="lab-legend">
                <span><i style="background: #3b82f6"></i>开课门数（门）</span>
                <span><i style="background: #2fbf9a"></i>人时数（千时）</span>
              </div>
              <div class="lab-kv" v-for="k in courseSummary" :key="k.label">
                <span>{{ k.label }}</span><b>{{ k.value }}</b>
              </div>
              <p class="lab-note">人时数按「千时」换算后与门数共用同一坐标轴，便于直接比较体量。</p>
            </template>

            <!-- 近五年新增设备 -->
            <template v-else-if="activeNav === 'device'">
              <div class="lab-chart" ref="deviceChartRef"></div>
              <div class="lab-kv" v-for="k in deviceSummary" :key="k.label">
                <span>{{ k.label }}</span><b>{{ k.value }}</b>
              </div>
              <p class="lab-note">2022 年起专项设备采购集中在上半年立项，新增台数按验收入账年度统计。</p>
            </template>

            <!-- 实验室风险等级 -->
            <template v-else-if="activeNav === 'risk'">
              <div class="lab-chart" ref="riskChartRef"></div>
              <div class="lab-legend">
                <span><i style="background: #3b82f6"></i>1 级</span>
                <span><i style="background: #2fe3f5"></i>2 级</span>
                <span><i style="background: #ffb14a"></i>3 级</span>
                <span><i style="background: #ff8fa8"></i>4 级</span>
              </div>
              <div class="lab-kv" v-for="k in riskSummary" :key="k.label">
                <span>{{ k.label }}</span><b>{{ k.value }}</b>
              </div>
            </template>

            <!-- 大仪使用机时 -->
            <template v-else-if="activeNav === 'hours'">
              <div class="lab-total">
                <span class="lab-total__lbl">本年度实时大仪使用机时</span>
                <div class="lab-total__num">81,686.77<i>小时</i></div>
              </div>
              <div class="lab-sub-hd"><span>按单次使用费用分档</span><em>小时</em></div>
              <div class="lab-list">
                <div class="lab-row lab-row--hours" v-for="h in hoursRows" :key="h.label">
                  <span class="lab-row__name">{{ h.label }}</span>
                  <div class="lab-row__bar"><i :style="{ width: h.pct + '%', background: h.color }"></i></div>
                  <span class="lab-row__val">{{ h.value }}</span>
                </div>
              </div>
              <div class="lab-kv" v-for="k in hoursSummary" :key="k.label">
                <span>{{ k.label }}</span><b>{{ k.value }}</b>
              </div>
              <p class="lab-note">费用档按单次开机结算金额划分，同一机组可跨多档累计。</p>
            </template>

            <!-- 合同数量与金额 -->
            <template v-else-if="activeNav === 'contract'">
              <div class="lab-chart" ref="contractChartRef"></div>
              <div class="lab-legend">
                <span><i style="background: #3b82f6"></i>合同金额（万元，左轴）</span>
                <span><i style="background: #59e0a5"></i>合同数量（单，右轴）</span>
              </div>
              <div class="lab-kv" v-for="k in contractSummary" :key="k.label">
                <span>{{ k.label }}</span><b>{{ k.value }}</b>
              </div>
            </template>

            <!-- 实验室分类情况 -->
            <template v-else>
              <div class="lab-cat">
                <div class="lab-cat__chart" ref="catChartRef">
                  <div class="lab-cat__center">
                    <b>1,674</b>
                    <span>实验室总套</span>
                  </div>
                </div>
                <ul class="lab-cat__legend">
                  <li class="lab-cat__row" v-for="c in catData" :key="c.name">
                    <i class="lab-cat__dot" :style="{ background: c.color }"></i>
                    <span class="lab-cat__name">{{ c.name }}</span>
                    <b class="lab-cat__val">{{ c.count }}<i>间</i></b>
                    <span class="lab-cat__pct">{{ c.pct }}%</span>
                  </li>
                </ul>
              </div>
              <div class="lab-kv" v-for="k in catSummary" :key="k.label">
                <span>{{ k.label }}</span><b>{{ k.value }}</b>
              </div>
              <p class="lab-note">按实验室用途归类，一套实验室可按间计数，合计 1,674 套 / 564 间在册。</p>
            </template>
          </div>
        </div>
      </aside>


    <!-- 底部栏 -->
    <BottomBar />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import TopBar from './top.vue'
import BottomBar from './bottom.vue'
import { useDtpScene } from '@/composables/useDtpScene'

// 孪生场景挂载位（全局单例，首次访问加载，切页不重新加载）
const dtpSlotRef = ref(null)
useDtpScene(dtpSlotRef)

// 左右面板折叠
const leftCollapsed = ref(false)
const rightCollapsed = ref(false)

// 左侧模块入口
const labNav = ref([
  { key: 'rate', label: '实验室使用率排行', icon: 'ic-chart', title: '实验室使用率排行（TOP29–TOP35）' },
  { key: 'course', label: '学院开课与人时数', icon: 'ic-book', title: '本年度各学院实验开课门数 & 人时数' },
  { key: 'device', label: '近五年新增设备', icon: 'ic-rise', title: '近五年新增设备资产趋势' },
  { key: 'risk', label: '实验室风险等级', icon: 'ic-shield', title: '各单位实验室风险等级情况' },
  { key: 'hours', label: '大仪使用机时', icon: 'ic-clock', title: '本年度大仪使用机时（按费用档）' },
  { key: 'contract', label: '合同数量与金额', icon: 'ic-doc', title: '五年合同数量与金额趋势' },
  { key: 'category', label: '实验室分类情况', icon: 'ic-pie', title: '实验室分类情况' }
])
const activeNav = ref(null)
const activeItem = computed(() => labNav.value.find((n) => n.key === activeNav.value) || {})
function toggleNav(key) {
  activeNav.value = activeNav.value === key ? null : key
}

// 实验室使用率排行
const rateRank = ref([
  { name: 'TOP.29 高分子材料结构与性能实验室', pct: 86.28, color: '#4fb6ff' },
  { name: 'TOP.30 计算机体系结构实验室', pct: 83.28, color: '#2fe3f5' },
  { name: 'TOP.31 无机化学实验室', pct: 82.33, color: '#59e0a5' },
  { name: 'TOP.32 虚拟仿真实验室', pct: 80.45, color: '#a99bff' },
  { name: 'TOP.33 物理原理实验室', pct: 79.56, color: '#ffb14a' },
  { name: 'TOP.34 电工电子综合实验室', pct: 77.39, color: '#ff8fa8' },
  { name: 'TOP.35 电子技术综合实验室', pct: 76.61, color: '#7fb2ff' }
])
const rateSummary = ref([
  { label: '七间实验室平均使用率', value: '80.84 %' },
  { label: '入选门槛（全校第 35 名）', value: '76.61 %' },
  { label: '全校实验室平均使用率', value: '68.20 %' }
])

// 学院开课与人时数
const courseCats = ['机电工程', '自动化学', '轻工化工', '信息工程', '土木交通', '管理学院']
const courseOpen = [186, 164, 132, 148, 122, 96]
const courseHours = [186, 142, 96, 152, 118, 62]
const courseSummary = ref([
  { label: '合计开课', value: '848 门' },
  { label: '合计人时数', value: '75.6 万人时' },
  { label: '单门课平均人时', value: '891 人时 / 门' }
])

// 近五年新增设备
const deviceYears = ['2019', '2020', '2021', '2022', '2023']
const deviceValues = [12480, 9280, 11640, 1860, 1420]
const deviceSummary = ref([
  { label: '五年累计新增', value: '36,680 台' },
  { label: '年均新增', value: '7,336 台' },
  { label: '峰值年份', value: '2019 年 · 12,480 台' }
])

// 实验室风险等级
const riskCats = ['机械工程', '自动化学', '轻工化工', '信息工程', '土木交通', '管理学院', '计算机', '材料能源']
const riskSeries = [
  { name: '1 级', color: '#3b82f6', data: [28, 32, 23, 36, 20, 7, 26, 17] },
  { name: '2 级', color: '#2fe3f5', data: [53, 46, 60, 42, 36, 20, 30, 26] },
  { name: '3 级', color: '#ffb14a', data: [22, 19, 26, 18, 13, 6, 12, 7] },
  { name: '4 级', color: '#ff8fa8', data: [8, 6, 11, 7, 6, 2, 5, 3] }
]
const riskSummary = ref([
  { label: '风险点合计', value: '438 项' },
  { label: '三级及以上', value: '86 项 · 19.6 %' },
  { label: '风险点最多单位', value: '轻工化工 85 项' }
])

// 大仪使用机时
const hoursRows = ref([
  { label: '1 千元以内', value: '35,684.92', pct: 100, color: 'linear-gradient(90deg, #35c4f5, #7df0ff)' },
  { label: '1 千 - 1 万元', value: '33,700.70', pct: 94, color: 'linear-gradient(90deg, #2f9be0, #58c8f5)' },
  { label: '1 万 - 10 万元', value: '11,391.95', pct: 32, color: 'linear-gradient(90deg, #7c6cf0, #a99bff)' },
  { label: '10 万元以上', value: '909.20', pct: 2, color: 'linear-gradient(90deg, #f0a24f, #ffd27a)' }
])
const hoursSummary = ref([
  { label: '合计机时', value: '81,686.77 小时' },
  { label: '覆盖机组', value: '86 台' },
  { label: '单台年均机时', value: '949.8 小时 / 台' },
  { label: '单次千元以内占比', value: '43.7 %' }
])

// 合同数量与金额
const contractYears = ['2020', '2021', '2022', '2023', '2024']
const contractAmounts = [11800, 18600, 52800, 14200, 12416]
const contractCounts = [300, 340, 440, 380, 500]
const contractSummary = ref([
  { label: '五年合同金额', value: '109,816 万元' },
  { label: '五年合同数量', value: '1,972 单' },
  { label: '单均金额', value: '55.7 万元 / 单' },
  { label: '金额峰值年份', value: '2022 年 · 52,800 万元' }
])

// 实验室分类情况
const catData = ref([
  { name: '综合类', count: '669', pct: 40, color: '#2fe3f5' },
  { name: '化学类', count: '311', pct: 19, color: '#59e0a5' },
  { name: '机电类', count: '285', pct: 17, color: '#a99bff' },
  { name: '办公类', count: '192', pct: 11, color: '#ffc95d' },
  { name: '其他', count: '173', pct: 10, color: '#7fb2ff' },
  { name: '生物类', count: '44', pct: 3, color: '#ff8fa8' }
])
const catSummary = ref([
  { label: '实验室总套数', value: '1,674 套' },
  { label: '综合类占比', value: '40.0 %' },
  { label: '生均实验室面积', value: '3.21 ㎡ / 人' }
])

// ============ 图表 ============
const courseChartRef = ref(null)
const deviceChartRef = ref(null)
const riskChartRef = ref(null)
const contractChartRef = ref(null)
const catChartRef = ref(null)
let courseChart = null
let deviceChart = null
let riskChart = null
let contractChart = null
let catChart = null

const axisLabel = { color: 'rgba(180, 205, 235, 0.75)', fontSize: 10 }
const splitLine = { lineStyle: { color: 'rgba(120, 170, 235, 0.22)', type: 'dashed' } }
const baseTooltip = { trigger: 'axis', axisPointer: { type: 'shadow' } }

function initCourseChart() {
  if (!courseChartRef.value) return
  courseChart = echarts.init(courseChartRef.value)
  courseChart.setOption({
    grid: { top: 24, left: 4, right: 8, bottom: 4, containLabel: true },
    tooltip: baseTooltip,
    xAxis: {
      type: 'category',
      data: courseCats,
      axisLine: { lineStyle: { color: 'rgba(120, 170, 235, 0.35)' } },
      axisTick: { show: false },
      axisLabel: { color: '#cfe0f5', fontSize: 10 }
    },
    yAxis: {
      type: 'value',
      max: 200,
      interval: 50,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel,
      splitLine
    },
    series: [
      {
        name: '开课门数',
        type: 'bar',
        barWidth: 10,
        itemStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#6fa8ff' }, { offset: 1, color: '#2f6fe0' }]), borderRadius: [2, 2, 0, 0] },
        label: { show: true, position: 'top', color: '#eaf6ff', fontSize: 9 },
        data: courseOpen
      },
      {
        name: '人时数',
        type: 'bar',
        barWidth: 10,
        itemStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#5ce0b4' }, { offset: 1, color: '#22a37c' }]), borderRadius: [2, 2, 0, 0] },
        label: { show: true, position: 'top', color: '#eaf6ff', fontSize: 9 },
        data: courseHours
      }
    ]
  })
}

function initDeviceChart() {
  if (!deviceChartRef.value) return
  deviceChart = echarts.init(deviceChartRef.value)
  deviceChart.setOption({
    grid: { top: 24, left: 4, right: 8, bottom: 4, containLabel: true },
    tooltip: baseTooltip,
    xAxis: {
      type: 'category',
      data: deviceYears,
      axisLine: { lineStyle: { color: 'rgba(120, 170, 235, 0.35)' } },
      axisTick: { show: false },
      axisLabel: { color: '#cfe0f5', fontSize: 10 }
    },
    yAxis: {
      type: 'value',
      max: 14000,
      interval: 4000,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel,
      splitLine
    },
    series: [{
      type: 'bar',
      barWidth: 26,
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#5fe6ff' }, { offset: 1, color: '#2f80ff' }]),
        borderRadius: [3, 3, 0, 0],
        shadowColor: 'rgba(90, 200, 255, 0.45)',
        shadowBlur: 10
      },
      label: { show: true, position: 'top', color: '#eaf6ff', fontSize: 10 },
      data: deviceValues
    }]
  })
}

function initRiskChart() {
  if (!riskChartRef.value) return
  riskChart = echarts.init(riskChartRef.value)
  riskChart.setOption({
    grid: { top: 24, left: 4, right: 8, bottom: 4, containLabel: true },
    tooltip: baseTooltip,
    xAxis: {
      type: 'category',
      data: riskCats,
      axisLine: { lineStyle: { color: 'rgba(120, 170, 235, 0.35)' } },
      axisTick: { show: false },
      axisLabel: { color: '#cfe0f5', fontSize: 9 }
    },
    yAxis: {
      type: 'value',
      max: 60,
      interval: 10,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel,
      splitLine
    },
    series: riskSeries.map((s) => ({
      name: s.name,
      type: 'bar',
      barWidth: 6,
      itemStyle: { color: s.color, borderRadius: [1, 1, 0, 0] },
      data: s.data
    }))
  })
}

function initContractChart() {
  if (!contractChartRef.value) return
  contractChart = echarts.init(contractChartRef.value)
  contractChart.setOption({
    grid: { top: 28, left: 4, right: 4, bottom: 4, containLabel: true },
    tooltip: { trigger: 'axis' },
    legend: { show: false },
    xAxis: {
      type: 'category',
      data: contractYears,
      axisLine: { lineStyle: { color: 'rgba(120, 170, 235, 0.35)' } },
      axisTick: { show: false },
      axisLabel: { color: '#cfe0f5', fontSize: 10 }
    },
    yAxis: [
      {
        type: 'value',
        max: 60000,
        interval: 20000,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { ...axisLabel, formatter: (v) => (v === 0 ? '0' : v / 10000 + '万') },
        splitLine
      },
      {
        type: 'value',
        max: 600,
        interval: 200,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel,
        splitLine: { show: false }
      }
    ],
    series: [
      {
        name: '合同金额',
        type: 'bar',
        barWidth: 22,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#5fd4ff' }, { offset: 1, color: '#2f80ff' }]),
          borderRadius: [3, 3, 0, 0]
        },
        label: { show: true, position: 'top', color: '#eaf6ff', fontSize: 9, formatter: (p) => p.value.toLocaleString() },
        data: contractAmounts
      },
      {
        name: '合同数量',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        symbol: 'circle',
        symbolSize: 7,
        lineStyle: { width: 2, color: '#59e0a5' },
        itemStyle: { color: '#59e0a5', borderColor: '#062038', borderWidth: 2 },
        data: contractCounts
      }
    ]
  })
}

function initCatChart() {
  if (!catChartRef.value) return
  catChart = echarts.init(catChartRef.value)
  catChart.setOption({
    tooltip: { trigger: 'item', formatter: '{b}：{c} 套（{d}%）' },
    series: [{
      type: 'pie',
      radius: ['56%', '90%'],
      center: ['50%', '50%'],
      label: { show: false },
      labelLine: { show: false },
      itemStyle: { borderWidth: 2, borderColor: 'rgba(6, 20, 40, 0.6)' },
      data: catData.value.map((c) => ({
        name: c.name,
        value: Number(c.count),
        itemStyle: { color: c.color }
      }))
    }]
  })
}

const chartIniters = {
  course: initCourseChart,
  device: initDeviceChart,
  risk: initRiskChart,
  contract: initContractChart,
  category: initCatChart
}

function disposeCharts() {
  ;[courseChart, deviceChart, riskChart, contractChart, catChart].forEach((c) => c && c.dispose())
  courseChart = deviceChart = riskChart = contractChart = catChart = null
}

function handleResize() {
  ;[courseChart, deviceChart, riskChart, contractChart, catChart].forEach((c) => c && c.resize())
}

// 打开面板后再初始化对应图表（隐藏容器尺寸为 0）
watch(activeNav, async () => {
  disposeCharts()
  await nextTick()
  const init = chartIniters[activeNav.value]
  init && init()
})

onMounted(() => {
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  disposeCharts()
})
</script>

<style lang="scss" scoped src="@/assets/styles/jsc/zcstyle.scss"></style>
