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
    <!-- 左侧面板：教职工构成 / 学生类别结构 / 人才队伍 -->
    <aside class="side left">
      <!-- 教职工构成 -->
      <div class="panel panel-staff">
        <div class="panel__hd">
          <span class="panel__tag"></span>
          <span class="panel__title">教职工构成</span>
        </div>
        <div class="staff-list">
          <div class="staff-item" v-for="s in staffList" :key="s.name" :class="{ 'staff-item--hi': s.hi }">
            <div class="staff-item__txt">
              <span class="staff-item__n">{{ s.name }}</span>
              <span class="staff-item__d" v-if="s.desc">{{ s.desc }}</span>
            </div>
            <b class="staff-item__v">{{ s.value }}<i>人</i></b>
          </div>
        </div>
      </div>

      <!-- 学生类别结构 -->
      <div class="panel panel-stu">
        <div class="panel__hd">
          <span class="panel__tag"></span>
          <span class="panel__title">学生类别结构</span>
        </div>
        <div class="sub">学生类别占比</div>
        <div class="stu-box">
          <div class="stu-chart" ref="studentChartRef"></div>
          <ul class="stu-legend">
            <li class="stu-legend__item" v-for="s in studentTypes" :key="s.label">
              <i class="stu-legend__dot" :style="{ background: s.color }"></i>
              <span class="stu-legend__lbl">{{ s.label }}</span>
              <span class="stu-legend__val">{{ s.value }}<i>人次</i></span>
            </li>
          </ul>
        </div>
        <div class="info-row" v-for="r in studentInfo" :key="r.label">
          <div class="info-row__txt">
            <span>{{ r.label }}</span>
            <em v-if="r.desc">{{ r.desc }}</em>
          </div>
          <b>{{ r.value }}</b>
        </div>
      </div>

      <!-- 人才队伍 -->
      <div class="panel">
        <div class="panel__hd">
          <span class="panel__tag"></span>
          <span class="panel__title">人才队伍</span>
        </div>
        <div class="staff-list">
          <div class="staff-item" v-for="t in talentList" :key="t.name" :class="{ 'staff-item--hi': t.hi }">
            <div class="staff-item__txt">
              <span class="staff-item__n">{{ t.name }}</span>
            </div>
            <b class="staff-item__v">{{ t.value }}<i>人</i></b>
            <i v-if="t.more" class="ic ic-chev-right staff-item__more" aria-hidden="true"></i>
          </div>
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
      <!-- 右侧面板：今日出入 / 在校趋势 / 学生关怀 -->
    <aside class="side right">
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

      <!-- 实时在校人数趋势 -->
      <div class="panel panel-trend">
        <div class="panel__hd">
          <span class="panel__tag"></span>
          <span class="panel__title">实时在校人数趋势</span>
          <span class="panel__link">热力图</span>
        </div>
        <div class="trend-chart" ref="trendChartRef"></div>
        <div class="info-row" v-for="r in trendInfo" :key="r.label">
          <div class="info-row__txt"><span>{{ r.label }}</span></div>
          <b>{{ r.value }}<em v-if="r.sub" class="peak"> · {{ r.sub }}</em></b>
        </div>
      </div>

      <!-- 学生关怀与心理预警 -->
      <div class="panel panel-care">
        <div class="panel__hd">
          <span class="panel__tag"></span>
          <span class="panel__title">学生关怀与心理预警</span>
          <span class="panel__link">明细</span>
        </div>
        <div class="care-stats">
          <div class="care-stat" v-for="c in careStats" :key="c.label" :class="{ 'care-stat--gold': c.gold }">
            <span class="care-stat__lbl">{{ c.label }}</span>
            <b class="care-stat__val">{{ c.value }}<i>{{ c.unit }}</i></b>
          </div>
        </div>
        <div class="care-chart" ref="careChartRef">
          <div class="care-chart__center">
            <span>{{ careCenter.label }}</span>
            <b>{{ careCenter.value }}</b>
          </div>
        </div>
        <div class="info-row" v-for="r in careInfo" :key="r.label">
          <div class="info-row__txt"><span>{{ r.label }}</span></div>
          <b>{{ r.value }}</b>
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
        <div class="kpibar__item" v-for="(kpi, i) in kpiList" :key="i">
          <i class="kpibar__ico ic" :class="kpi.icon" aria-hidden="true"></i>
          <span class="kpibar__meta">
            <span class="kpibar__lbl"><em v-if="kpi.starred" class="kpibar__star">★</em>{{ kpi.label }}</span>
            <span class="kpibar__num" :class="kpi.cls">{{ kpi.value }}<i>{{ kpi.unit }}</i></span>
          </span>
        </div>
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

// 孪生场景挂载位（全局单例，首次访问加载，切页不重新加载）
const dtpSlotRef = ref(null)
useDtpScene(dtpSlotRef)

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
  { label: '在校总人数', value: '32,267', unit: '人', cls: '', icon: 'ic-cube ic-cube--orange', starred: true },
  { label: '教职工', value: '1,934', unit: '人', cls: '', icon: 'ic-cube ic-cube--blue' },
  { label: '学生', value: '30,120', unit: '人', cls: '', icon: 'ic-cube ic-cube--purple' },
  { label: '师生比', value: '1:19', unit: '', cls: '', icon: 'ic-cube ic-cube--green' },
  { label: '今日通行', value: '45,230', unit: '次', cls: '', icon: 'ic-cube ic-cube--teal', starred: true }
])

// 教职工构成
const staffList = ref([
  { name: '领军人才', desc: '国家级 / 省级人才工程入选者', value: '42' },
  { name: '博导 / 教授', desc: '正高级职称', value: '386' },
  { name: '青年骨干', desc: '40 岁以下副高或博士', value: '286' },
  { name: '专任教师', value: '1,152' },
  { name: '博士学位教师', value: '742' },
  { name: '海外经历教师', desc: '具有 1 年以上海外访学 / 工作经历', value: '356' },
  { name: '当年引进青年骨干', value: '68', hi: true }
])

// 学生类别结构
const studentTypes = ref([
  { label: '本科', value: '21,480', color: '#3fe0ff' },
  { label: '研究生', value: '6,860', color: '#5ee08f' },
  { label: '留学生', value: '386', color: '#8f7cf5' },
  { label: '继续生', value: '1,394', color: '#f0b34a' }
])
const studentTotal = ref('30,120')
const studentInfo = ref([
  { label: '留学生占比', desc: '留学生数 / 在校生总数', value: '1.2%' },
  { label: '升学深造率', value: '41.8%' },
  { label: '考公 / 考编 / 基层项目', value: '1,286 人' }
])

// 人才队伍
const talentList = ref([
  { name: '青年骨干人才引进', value: '62' },
  { name: '国家级 / 省级人才工程入选', value: '18' },
  { name: 'A 档人才引进', value: '9' },
  { name: '海外骨干人才引进', value: '24' },
  { name: '教师国内外访学与挂职锻炼', value: '136' },
  { name: '培育与引进梯队总人数', value: '236', hi: true, more: true }
])

// 实时在校人数趋势
const trendHours = ref(['06时', '08时', '10时', '12时', '14时', '16时', '18时', '20时', '22时'])
const trendValues = ref([18000, 24500, 29800, 32400, 34200, 35410, 33800, 27500, 16500])
const trendInfo = ref([
  { label: '当前在校', value: '32,267 人', sub: '峰值 35,410 人' },
  { label: '高 / 中密度区域', value: '8 处 / 15 处' }
])

// 学生关怀与心理预警
const careStats = ref([
  { label: '资助覆盖人数', value: '8,642', unit: '人', gold: false },
  { label: '资助金额', value: '1,286.4', unit: '万元', gold: true }
])
const careCenter = ref({ label: '监控', value: '7,574' })
const careGroups = ref([
  { name: '经济困难生', value: 4292, pct: '56.7', color: '#3fe0ff' },
  { name: '心理重点关注', value: 1044, pct: '13.8', color: '#8f7cf5' },
  { name: '少数民族学生', value: 2860, pct: '37.8', color: '#ff6fa5' },
  { name: '特困研究生', value: 634, pct: '8.4', color: '#f0b34a' },
  { name: '留学生', value: 386, pct: '5.1', color: '#5ee08f' }
])
const careInfo = ref([
  { label: '勤工助学岗位覆盖率', value: '68.4%' },
  { label: '心理危机干预测算率', value: '94.2%' }
])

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
const studentChartRef = ref(null)
const trendChartRef = ref(null)
const careChartRef = ref(null)
let studentChart = null
let trendChart = null
let careChart = null
let chartObserver = null

function initStudentChart() {
  if (!studentChartRef.value) return
  studentChart = echarts.init(studentChartRef.value)
  studentChart.setOption({
    tooltip: { trigger: 'item', formatter: '{b}：{c} 人次（{d}%）' },
    title: {
      text: studentTotal.value,
      left: 'center',
      top: 'middle',
      textStyle: {
        color: '#eaf6ff',
        fontSize: 15,
        fontWeight: 700,
        textShadowColor: 'rgba(63, 200, 255, 0.7)',
        textShadowBlur: 8
      }
    },
    series: [{
      type: 'pie',
      radius: ['56%', '84%'],
      center: ['50%', '50%'],
      label: { show: false },
      labelLine: { show: false },
    //   itemStyle: { borderColor: 'rgba(6, 22, 44, 0.9)', borderWidth: 2 },
      data: studentTypes.value.map((s) => ({
        name: s.label,
        value: Number(s.value.replace(/,/g, '')),
        itemStyle: { color: s.color, shadowColor: s.color, shadowBlur: 0 }
      }))
    }]
  })
}

function initTrendChart() {
  if (!trendChartRef.value) return
  const areaGrad = new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: 'rgba(63, 224, 255, 0.55)' },
    { offset: 1, color: 'rgba(63, 224, 255, 0.02)' }
  ])

  trendChart = echarts.init(trendChartRef.value)
  trendChart.setOption({
    grid: { top: 26, left: 4, right: 10, bottom: 2, containLabel: true },
    tooltip: { trigger: 'axis' },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: trendHours.value,
      axisLine: { lineStyle: { color: 'rgba(120,170,235,0.35)' } },
      axisTick: { show: false },
      axisLabel: { color: '#cfe0f5', fontSize: 10, margin: 6 }
    },
    yAxis: {
      type: 'value',
      minInterval: 5000,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: 'rgba(180, 205, 235, 0.75)',
        fontSize: 9,
        formatter: (v) => (v >= 1000 ? `${v / 1000}k` : v)
      },
      splitLine: { lineStyle: { color: 'rgba(120,170,235,0.16)', type: 'dashed' } }
    },
    series: [{
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 5,
      data: trendValues.value,
      itemStyle: { color: '#8ff0ff', borderColor: 'rgba(63, 224, 255, 0.9)', borderWidth: 1 },
      lineStyle: { width: 2, color: '#3fe0ff', shadowColor: 'rgba(63, 224, 255, 0.6)', shadowBlur: 10 },
      areaStyle: { color: areaGrad },
      label: {
        show: true,
        position: 'top',
        distance: 4,
        color: '#dff2ff',
        fontSize: 9,
        formatter: (p) => p.value.toLocaleString()
      }
    }]
  })
}

function initCareChart() {
  if (!careChartRef.value) return
  careChart = echarts.init(careChartRef.value)
  careChart.setOption({
    tooltip: { trigger: 'item', formatter: '{b}：{c} 人' },
    series: [{
      type: 'pie',
      radius: ['12%', '68%'],
      center: ['50%', '50%'],
      avoidLabelOverlap: true,
      label: {
        color: '#cfe0f5',
        fontSize: 10,
        lineHeight: 13,
        formatter: (p) => `${p.name}\n${p.value.toLocaleString()}人 · ${p.data.pct}%`
      },
      labelLine: { length: 6, length2: 8, lineStyle: { color: 'rgba(140, 180, 220, 0.5)' } },
      itemStyle: { borderColor: 'rgba(6, 22, 44, 0.9)', borderWidth: 2 },
      data: careGroups.value.map((g) => ({
        name: g.name,
        value: g.value,
        pct: g.pct,
        // itemStyle: { color: g.color, shadowColor: g.color, shadowBlur: 8 }
      }))
    }]
  })
}

function handleResize() {
  studentChart && studentChart.resize()
  trendChart && trendChart.resize()
  careChart && careChart.resize()
}

onMounted(async () => {
  await nextTick()
  initStudentChart()
  initTrendChart()
  initCareChart()
  window.addEventListener('resize', handleResize)

  // 容器尺寸变化（面板拉伸/收起）时同步图表尺寸
  if (typeof ResizeObserver !== 'undefined') {
    chartObserver = new ResizeObserver(() => handleResize())
    studentChartRef.value && chartObserver.observe(studentChartRef.value)
    trendChartRef.value && chartObserver.observe(trendChartRef.value)
    careChartRef.value && chartObserver.observe(careChartRef.value)
  }
})

onUnmounted(() => {
  if (chartObserver) chartObserver.disconnect()
  window.removeEventListener('resize', handleResize)
  studentChart && studentChart.dispose()
  trendChart && trendChart.dispose()
  careChart && careChart.dispose()
})
</script>


