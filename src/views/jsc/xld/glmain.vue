<template>
  <div
    class="gl-overview"
    :class="{
      'kpi-collapsed': kpiCollapsed,
      'left-collapsed': leftCollapsed,
      'right-collapsed': rightCollapsed
    }"
  >
    <!-- 孪生场景挂载位（实际场景容器是全局单例，仅在首次访问时创建） -->
    <div ref="dtpSlotRef" class="dtp-slot"></div>
    <SceneMinimap v-if="!mapHidden" :right-collapsed="rightCollapsed" />
    <CampusSceneNav />

    <!-- 孪生场景初始化进度 -->
    <div v-if="sceneLoading" class="dtp-loading">
      <i class="dtp-loading__hex" aria-hidden="true"><i class="dtp-loading__core"></i></i>
      <div class="dtp-loading__bar">
        <i class="dtp-loading__fill" :style="{ width: scenePercent + '%' }"></i>
      </div>
      <div class="dtp-loading__txt">
        <template v-if="sceneError">三维场景加载失败（{{ sceneError }}）</template>
        <template v-else>三维场景加载中（已等待 {{ sceneWait }}S）</template>
      </div>
      <div class="dtp-loading__pct">{{ scenePercent }}<i>%</i></div>
    </div>

    <!-- 左边面板（黑色渐隐层和面板内容层） -->
    <div class="sidescrim sidescrim--l" aria-hidden="false">
    <!-- 左侧面板：人员 / 教学科研 / 资产 -->
    <aside class="side left">
      <!-- 人员板块 -->
      <div class="panel panel-people">
        <div class="panel__hd">
          <span class="panel__tag"></span>
          <span class="panel__title">人员总览</span>
        </div>
        <div class="row" v-for="p in people" :key="p.name">
          <div class="row__main">
            <span class="row__name">{{ p.name }}</span>
            <div class="bar"><i :class="p.barClass" :style="{ width: p.pct + '%' }"></i></div>
          </div>
          <div class="row__count">在校 <span class="num">{{ p.inSchool }}</span> / 总数 <span class="num">{{ p.total }}</span></div>
        </div>

        <div class="sub">
          <span>各部门教职工分布</span>
          <span class="sub__unit">单位：人</span>
        </div>
        <div class="dept-chart" ref="deptChartRef"></div>
      </div>

      <!-- 教学科研 -->
      <div class="panel">
        <div class="panel__hd">
          <span class="panel__tag"></span>
          <span class="panel__title">教学科研</span>
        </div>
        <div class="tec-stats">
          <div class="tec-stat" v-for="t in tecStats" :key="t.label">
            <span class="tec-stat__lbl">{{ t.label }}</span>
            <b class="tec-stat__val">{{ t.value }}<i>{{ t.unit }}</i></b>
          </div>
        </div>
        <div class="sub">学院教学科研活跃度 TOP3</div>
        <div class="hrow" v-for="c in topColleges" :key="c.name">
          <span class="hn">{{ c.name }}</span>
          <div class="hb"><i :style="{ width: c.pct + '%' }"></i></div>
          <span class="hv">{{ c.pct }}</span>
        </div>
      </div>

      <!-- 校园资产 -->
      <div class="panel">
        <div class="panel__hd">
          <span class="panel__tag"></span>
          <span class="panel__title">校园资产</span>
        </div>
        <div class="row" v-for="a in assets" :key="a.name">
          <div class="row__top">
            <span class="row__name">{{ a.name }}</span>
            <span class="row__count"><b>{{ a.count }}</b> {{ a.unit }} · {{ a.rateLabel }} <span class="num">{{ a.rate }}</span></span>
          </div>
          <div class="bar"><i :class="a.barClass" :style="{ width: a.pct + '%' }"></i></div>
        </div>
      </div>
    </aside>
    </div>
    <!-- 左边隐藏面板的按钮 -->
    <button class="side-toggle side-toggle--left" type="button" @click="leftCollapsed = !leftCollapsed" aria-label="收起左侧面板">
      <i class="side-toggle__chev ic ic-chev-left" aria-hidden="true"></i>
    </button>

    <!-- 右边面板（黑色渐隐层和面板内容层） -->
    <div class="sidescrim sidescrim--r" aria-hidden="false">
      <!-- 右侧面板：安全 / 应急 / 能耗 -->
    <aside class="side right">
      <!-- 安全态势 -->
      <div class="panel">
        <div class="panel__hd">
          <span class="panel__tag"></span>
          <span class="panel__title">安全态势</span>
          <span class="panel__link">热点图</span>
        </div>
        <div class="sub">区域与等级</div>
        <div class="sec-tiles">
          <div class="sec-tile" v-for="a in secAreas" :key="a.label">
            <span>{{ a.label }}</span><b>{{ a.count }}</b>
          </div>
        </div>
        <div class="sec-tiles">
          <div class="sec-tile" :class="lv.cls" v-for="lv in secLevels" :key="lv.label">
            <span>{{ lv.label }}</span><b>{{ lv.count }}</b>
          </div>
        </div>
        <div class="sub">事件</div>
        <div class="ev-row"><span>{{ secEvent.label }}</span><b>{{ secEvent.value }}</b></div>
      </div>

      <!-- 应急指挥 -->
      <div class="panel">
        <div class="panel__hd">
          <span class="panel__tag"></span>
          <span class="panel__title">应急指挥</span>
          <span class="panel__link">预案</span>
        </div>
        <div class="emg-stats">
          <div class="emg-stat" v-for="e in emgStats" :key="e.label">
            <b>{{ e.value }}<i>{{ e.unit }}</i></b><span>{{ e.label }}</span>
          </div>
        </div>
        <div class="sub">应急物资</div>
        <div class="chips">
          <div class="chip" v-for="m in emgMaterials" :key="m.name"><b>{{ m.count }}</b>{{ m.name }}</div>
        </div>
      </div>

      <!-- 能耗与环境 -->
      <div class="panel">
        <div class="panel__hd">
          <span class="panel__tag"></span>
          <span class="panel__title">能耗与环境</span>
        </div>
        <div class="sub">分时段能耗对比（水 / 电 / 气）</div>
        <div class="energy-chart" ref="energyChartRef"></div>
        <div class="ev-row">
          <span>{{ energyCompare.label }}</span>
          <b :class="energyCompare.cls">{{ energyCompare.value }}</b>
        </div>
      </div>

      <!-- 今日出入统计 -->
      <div class="panel">
        <div class="panel__hd">
          <span class="panel__tag"></span>
          <span class="panel__title">今日出入统计</span>
        </div>
        <div class="io-grid">
          <div class="io-card" v-for="io in ioStats" :key="io.label">
            <b class="io-card__val">{{ io.value }}<i>{{ io.unit }}</i></b>
            <span class="io-card__lbl" :class="{ starred: io.starred }">{{ io.label }}</span>
          </div>
        </div>
        <div class="ev-row" v-for="x in ioExtra" :key="x.label"><span>{{ x.label }}</span><b class="plain">{{ x.value }}</b></div>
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
import * as echarts from 'echarts'
import TopBar from './top.vue'
import SceneMinimap from '@/components/SceneMinimap/index.vue'
import CampusSceneNav from '@/components/CampusSceneNav/index.vue'
import SceneTrafficButton from '@/components/SceneTrafficButton/index.vue'
import { useDtpScene } from '@/composables/useDtpScene'

// 场景单例状态（模块级，切页保持）
const dtpSlotRef = ref(null)
const sceneTheme = ref('overview')
const dtpScene = useDtpScene(dtpSlotRef, sceneTheme)
const sceneLoading = dtpScene.loading
const scenePercent = dtpScene.percent
const sceneWait = dtpScene.wait
const sceneError = dtpScene.error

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
  { label: '今日在校人数', value: '32,267', unit: '人', cls: '', icon: 'ic-users', starred: true, theme: 'attendance' },
  { label: '空间资产', value: '45217', unit: '处', cls: 'good', icon: 'ic-building', starred: true, theme: 'space' },
  { label: '今日能耗', value: '12,480', unit: '度', cls: '', icon: 'ic-bolt', starred: true },
  { label: '今日异常事件', value: '5', unit: '起', cls: 'warn', icon: 'ic-warning', starred: true }
])

// 人员
const people = ref([
  { name: '教职工', inSchool: '1,934', total: '2,860', pct: 68, barClass: 'pb1' },
  { name: '学生', inSchool: '30,120', total: '32,500', pct: 93, barClass: 'pb2' },
  { name: '校外人员', inSchool: '213', total: '486', pct: 44, barClass: 'pb3' }
])

// TOP3 学院
const topColleges = ref([
  { name: '水利学院', pct: 92 },
  { name: '土木学院', pct: 85 },
  { name: '机械学院', pct: 78 }
])

// 教学科研
const tecStats = ref([
  { label: '在研科研项目', value: '1,042', unit: '项' },
  { label: '今日实验室运行课程', value: '36', unit: '堂' }
])

// 校园资产
const assets = ref([
  { name: '房屋建筑', count: '128', unit: '栋', rateLabel: '使用率', rate: '86%', pct: 86, barClass: 'ab1' },
  { name: '大型设备', count: '356', unit: '台', rateLabel: '产出率', rate: '92%', pct: 92, barClass: 'ab2' },
  { name: '软件系统', count: '47', unit: '套', rateLabel: '使用率', rate: '78%', pct: 78, barClass: 'ab3' },
  { name: '数据资产', count: '328', unit: '项', rateLabel: '产出率', rate: '65%', pct: 65, barClass: 'ab4' },
  { name: '空间资产', count: '86', unit: '处', rateLabel: '使用率', rate: '73%', pct: 73, barClass: 'ab5' }
])

// 安全态势
const secAreas = ref([
  { label: '风险区域', count: 12 },
  { label: '重点区域', count: 8 }
])
const secLevels = ref([
  { label: '高风险', count: 2, cls: 'high' },
  { label: '中风险', count: 5, cls: 'mid' },
  { label: '低风险', count: 18, cls: 'low' }
])
const secEvent = ref({ label: '事件总数', value: '56件' })

// 应急指挥
const emgStats = ref([
  { value: '24', unit: '次', label: '年度演练次数' },
  { value: '3,860', unit: '人次', label: '累计参与人次' }
])
const emgMaterials = ref([
  { name: '消防设施', count: 42 },
  { name: '应急物资', count: 15 },
  { name: '医疗点', count: 8 },
  { name: '避难点', count: 6 }
])

// 能耗与环境
const energyCompare = ref({ label: '能耗环比（较昨日）', value: '▼ 8.2%', cls: 'down' })

// 今日出入统计
const ioStats = ref([
  { label: '人脸通行', value: '45,230', unit: '人次', starred: true },
  { label: '车辆通行', value: '6,820', unit: '辆', starred: true },
  { label: '访客登记', value: '386', unit: '人', starred: false },
  { label: '宿舍归寝率', value: '92', unit: '%', starred: false }
])
const ioExtra = ref([
  { label: '迟归未归', value: '12 人' },
  { label: '图书馆实时人数', value: '3,268 人' }
])

// ECharts
const deptChartRef = ref(null)
const energyChartRef = ref(null)
let deptChart = null
let energyChart = null
let chartObserver = null

function initDeptChart() {
  if (!deptChartRef.value) return
  const grad = (from, to) => new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: from }, { offset: 1, color: to }])
  deptChart = echarts.init(deptChartRef.value)
  deptChart.setOption({
    grid: { top: 36, left: 8, right: 8, bottom: 8, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis: {
      type: 'category',
      data: ['教务处', '研究生院', '学生处', '后勤保障服务部'],
      axisLine: { lineStyle: { color: 'rgba(120,170,235,0.35)' } },
      axisTick: { show: false },
      axisLabel: {
        interval: 0,
        color: '#dce9fb',
        fontSize: 12,
        lineHeight: 16,
        formatter: (v) => (v.length > 4 ? `${v.slice(0, 4)}\n${v.slice(4)}` : v)
      }
    },
    yAxis: {
      type: 'value',
      splitNumber: 4,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { show: false },
      splitLine: { lineStyle: { color: 'rgba(120,170,235,0.25)', type: 'dashed' } }
    },
    series: [{
      type: 'bar',
      barWidth: 26,
      itemStyle: { borderRadius: [5, 5, 0, 0] },
      data: [
        { value: 208, itemStyle: { color: grad('#8ec5ff', '#4a8cf0'), shadowColor: 'rgba(90,150,255,0.45)', shadowBlur: 12 } },
        { value: 156, itemStyle: { color: grad('#ffc27f', '#f0932f'), shadowColor: 'rgba(255,160,80,0.40)', shadowBlur: 12 } },
        { value: 112, itemStyle: { color: grad('#8fe3b0', '#4caf7a'), shadowColor: 'rgba(90,220,150,0.35)', shadowBlur: 12 } },
        { value: 386, itemStyle: { color: grad('#c9b8ff', '#9b86f5'), shadowColor: 'rgba(150,120,255,0.45)', shadowBlur: 12 } }
      ],
      label: { show: true, position: 'top', distance: 8, color: '#ffffff', fontSize: 14, fontWeight: 700 }
    }]
  })
}

function initEnergyChart() {
  if (!energyChartRef.value) return
  const grad = (from, to) => new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: from }, { offset: 1, color: to }])
  const cyan = () => grad('#8fe0f7', '#3fa6e8')
  const indigo = () => grad('#8f9cf5', '#3f5fd0')
  const green = () => grad('#8fe6b8', '#38c58f')

  energyChart = echarts.init(energyChartRef.value)
  energyChart.setOption({
    grid: { top: 12, left: 6, right: 6, bottom: 4, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis: {
      type: 'category',
      data: ['8时', '10时', '12时', '14时', '16时', '18时', '20时', '22时'],
      axisLine: { lineStyle: { color: 'rgba(120,170,235,0.35)' } },
      axisTick: { show: false },
      axisLabel: { color: '#cfe0f5', fontSize: 11 }
    },
    yAxis: { type: 'value', show: false },
    series: [{
      type: 'bar',
      barWidth: '58%',
      itemStyle: { borderRadius: [4, 4, 0, 0] },
      data: [
        { value: 32, itemStyle: { color: cyan() } },
        { value: 58, itemStyle: { color: indigo() } },
        { value: 88, itemStyle: { color: green() } },
        { value: 66, itemStyle: { color: cyan() } },
        { value: 40, itemStyle: { color: indigo() } },
        { value: 95, itemStyle: { color: green() } },
        { value: 74, itemStyle: { color: cyan() } },
        { value: 36, itemStyle: { color: indigo() } }
      ]
    }]
  })
}

function handleResize() {
  deptChart && deptChart.resize()
  energyChart && energyChart.resize()
}

onMounted(async () => {
  await nextTick()
  initDeptChart()
  initEnergyChart()
  window.addEventListener('resize', handleResize)

  // 容器尺寸变化（面板拉伸/收起）时同步图表尺寸
  if (typeof ResizeObserver !== 'undefined') {
    chartObserver = new ResizeObserver(() => handleResize())
    deptChartRef.value && chartObserver.observe(deptChartRef.value)
    energyChartRef.value && chartObserver.observe(energyChartRef.value)
  }
})

onUnmounted(() => {
  if (chartObserver) chartObserver.disconnect()
  window.removeEventListener('resize', handleResize)
  deptChart && deptChart.dispose()
  energyChart && energyChart.dispose()
})
</script>


