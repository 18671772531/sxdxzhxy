<template>
  <div
    class="gl-overview"
    :class="{
      'kpi-collapsed': kpiCollapsed,
      'left-collapsed': leftCollapsed,
      'right-collapsed': rightCollapsed
    }"
  >
    <!-- 孪生场景挂载位（全局单例） -->
    <div ref="dtpSlotRef" class="dtp-slot"></div>
    <SceneMinimap v-if="!mapHidden" :right-collapsed="rightCollapsed" />
    <CampusSceneNav />

    <!-- 左边面板（黑色渐隐层和面板内容层） -->
    <div class="sidescrim sidescrim--l" aria-hidden="false">
    <!-- 左侧面板：资产价值 / 各学院资产 / 五年购置 -->
    <aside class="side left">
      <!-- 资产价值分布 -->
      <div class="panel panel-value">
        <div class="panel__hd">
          <span class="panel__tag"></span>
          <span class="panel__title">资产价值分布</span>
        </div>
        <div class="value-box">
          <div class="value-chart" ref="valueChartRef"></div>
          <ul class="value-legend">
            <li class="value-legend__item" v-for="v in valueDist.items" :key="v.label">
              <i class="value-legend__dot" :style="{ background: v.color }"></i>
              <span class="value-legend__lbl">{{ v.label }}</span>
              <span class="value-legend__pct">{{ v.value }}%</span>
            </li>
          </ul>
        </div>
      </div>

      <!-- 各学院资产情况（20万以上） -->
      <div class="panel">
        <div class="panel__hd">
          <span class="panel__tag"></span>
          <span class="panel__title">各学院资产情况<em class="panel__title-sub">（20万以上）</em></span>
        </div>
        <div class="college-row" v-for="(c, i) in collegeAssets" :key="c.name">
          <span class="college-row__rank" :class="'rank' + (i + 1)">{{ i + 1 }}</span>
          <span class="college-row__name">{{ c.name }}</span>
          <span class="college-row__val">{{ c.value }}<i>万元</i></span>
          <span class="college-row__cnt">{{ c.count }}<i>件</i></span>
        </div>
      </div>

      <!-- 近五年资产购置情况 -->
      <div class="panel panel-purchase">
        <div class="panel__hd">
          <span class="panel__tag"></span>
          <span class="panel__title">近五年资产购置情况</span>
        </div>
        <div class="purchase-chart" ref="purchaseChartRef"></div>
      </div>
    </aside>
    </div>
    <!-- 左边隐藏面板的按钮 -->
    <button class="side-toggle side-toggle--left" type="button" @click="leftCollapsed = !leftCollapsed" aria-label="收起左侧面板">
      <i class="side-toggle__chev ic ic-chev-left" aria-hidden="true"></i>
    </button>

    <!-- 右边面板（黑色渐隐层和面板内容层） -->
    <div class="sidescrim sidescrim--r" aria-hidden="false">
      <!-- 右侧面板：大型仪器设备 / 本年度资产 / 设备状态与预警 -->
    <aside class="side right">
      <!-- 大型仪器设备 -->
      <div class="panel panel-device">
        <div class="panel__hd panel__hd--link" title="查看资产首页" @click="goAssetHome">
          <span class="panel__tag"></span>
          <span class="panel__title">大型仪器设备</span>
          <i class="ic ic-chev-right panel__more" aria-hidden="true"></i>
        </div>
        <div class="dev-stats">
          <div class="dev-stat" v-for="s in deviceStats" :key="s.label">
            <b>{{ s.value }}<i>{{ s.unit }}</i></b>
            <span>{{ s.label }}</span>
          </div>
        </div>
        <div class="dev-row" v-for="d in deviceUsage" :key="d.name">
          <span class="dev-row__name">{{ d.name }}</span>
          <div class="dev-row__track"><i :class="d.cls" :style="{ width: d.pct + '%' }"></i></div>
          <span class="dev-row__val">{{ d.pct }}</span>
        </div>
      </div>

      <!-- 本年度资产情况 -->
      <div class="panel panel-year">
        <div class="panel__hd">
          <span class="panel__tag"></span>
          <span class="panel__title">本年度资产情况</span>
        </div>
        <div class="year-wrap">
          <ul class="year-steps">
            <li
              class="year-step"
              v-for="s in yearSteps"
              :key="s.key"
              :class="{ 'is-active': yearStep === s.key }"
              @click="yearStep = s.key"
            >
              <i class="year-step__dot"></i>
              <span class="year-step__lbl">{{ s.label }}</span>
            </li>
          </ul>
          <div class="year-body">
            <template v-if="yearStep === 'using'">
              <div class="year-card year-card--lg" v-for="c in yearInfo.using.cards" :key="c.label">
                <b>{{ c.value }}<i>{{ c.unit }}</i></b>
                <span>{{ c.label }}</span>
              </div>
            </template>
            <template v-else>
              <div class="year-grid">
                <div class="year-card" v-for="s in yearInfo[yearStep].stats" :key="s.label">
                  <b :class="s.cls">{{ s.value }}<i>{{ s.unit }}</i></b>
                  <span>{{ s.label }}</span>
                </div>
              </div>
              <div class="year-row" v-for="r in yearInfo[yearStep].rows" :key="r.label">
                <span>{{ r.label }}</span><b>{{ r.value }}</b>
              </div>
            </template>
          </div>
        </div>
      </div>

      <!-- 设备状态与预警 -->
      <div class="panel">
        <div class="panel__hd">
          <span class="panel__tag"></span>
          <span class="panel__title">设备状态与预警</span>
        </div>
        <div class="warn-pills">
          <span class="warn-pill" v-for="w in deviceWarn" :key="w.label" :class="w.cls">
            {{ w.label }} <b>{{ w.count }}</b>
          </span>
        </div>
        <div class="sub">超期未保养 TOP3</div>
        <div class="hrow hrow--warn" v-for="w in overdueTop" :key="w.name">
          <span class="hn">{{ w.name }}</span>
          <div class="hb"><i :class="w.cls" :style="{ width: w.pct + '%' }"></i></div>
          <span class="hv">{{ w.count }}台</span>
        </div>
      </div>
    </aside>
    </div>
    <!-- 右边隐藏面板的按钮 -->
    <button class="side-toggle side-toggle--right" type="button" @click="rightCollapsed = !rightCollapsed" aria-label="收起右侧面板">
      <i class="side-toggle__chev ic ic-chev-right" aria-hidden="true"></i>
    </button>
    
    <!-- 顶栏 -->
    <TopBar />

    <!-- 顶部核心指标条 -->
    <div class="kpibar">
      <i class="kpibar__accent"></i>
      <button
        class="kpibar__caret"
        type="button"
        :aria-pressed="kpiCollapsed"
        aria-label="收起或展开核心指标条"
        title="收起 / 展开核心指标条"
        @click="toggleKpi"
      >
        <i class="ic ic-chev-up" aria-hidden="true"></i>
      </button>
      <div class="kpibar__items">
        <component :is="kpi.theme ? 'button' : 'div'" class="kpibar__item" v-for="(kpi, i) in kpiList" :key="i"
          :type="kpi.theme && 'button'" :aria-pressed="kpi.theme && sceneTheme === kpi.theme"
          @click="kpi.theme && (sceneTheme = sceneTheme === kpi.theme ? 'overview' : kpi.theme)">
          <i class="kpibar__ico ic" :class="kpi.icon" aria-hidden="true"></i>
          <span class="kpibar__meta">
            <span class="kpibar__lbl"><em v-if="kpi.starred" class="kpibar__star">★</em>{{ kpi.label }}</span>
            <span class="kpibar__num" :class="kpi.cls">{{ kpi.value }}<i>{{ kpi.unit }}</i></span>
          </span>
        </component>
      </div>
    </div>

 

    <!-- 左侧交互按钮组 -->
    <div class="toolbar">
      <SceneTrafficButton />
      <div class="ix-btn" title="AI 问数" @click="askPanel = !askPanel">
        <span class="ix-btn__ring">
          <i class="ic ic-search" aria-hidden="true"></i>
        </span>
        <span class="ix-btn__lbl">AI 问数</span>
      </div>
      <div class="ix-btn" title="收起/展开面板"  @click="togglePanel">
        <span class="ix-btn__ring">
          <i class="ic ic-panel" aria-hidden="true"></i>
        </span>
        <span class="ix-btn__lbl">{{ panelHidden ? '隐藏面板' : '展开面板' }}</span>
      </div>
      <div class="ix-btn" title="关闭/开启地图" @click="toggleMap">
        <span class="ix-btn__ring">
          <i class="ic ic-map" aria-hidden="true"></i>
        </span>
        <span class="ix-btn__lbl">{{ mapHidden ? '开启地图' : '关闭地图' }}</span>
      </div>
      <!-- AI 问数面板 -->
      <div class="ai-ask">
        <div class="ai-ask__panel" :class="{ show: askPanel }">
          <div class="ai-ask__row">
            <i class="ai-search__icon ic ic-search" aria-hidden="true"></i>
            <input class="ai-search__input" type="text" placeholder="输入问题..." />
            <button class="ai-search__go" type="button">问数</button>
            <button class="ai-ask__close" type="button" @click="askPanel = false">×</button>
          </div>
          <div class="ai-result"><span class="ai-result__hint">示例：今天在校多少人？</span></div>
        </div>
      </div>
    </div>
  </div>
</template>
<style lang="scss" scoped src="@/assets/styles/jsc/xld/ldgl.scss"></style>
<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import TopBar from './top.vue'
import SceneMinimap from '@/components/SceneMinimap/index.vue'
import CampusSceneNav from '@/components/CampusSceneNav/index.vue'
import SceneTrafficButton from '@/components/SceneTrafficButton/index.vue'
import { useDtpScene } from '@/composables/useDtpScene'

// 孪生场景挂载位（全局单例，首次访问加载，切页不重新加载）
const dtpSlotRef = ref(null)
const sceneTheme = ref('overview')
useDtpScene(dtpSlotRef, sceneTheme)

const router = useRouter()

// 点击「大型仪器设备」跳转资产首页
function goAssetHome() {
  router.push('/jsc/ks/zc/index')
}

// KPI 条折叠
const kpiCollapsed = ref(false)
function toggleKpi() { kpiCollapsed.value = !kpiCollapsed.value }

// 面板折叠
const leftCollapsed = ref(false)
const rightCollapsed = ref(false)
// 一键收起/展开：核心指标条 + 左右面板
const panelHidden = ref(true)
function togglePanel() {
  panelHidden.value = !panelHidden.value
  const next = !kpiCollapsed.value
  kpiCollapsed.value = next
  leftCollapsed.value = next
  rightCollapsed.value = next
}



// AI 面板
const askPanel = ref(false)
// 小地图开关
const mapHidden = ref(true)
function toggleMap() {
  mapHidden.value = !mapHidden.value
}

// KPI 列表
const kpiList = ref([
  { label: '资产总量', value: '48,650', unit: '台件', cls: '', icon: 'ic-cube ic-cube--orange', starred: true, theme: 'assets' },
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

function handleResize() {
  valueChart && valueChart.resize()
  purchaseChart && purchaseChart.resize()
}

onMounted(async () => {
  await nextTick()
  initValueChart()
  initPurchaseChart()
  window.addEventListener('resize', handleResize)

  // 容器尺寸变化（面板拉伸/收起）时同步图表尺寸
  if (typeof ResizeObserver !== 'undefined') {
    chartObserver = new ResizeObserver(() => handleResize())
    valueChartRef.value && chartObserver.observe(valueChartRef.value)
    purchaseChartRef.value && chartObserver.observe(purchaseChartRef.value)
  }
})

onUnmounted(() => {
  if (chartObserver) chartObserver.disconnect()
  window.removeEventListener('resize', handleResize)
  valueChart && valueChart.dispose()
  purchaseChart && purchaseChart.dispose()
})
</script>


