<template>
  <div
    class="zc-home"
    :class="{
      'right-collapsed': rightCollapsed
    }"
  >
    <!-- 孪生场景挂载位（全局单例） -->
    <div ref="dtpSlotRef" class="dtp-slot"></div>

    <!-- 顶栏 -->
    <TopBar />



    <!-- 左边面板（经营核心指标） -->
      <aside class="side left side-left-biz">
        <div class="biz-card" v-for="b in bizCards" :key="b.label" :class="b.cls">
          <i class="ic ic-cube biz-card__ico" :class="b.icon" aria-hidden="true"></i>
          <div class="biz-card__txt">
            <b class="biz-card__num">{{ b.value }}<i>{{ b.unit }}</i></b>
            <span class="biz-card__lbl">{{ b.label }}</span>
          </div>
        </div>
      </aside>

     <!-- 右边面板（黑色渐隐层和面板内容层） -->
    <div class="sidescrim sidescrim--r" aria-hidden="false">
      <aside class="side right">
        <!-- 仪器共享机时 TOP5 -->
        <div class="panel panel-share">
          <div class="panel__hd">
            <i class="ic ic-hd ic-clock" aria-hidden="true"></i>
            <span class="panel__title">仪器共享机时 TOP5</span>
          </div>
          <div class="share-rows">
            <div class="share-row" v-for="(s, i) in shareTop" :key="s.name">
              <span class="share-row__rank">{{ String(i + 1).padStart(2, '0') }}</span>
              <span class="share-row__name">{{ s.name }}</span>
              <div class="share-row__track"><i :style="{ width: s.pct + '%' }"></i></div>
              <span class="share-row__val">{{ s.value }}<i>h</i></span>
            </div>
          </div>
          <div class="share-line">
            <span class="share-line__lbl">TOP5 合计机时</span>
            <b class="share-line__val">33,860 <i>小时</i></b>
          </div>
          <div class="share-line share-line--foot">
            <span class="share-line__lbl">平台设备 / 开放机组</span>
            <b class="share-line__val">356 <i>台</i> / 62 <i>套</i></b>
          </div>
        </div>

        <!-- 资产运营效率 -->
        <div class="panel panel-eff">
          <div class="panel__hd">
            <i class="ic ic-hd ic-gauge" aria-hidden="true"></i>
            <span class="panel__title">资产运营效率</span>
          </div>
          <div class="eff-rows">
            <div class="eff-row" v-for="e in efficiency" :key="e.label">
              <span class="eff-row__lbl">{{ e.label }}</span>
              <div class="eff-row__track"><i :class="e.cls" :style="{ width: e.pct + '%' }"></i></div>
              <span class="eff-row__val">{{ e.pct }}%</span>
            </div>
          </div>
          <div class="eff-stats">
            <div class="eff-stat" v-for="s in effStats" :key="s.label">
              <span class="eff-stat__lbl">{{ s.label }}</span>
              <b class="eff-stat__val">{{ s.value }}</b>
            </div>
          </div>
        </div>
      </aside>
    </div>
    <!-- 右边隐藏面板的按钮 -->
    <button class="side-toggle side-toggle--right" type="button" @click="rightCollapsed = !rightCollapsed" aria-label="收起右侧面板">
      <i class="side-toggle__chev ic ic-chev-right" aria-hidden="true"></i>
    </button>

    <!-- 底部四联经营面板 -->
    <section class="jyb-panels">
      <!-- 年度经营收入 -->
      <div class="panel jyb-panel">
        <div class="panel__hd">
          <i class="ic ic-hd ic-clock" aria-hidden="true"></i>
          <span class="panel__title">年度经营收入</span>
          <span class="jyb-panel__unit">2025 · 万元</span>
        </div>
        <div class="jyb-panel__body">
          <div class="jyb-donut" ref="incomeChartRef"></div>
          <ul class="jyb-income-list">
            <li class="jyb-income" v-for="it in incomeItems" :key="it.label">
              <i class="jyb-income__dot" :style="{ background: it.color }"></i>
              <span class="jyb-income__lbl">{{ it.label }}</span>
              <b class="jyb-income__val">{{ it.value }}</b>
              <span class="jyb-income__pct">{{ it.pct }}%</span>
            </li>
          </ul>
        </div>
      </div>

      <!-- 近五年经营走势 -->
      <div class="panel jyb-panel">
        <div class="panel__hd">
          <i class="ic ic-hd ic-rise" aria-hidden="true"></i>
          <span class="panel__title">近五年经营走势</span>
          <span class="jyb-panel__unit">万元</span>
        </div>
        <div class="jyb-panel__body jyb-panel__body--chart">
          <div class="jyb-chart" ref="trendChartRef"></div>
        </div>
      </div>

      <!-- 各板块收入与同比增长 -->
      <div class="panel jyb-panel">
        <div class="panel__hd">
          <i class="ic ic-hd ic-chart" aria-hidden="true"></i>
          <span class="panel__title">各板块收入与同比增长</span>
          <span class="jyb-panel__unit">万元</span>
        </div>
        <div class="jyb-panel__body jyb-panel__body--chart">
          <div class="jyb-chart" ref="sectorChartRef"></div>
        </div>
      </div>

      <!-- 业态数量及占比 -->
      <div class="panel jyb-panel">
        <div class="panel__hd">
          <i class="ic ic-hd ic-layers" aria-hidden="true"></i>
          <span class="panel__title">业态数量及占比</span>
          <button class="jyb-select" type="button">
            经营性住房
            <i class="ic ic-chev-right jyb-select__chev" aria-hidden="true"></i>
          </button>
        </div>
        <div class="jyb-format-hd">
          <span class="jyb-format-hd__lg"><i class="jyb-format-hd__sq"></i>资产总额/万元</span>
          <span class="jyb-format-hd__lg"><i class="jyb-format-hd__dash"></i>占比/%</span>
          <span class="jyb-format-hd__sum">经营性住房 <b>1,680</b> 万元</span>
        </div>
        <div class="jyb-panel__body jyb-panel__body--chart">
          <div class="jyb-chart" ref="formatChartRef"></div>
        </div>
      </div>
    </section>

    <!-- 底部栏 -->
    <BottomBar />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import TopBar from './top.vue'
import BottomBar from './bottom.vue'
import { useDtpScene } from '@/composables/useDtpScene'

// 孪生场景挂载位（全局单例，首次访问加载，切页不重新加载）
const dtpSlotRef = ref(null)
useDtpScene(dtpSlotRef)

// 右侧面板折叠
const rightCollapsed = ref(false)

// 经营核心指标
const bizCards = ref([
  { value: '4,860', unit: '万元', label: '年经营收入', cls: 'is-orange', icon: 'ic-cube--orange' },
  { value: '1,740', unit: '万元', label: '经营净利润', cls: 'is-green', icon: 'ic-cube--green' },
  { value: '8.6', unit: '万㎡', label: '经营性房屋面积', cls: 'is-blue', icon: 'ic-cube--blue' }
])


// 底部面板：年度经营收入构成
const incomeItems = ref([
  { label: '经营性住房', value: '1,680', pct: '34.6', color: '#4fd8f0' },
  { label: '餐饮', value: '860', pct: '17.7', color: '#7ee0b0' },
  { label: '门面租金', value: '1,120', pct: '23.0', color: '#a99bff' },
  { label: '股权分红', value: '780', pct: '16.0', color: '#f5c95d' },
  { label: '大型项目奖励', value: '420', pct: '8.6', color: '#ff9bb3' }
])

// 底部面板：近五年经营走势
const trendYears = ['2021', '2022', '2023', '2024', '2025']
const trendSeries = ref([
  { name: '经营收入', color: '#3fe0ff', data: [3820, 3560, 3980, 4420, 4860] },
  { name: '运营成本', color: '#f5c95d', data: [2720, 2860, 2760, 2880, 3120] },
  { name: '净利润', color: '#6fe0a9', data: [1100, 700, 1220, 1540, 1740] }
])

// 底部面板：各板块收入与同比增长
const sectorData = ref([
  { name: '房屋租赁', y2024: 1069, y2025: 1120, growth: '+4.8%' },
  { name: '技术服务', y2024: 712, y2025: 780, growth: '+9.6%' },
  { name: '培训场馆', y2024: 452, y2025: 480, growth: '+6.2%' },
  { name: '其他', y2024: 195, y2025: 200, growth: '+2.6%' }
])

// 底部面板：业态数量及占比
const formatList = ref([
  { name: '商超车库', count: '42处', total: 520, pct: 31.0 },
  { name: '饮品店', count: '26处', total: 380, pct: 22.6 },
  { name: '教工宿舍', count: '58处', total: 320, pct: 19.0 },
  { name: '临街商铺', count: '12处', total: 260, pct: 15.5 },
  { name: '仓储用房', count: '8处', total: 200, pct: 11.9 }
])


// 右侧面板：仪器共享机时 TOP5
const shareTop = ref([
  { name: '水电楼（B楼）', value: '9,860', pct: 82 },
  { name: '信息技术中心', value: '8,140', pct: 68 },
  { name: '电气实验楼', value: '6,420', pct: 54 },
  { name: '材料分析测试中心', value: '5,280', pct: 44 },
  { name: '结构试验中心', value: '4,160', pct: 35 }
])

// 右侧面板：资产运营效率
const efficiency = ref([
  { label: '房屋出租率', pct: 92.4, cls: 'eff1' },
  { label: '设备开放率', pct: 78.6, cls: 'eff2' },
  { label: '检测产能利用', pct: 84.2, cls: 'eff3' },
  { label: '合同履约率', pct: 96.9, cls: 'eff4' }
])
const effStats = ref([
  { label: '单位面积年产出', value: '565 元/㎡' },
  { label: '设备原值 / 可开放', value: '42.6 亿元 / 78.6%' },
  { label: '合同总数 / 在履约', value: '128 份 / 124 份' }
])


// 核心指标
const kpiList = ref([
  { label: '资产总量', value: '48,650', unit: '台件', cls: '', icon: 'ic-cube ic-cube--orange', starred: true },
  { label: '资产原值', value: '36.8', unit: '亿元', cls: '', icon: 'ic-cube ic-cube--blue' },
  { label: '资产收入', value: '386', unit: '万元', cls: '', icon: 'ic-cube ic-cube--purple' },
  { label: '设备完好率', value: '96', unit: '%', cls: 'good', icon: 'ic-cube ic-cube--green' },
  { label: '设备使用率', value: '76', unit: '%', cls: '', icon: 'ic-cube ic-cube--teal' }
])

// 资产价值分布
const valueDist = ref({
  total: '36.8亿',
  items: [
    { label: '10万以内', value: 38, color: '#2fe3f5' },
    { label: '10-20万', value: 26, color: '#6fe0a9' },
    { label: '20-40万', value: 19, color: '#a99bff' },
    { label: '40-100万', value: 12, color: '#f4c95d' },
    { label: '100万以上', value: 5, color: '#ff9bb3' }
  ]
})

// 各学院资产情况（20万以上）
const collegeAssets = ref([
  { name: '水利与环境学院', value: '1286', count: '1986' },
  { name: '土木与建筑学院', value: '1124', count: '2340' },
  { name: '机械与动力学院', value: '968', count: '1652' },
  { name: '材料与化工学院', value: '842', count: '988' },
  { name: '电气与新能源学院', value: '736', count: '1268' }
])

// 近五年资产购置情况
const purchaseData = ref([
  { year: '2021', value: 300 },
  { year: '2022', value: 2900 },
  { year: '2023', value: 1750 },
  { year: '2024', value: 2450 },
  { year: '2025', value: 4700 }
])

// 大型仪器设备
const deviceStats = ref([
  { value: '86', unit: '台', label: '台账数量' },
  { value: '2.4', unit: '亿', label: '设备原值' },
  { value: '12,680', unit: 'h', label: '共享机时' }
])
const deviceUsage = ref([
  { name: '信息技术中心', pct: 96, cls: 'dc1' },
  { name: '水电楼(B楼)', pct: 88, cls: 'dc2' },
  { name: '信息科学楼', pct: 81, cls: 'dc3' },
  { name: '电气实验楼', pct: 73, cls: 'dc4' }
])

// 本年度资产情况（预算 / 采购 / 在用 / 报废）
const yearSteps = ref([
  { key: 'budget', label: '预算' },
  { key: 'purchase', label: '采购' },
  { key: 'using', label: '在用' },
  { key: 'scrap', label: '报废' }
])
const yearStep = ref('using')
const yearInfo = ref({
  budget: {
    stats: [
      { value: '1.2', unit: '亿', label: '年度预算' },
      { value: '8,460', unit: '万', label: '已执行金额', cls: 'good' },
      { value: '3,540', unit: '万', label: '预算余额' },
      { value: '70.5', unit: '%', label: '预算执行率' }
    ],
    rows: [
      { label: '追加预算', value: '2 次' },
      { label: '待批预算', value: '1,280 万' }
    ]
  },
  purchase: {
    stats: [
      { value: '8,460', unit: '万', label: '采购金额' },
      { value: '36', unit: '单', label: '在途订单' },
      { value: '128', unit: '批', label: '到货验收', cls: 'good' },
      { value: '68', unit: '%', label: '公开招标占比' }
    ],
    rows: [
      { label: '采购周期均值', value: '42 天' },
      { label: '待交付', value: '12 单' }
    ]
  },
  using: {
    cards: [
      { value: '4.2', unit: '万台', label: '在用资产' },
      { value: '12,680', unit: 'h', label: '共享机时' }
    ]
  },
  scrap: {
    stats: [
      { value: '48', unit: '件', label: '待处置' },
      { value: '126', unit: '件', label: '已报废' },
      { value: '38', unit: '万', label: '回收残值' },
      { value: '94.6', unit: '%', label: '处置及时率', cls: 'good' }
    ],
    rows: [
      { label: '报废评估中', value: '12 件' },
      { label: '平均处置周期', value: '18 天' }
    ]
  }
})

// 设备状态与预警
const deviceWarn = ref([
  { label: '高风险', count: 3, cls: 'danger' },
  { label: '预警设备', count: 12, cls: 'warn' },
  { label: '运行正常', count: 341, cls: 'ok' }
])
const overdueTop = ref([
  { name: '分析测试中心', count: 6, pct: 100, cls: 'oc-warm' },
  { name: '物理实验中心', count: 4, pct: 67, cls: 'oc-blue' },
  { name: '化学实验中心', count: 3, pct: 50, cls: 'oc-warm' }
])

// ECharts
const valueChartRef = ref(null)
const purchaseChartRef = ref(null)
let valueChart = null
let purchaseChart = null
let chartObserver = null

function initValueChart() {
  if (!valueChartRef.value) return
  valueChart = echarts.init(valueChartRef.value)
  valueChart.setOption({
    tooltip: { trigger: 'item', formatter: '{b}：{d}%' },
    title: {
      text: valueDist.value.total,
      left: '50%',
      top: '50%',
      textAlign: 'center',
      textVerticalAlign: 'middle',
      textStyle: {
        color: '#ffffff',
        fontSize: 18,
        fontWeight: 800
      }
    },
    series: [{
      type: 'pie',
      radius: ['46%', '88%'],
      center: ['50%', '50%'],
      label: { show: false },
      labelLine: { show: false },
      itemStyle: { borderWidth: 0 },
      data: valueDist.value.items.map((v) => ({
        name: v.label,
        value: v.value,
        itemStyle: { color: v.color }
      }))
    }]
  })
}

function initPurchaseChart() {
  if (!purchaseChartRef.value) return
  const grad = new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: '#5fe6ff' },
    { offset: 1, color: '#7b74f2' }
  ])
  purchaseChart = echarts.init(purchaseChartRef.value)
  purchaseChart.setOption({
    grid: { top: 16, left: 6, right: 10, bottom: 4, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis: {
      type: 'category',
      data: purchaseData.value.map((d) => d.year),
      axisLine: { lineStyle: { color: 'rgba(120,170,235,0.35)' } },
      axisTick: { show: false },
      axisLabel: { color: '#cfe0f5', fontSize: 11 }
    },
    yAxis: {
      type: 'value',
      max: 5000,
      interval: 500,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: 'rgba(180, 205, 235, 0.75)',
        fontSize: 10,
        formatter: (v) => v.toLocaleString()
      },
      splitLine: { lineStyle: { color: 'rgba(120,170,235,0.22)', type: 'dashed' } }
    },
    series: [{
      type: 'bar',
      barWidth: 18,
      itemStyle: {
        color: grad,
        borderRadius: [4, 4, 0, 0],
        shadowColor: 'rgba(90, 200, 255, 0.45)',
        shadowBlur: 12
      },
      data: purchaseData.value.map((d) => d.value)
    }]
  })
}

// 底部四联面板图表
const incomeChartRef = ref(null)
const trendChartRef = ref(null)
const sectorChartRef = ref(null)
const formatChartRef = ref(null)
let incomeChart = null
let trendChart = null
let sectorChart = null
let formatChart = null

function initIncomeChart() {
  if (!incomeChartRef.value) return
  incomeChart = echarts.init(incomeChartRef.value)
  incomeChart.setOption({
    tooltip: { trigger: 'item', formatter: '{b}：{c}万元（{d}%）' },
    title: {
      text: '4,860',
      subtext: '万元',
      left: '50%',
      top: '40%',
      textAlign: 'center',
      textVerticalAlign: 'middle',
      textStyle: { color: '#ffffff', fontSize: 16, fontWeight: 800 },
      subtextStyle: { color: '#9fb8d4', fontSize: 10 }
    },
    series: [{
      type: 'pie',
      radius: ['58%', '88%'],
      center: ['50%', '50%'],
      label: { show: false },
      labelLine: { show: false },
      itemStyle: { borderWidth: 0 },
      data: incomeItems.value.map((v) => ({
        name: v.label,
        value: Number(v.value.replace(/,/g, '')),
        itemStyle: { color: v.color }
      }))
    }]
  })
}

function initTrendChart() {
  if (!trendChartRef.value) return
  trendChart = echarts.init(trendChartRef.value)
  trendChart.setOption({
    color: trendSeries.value.map((s) => s.color),
    grid: { top: 30, left: 6, right: 14, bottom: 2, containLabel: true },
    legend: {
      top: 0,
      left: 'center',
      itemWidth: 12,
      itemHeight: 2,
      itemGap: 16,
      textStyle: { color: '#cfe0f5', fontSize: 11 }
    },
    tooltip: { trigger: 'axis' },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: trendYears,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: 'rgba(120,170,235,0.35)' } },
      axisLabel: { color: '#cfe0f5', fontSize: 10 }
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: 5000,
      interval: 1000,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: 'rgba(180,205,235,0.7)', fontSize: 9 },
      splitLine: { lineStyle: { color: 'rgba(120,170,235,0.18)', type: 'dashed' } }
    },
    series: trendSeries.value.map((s) => ({
      name: s.name,
      type: 'line',
      data: s.data,
      symbol: 'circle',
      symbolSize: 7,
      itemStyle: { color: '#0b1c33', borderColor: s.color, borderWidth: 2 },
      lineStyle: { width: 2.2, color: s.color },
      label: {
        show: true,
        position: 'top',
        color: '#eaf6ff',
        fontSize: 9,
        fontWeight: 600,
        distance: 4,
        formatter: (p) => p.value.toLocaleString()
      }
    }))
  })
}

function initSectorChart() {
  if (!sectorChartRef.value) return
  const barPrev = new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: '#3f6fae' },
    { offset: 1, color: '#1e3f6e' }
  ])
  const barCur = new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: '#7fe9ff' },
    { offset: 1, color: '#2f8fe8' }
  ])
  sectorChart = echarts.init(sectorChartRef.value)
  sectorChart.setOption({
    grid: { top: 26, left: 4, right: 8, bottom: 2, containLabel: true },
    legend: {
      top: 0,
      left: 0,
      itemWidth: 12,
      itemHeight: 2,
      itemGap: 14,
      textStyle: { color: '#cfe0f5', fontSize: 10 }
    },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis: {
      type: 'category',
      data: sectorData.value.map((d) => d.name),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: 'rgba(120,170,235,0.3)' } },
      axisLabel: {
        interval: 0,
        rich: {
          n: { color: '#cfe0f5', fontSize: 10, lineHeight: 15 },
          g: { color: '#ffb14a', fontSize: 9, fontWeight: 700, lineHeight: 13 }
        },
        formatter: (v) => {
          const it = sectorData.value.find((d) => d.name === v)
          return `{n|${v}}\n{g|${it ? it.growth : ''}}`
        }
      }
    },
    yAxis: {
      type: 'value',
      axisLabel: { show: false },
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: 'rgba(120,170,235,0.16)', type: 'dashed' } }
    },
    series: [
      {
        name: '2024',
        type: 'bar',
        barWidth: 11,
        itemStyle: { color: barPrev, borderRadius: [2, 2, 0, 0] },
        data: sectorData.value.map((d) => d.y2024)
      },
      {
        name: '2025',
        type: 'bar',
        barWidth: 11,
        itemStyle: {
          color: barCur,
          borderRadius: [2, 2, 0, 0],
          shadowColor: 'rgba(90,200,255,0.35)',
          shadowBlur: 8
        },
        label: {
          show: true,
          position: 'top',
          color: '#ffffff',
          fontSize: 9,
          fontWeight: 700,
          formatter: (p) => p.value.toLocaleString()
        },
        data: sectorData.value.map((d) => d.y2025)
      }
    ]
  })
}

function initFormatChart() {
  if (!formatChartRef.value) return
  const barCur = new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: '#7fe9ff' },
    { offset: 1, color: '#1f6fd0' }
  ])
  formatChart = echarts.init(formatChartRef.value)
  formatChart.setOption({
    grid: { top: 16, left: 4, right: 10, bottom: 2, containLabel: true },
    tooltip: { trigger: 'axis' },
    xAxis: {
      type: 'category',
      data: formatList.value.map((d) => d.name),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: 'rgba(120,170,235,0.3)' } },
      axisLabel: {
        interval: 0,
        rich: {
          n: { color: '#cfe0f5', fontSize: 10, lineHeight: 15 },
          c: { color: '#8ba7c6', fontSize: 9, lineHeight: 12 }
        },
        formatter: (v) => {
          const it = formatList.value.find((d) => d.name === v)
          return `{n|${v}}\n{c|${it ? it.count : ''}}`
        }
      }
    },
    yAxis: [
      {
        type: 'value',
        min: 0,
        max: 600,
        interval: 300,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: 'rgba(180,205,235,0.7)', fontSize: 9 },
        splitLine: { lineStyle: { color: 'rgba(120,170,235,0.16)', type: 'dashed' } }
      },
      { type: 'value', min: 0, max: 40, show: false }
    ],
    series: [
      {
        name: '资产总额',
        type: 'bar',
        barWidth: 16,
        itemStyle: { color: barCur, borderRadius: [3, 3, 0, 0] },
        label: {
          show: true,
          position: 'top',
          color: '#ffffff',
          fontSize: 9,
          fontWeight: 700
        },
        data: formatList.value.map((d) => d.total)
      },
      {
        name: '占比',
        type: 'line',
        yAxisIndex: 1,
        data: formatList.value.map((d) => d.pct),
        symbol: 'circle',
        symbolSize: 6,
        itemStyle: { color: '#ffd489', borderColor: '#ffffff', borderWidth: 1 },
        lineStyle: { color: '#f5c95d', width: 1.8 },
        label: {
          show: true,
          position: 'top',
          color: '#ffd489',
          fontSize: 9,
          fontWeight: 700,
          formatter: '{c}%'
        }
      }
    ]
  })
}

function handleResize() {
  valueChart && valueChart.resize()
  purchaseChart && purchaseChart.resize()
  incomeChart && incomeChart.resize()
  trendChart && trendChart.resize()
  sectorChart && sectorChart.resize()
  formatChart && formatChart.resize()
}

onMounted(async () => {
  await nextTick()
  initValueChart()
  initPurchaseChart()
  initIncomeChart()
  initTrendChart()
  initSectorChart()
  initFormatChart()
  window.addEventListener('resize', handleResize)

  // 容器尺寸变化（面板拉伸/收起）时同步图表尺寸
  if (typeof ResizeObserver !== 'undefined') {
    chartObserver = new ResizeObserver(() => {
      window.requestAnimationFrame(handleResize)
    })
    valueChartRef.value && chartObserver.observe(valueChartRef.value)
    purchaseChartRef.value && chartObserver.observe(purchaseChartRef.value)
    incomeChartRef.value && chartObserver.observe(incomeChartRef.value)
    trendChartRef.value && chartObserver.observe(trendChartRef.value)
    sectorChartRef.value && chartObserver.observe(sectorChartRef.value)
    formatChartRef.value && chartObserver.observe(formatChartRef.value)
  }
})

onUnmounted(() => {
  if (chartObserver) chartObserver.disconnect()
  window.removeEventListener('resize', handleResize)
  valueChart && valueChart.dispose()
  purchaseChart && purchaseChart.dispose()
  incomeChart && incomeChart.dispose()
  trendChart && trendChart.dispose()
  sectorChart && sectorChart.dispose()
  formatChart && formatChart.dispose()
})
</script>

<style lang="scss" scoped src="@/assets/styles/jsc/zcstyle.scss"></style>
