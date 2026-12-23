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

    <!-- 左上角统计 -->
    <div class="house-stats">
      <component :is="s.construction ? 'button' : 'div'" class="stat-card" v-for="s in houseStats" :key="s.label" :class="s.cls"
        :type="s.construction && 'button'" :aria-pressed="s.construction && construction"
        @click="s.construction && (construction = !construction)">
        <i class="ic stat-card__ico" :class="s.icon" aria-hidden="true"></i>
        <div class="stat-card__txt">
          <span class="stat-card__lbl">{{ s.label }}</span>
          <span class="stat-card__sub">建筑面积 <b>{{ s.area }}</b> 万㎡</span>
        </div>
        <div class="stat-card__num">{{ s.value }}<i>{{ s.unit }}</i></div>
      </component>
    </div>


     <!-- 右边面板（黑色渐隐层和面板内容层） -->
    <div class="sidescrim sidescrim--r" aria-hidden="false">
      <aside class="side right">
        <!-- 标签栏 -->
        <div class="house-tabs">
          <button
            v-for="t in houseTabs"
            :key="t.key"
            class="house-tab"
            :class="{ 'is-active': houseTab === t.key }"
            type="button"
            @click="construction = false; houseTab = t.key"
          >
            <i class="ic house-tab__ico" :class="t.icon" aria-hidden="true"></i>
            <span>{{ t.label }}</span>
          </button>
        </div>

        <div class="panel panel-house">
          <!-- 01 学院分布 -->
          <template v-if="houseTab === 'college'">
            <div class="house-hd">
              <span class="house-hd__no">01</span>
              <div class="house-hd__txt">
                <h3 class="house-hd__title">各学院房屋面积分布</h3>
                <p class="house-hd__sub">19 个学院 · 按面积降序</p>
              </div>
              <span class="house-hd__unit">单位 ㎡</span>
            </div>
            <div class="house-th">
              <span>学院 / 分项</span>
              <span class="house-th__col">面积 ㎡</span>
              <span class="house-th__col">占比</span>
            </div>
            <div class="house-item" v-for="(r, i) in houseColleges" :key="r.name">
              <div class="house-item__main">
                <span class="house-item__name" :class="{ 'is-top': i < 5 }">{{ r.name }}</span>
                <span class="house-item__meta">{{ r.rooms }} 间 · {{ r.item }} {{ r.itemArea }} ㎡</span>
              </div>
              <div class="house-item__area">
                <span class="house-item__val">{{ r.area }}</span>
                <span class="house-item__rooms">房间 {{ r.rooms }}</span>
              </div>
              <div class="house-item__rate">
                <div class="house-item__bar"><i :style="{ width: (r.pct / houseMaxPct) * 100 + '%' }"></i></div>
                <span class="house-item__pct">{{ r.pct }}%</span>
              </div>
            </div>
          </template>

          <!-- 02 功能分类 -->
          <template v-else-if="houseTab === 'func'">
            <div class="house-hd">
              <span class="house-hd__no">02</span>
              <div class="house-hd__txt">
                <h3 class="house-hd__title">房屋功能分类</h3>
                <p class="house-hd__sub">8 类 · 按建筑面积</p>
              </div>
              <span class="house-hd__unit">单位 万㎡</span>
            </div>
            <div class="house-chart" ref="funcChartRef">
              <div class="house-chart__center">
                <span>总建筑面积</span>
                <b>138.6</b>
                <i>万㎡</i>
              </div>
            </div>
            <ul class="house-func-legend">
              <li class="house-func-item" v-for="f in houseFunc" :key="f.name">
                <i class="house-func-item__dot" :style="{ background: f.color }"></i>
                <span class="house-func-item__name">{{ f.name }}</span>
                <b class="house-func-item__val">{{ f.value }}</b>
                <span class="house-func-item__pct">{{ f.pct }}%</span>
              </li>
            </ul>
          </template>

          <!-- 03 周转房 -->
          <template v-else-if="houseTab === 'turnover'">
            <div class="house-hd">
              <span class="house-hd__no">03</span>
              <div class="house-hd__txt">
                <h3 class="house-hd__title">周转房使用情况</h3>
                <p class="house-hd__sub">3 类 · 使用 / 空置 / 维修</p>
              </div>
              <span class="house-hd__unit">共 2,860 套</span>
            </div>
            <div class="house-turn" v-for="r in houseTurnover" :key="r.name">
              <div class="house-turn__head">
                <span class="house-turn__name">{{ r.name }}</span>
                <b class="house-turn__total">{{ r.total }}<i>套</i></b>
                <span class="house-turn__rate">使用率 {{ r.rate }}%</span>
              </div>
              <div class="house-turn__bar">
                <i class="house-turn__use" :style="{ width: (r.use / r.total) * 100 + '%' }"></i>
                <i class="house-turn__empty" :style="{ width: (r.empty / r.total) * 100 + '%' }"></i>
                <i class="house-turn__repair" :style="{ width: (r.repair / r.total) * 100 + '%' }"></i>
              </div>
              <div class="house-turn__sub">
                <span>使用 {{ r.use }}</span>
                <span>空置 {{ r.empty }}</span>
                <span>维修 {{ r.repair }}</span>
              </div>
            </div>
            <div class="house-turn__legend">
              <span><i class="house-turn__use"></i>使用中 2,434</span>
              <span><i class="house-turn__empty"></i>空置 296</span>
              <span><i class="house-turn__repair"></i>维修 130</span>
            </div>
          </template>

          <!-- 04 十二大类 -->
          <template v-else>
            <div class="house-hd">
              <span class="house-hd__no">04</span>
              <div class="house-hd__txt">
                <h3 class="house-hd__title">建标2018 十二大类</h3>
                <p class="house-hd__sub">12 类 · 合计 138.6 万㎡</p>
              </div>
              <span class="house-hd__unit">单位 万㎡</span>
            </div>
            <div class="house-chart house-chart--bar" ref="catChartRef"></div>
          </template>
        </div>
      </aside>
    </div>
    <!-- 右边隐藏面板的按钮 -->
    <button class="side-toggle side-toggle--right" type="button" @click="rightCollapsed = !rightCollapsed" aria-label="收起右侧面板">
      <i class="side-toggle__chev ic ic-chev-right" aria-hidden="true"></i>
    </button>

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

// 左右面板折叠
const rightCollapsed = ref(false)

// 左上角统计
const houseStats = ref([
  { label: '房屋楼栋', area: '138.6', value: '186', unit: '栋', icon: 'ic-building', cls: 'is-cyan' },
  { label: '房间数量', area: '138.6', value: '46,872', unit: '间', icon: 'ic-grid', cls: 'is-green' },
  { label: '在建楼栋', area: '28.4', value: '12', unit: '栋', icon: 'ic-building', cls: 'is-purple', construction: true }
])

// 标签
const houseTabs = ref([
  { key: 'college', label: '学院分布', icon: 'ic-grid' },
  { key: 'func', label: '功能分类', icon: 'ic-pie' },
  { key: 'turnover', label: '周转房', icon: 'ic-layers' },
  { key: 'category', label: '十二大类', icon: 'ic-chart' }
])
const houseTab = ref('college')
const construction = ref(false)
const sceneTheme = computed(() => construction.value ? 'construction' : houseTab.value === 'category' ? 'overview' : houseTab.value)
useDtpScene(dtpSlotRef, sceneTheme)

// 01 各学院房屋面积分布
const houseColleges = ref([
  { name: '材料与化工学院', rooms: 630, item: '实验', itemArea: '6,368.98', area: '61,781', pct: 11.78 },
  { name: '生物与制药学院', rooms: 630, item: '实验', itemArea: '6,057.42', area: '61,781', pct: 11.78 },
  { name: '土木与建筑学院', rooms: 222, item: '实验', itemArea: '7,502.67', area: '57,548', pct: 10.98 },
  { name: '基础医学院', rooms: 390, item: '实验', itemArea: '7,309.25', area: '34,349', pct: 6.55 },
  { name: '健康医学院', rooms: 390, item: '实验', itemArea: '4,143.52', area: '34,349', pct: 6.55 },
  { name: '经济与管理学院', rooms: 292, item: '实验', itemArea: '2,740.50', area: '27,893', pct: 5.32 },
  { name: '民族学院', rooms: 292, item: '实验', itemArea: '434.05', area: '27,893', pct: 5.32 },
  { name: '水利与环境学院', rooms: 301, item: '实验', itemArea: '11,867.53', area: '26,115', pct: 4.98 },
  { name: '机械与动力学院', rooms: 264, item: '实验', itemArea: '8,405.18', area: '22,991', pct: 4.39 },
  { name: '法学与公共管理学院', rooms: 283, item: '实验', itemArea: '1,056.36', area: '21,562', pct: 4.11 },
  { name: '马克思主义学院', rooms: 283, item: '实验', itemArea: '174.05', area: '21,562', pct: 4.11 },
  { name: '外国语学院', rooms: 283, item: '实验', itemArea: '713.60', area: '21,562', pct: 4.11 },
  { name: '文学与传媒学院', rooms: 283, item: '实验', itemArea: '1,773.97', area: '21,562', pct: 4.11 },
  { name: '田家炳教育学院', rooms: 283, item: '实验', itemArea: '68.82', area: '21,562', pct: 4.11 },
  { name: '数理学院', rooms: 297, item: '实验', itemArea: '3,418.76', area: '20,923', pct: 3.99 },
  { name: '艺术学院', rooms: 315, item: '实验', itemArea: '7,680.04', area: '20,178', pct: 3.85 },
  { name: '计算机与信息学院', rooms: 132, item: '实验', itemArea: '6,840.19', area: '8,193', pct: 1.56 },
  { name: '电气与新能源学院', rooms: 55, item: '实验', itemArea: '15,162.15', area: '6,510', pct: 1.24 },
  { name: '体育学院（体育部）', rooms: 28, item: '实验', itemArea: '649.14', area: '5,970', pct: 1.14 }
])
const houseMaxPct = computed(() => Math.max(...houseColleges.value.map((r) => r.pct)))

// 02 房屋功能分类
const houseFunc = ref([
  { name: '实验实习用房', value: '45.1', pct: '32.6', color: '#3fe0ff' },
  { name: '师生生活用房', value: '37.2', pct: '26.9', color: '#6fe0a9' },
  { name: '教室', value: '20.2', pct: '14.6', color: '#a99bff' },
  { name: '继续教育用房', value: '13.5', pct: '9.7', color: '#f4c95d' },
  { name: '专职科研用房', value: '9.4', pct: '6.8', color: '#ff9bb3' },
  { name: '图书馆', value: '6.4', pct: '4.6', color: '#5b93ff' },
  { name: '室内体育用房', value: '4.2', pct: '3.0', color: '#ff9f6b' },
  { name: '食堂', value: '2.6', pct: '1.8', color: '#a8e063' }
])

// 03 周转房使用情况
const houseTurnover = ref([
  { name: '人才房', total: 862, rate: 86.1, use: 742, empty: 86, repair: 34 },
  { name: '一般周转房', total: 1246, rate: 82.5, use: 1028, empty: 148, repair: 70 },
  { name: '青年教师公寓', total: 752, rate: 88.3, use: 664, empty: 62, repair: 26 }
])

// 04 建标2018 十二大类
const houseCats = ref([
  { name: '实验', value: 42.4 },
  { name: '宿舍', value: 26.4 },
  { name: '教室', value: 16.8 },
  { name: '行政', value: 12.6 },
  { name: '教工', value: 10.4 },
  { name: '食堂', value: 7.2 },
  { name: '图书', value: 6.4 },
  { name: '科研', value: 5.6 },
  { name: '体育', value: 4.8 },
  { name: '后勤', value: 2.6 },
  { name: '会堂', value: 2.2 },
  { name: '其他', value: 1.2 }
])

// ECharts
const funcChartRef = ref(null)
const catChartRef = ref(null)
let funcChart = null
let catChart = null

function initFuncChart() {
  if (!funcChartRef.value) return
  funcChart = echarts.init(funcChartRef.value)
  funcChart.setOption({
    tooltip: { trigger: 'item', formatter: '{b}：{c} 万㎡（{d}%）' },
    series: [{
      type: 'pie',
      radius: ['54%', '92%'],
      center: ['50%', '50%'],
      label: { show: false },
      labelLine: { show: false },
      itemStyle: { borderWidth: 2, borderColor: 'rgba(6, 20, 40, 0.65)' },
      data: houseFunc.value.map((f) => ({
        name: f.name,
        value: Number(f.value),
        itemStyle: { color: f.color }
      }))
    }]
  })
}

function initCatChart() {
  if (!catChartRef.value) return
  const grad = new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: '#5fe6ff' },
    { offset: 1, color: '#2f80ff' }
  ])
  catChart = echarts.init(catChartRef.value)
  catChart.setOption({
    grid: { top: 26, left: 4, right: 4, bottom: 4, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: '{b}：{c} 万㎡' },
    xAxis: {
      type: 'category',
      data: houseCats.value.map((c) => c.name),
      axisLine: { lineStyle: { color: 'rgba(120, 170, 235, 0.35)' } },
      axisTick: { show: false },
      axisLabel: { color: '#cfe0f5', fontSize: 10, interval: 0 }
    },
    yAxis: { type: 'value', show: false },
    series: [{
      type: 'bar',
      barWidth: 12,
      itemStyle: {
        color: grad,
        borderRadius: [3, 3, 0, 0],
        shadowColor: 'rgba(90, 200, 255, 0.45)',
        shadowBlur: 10
      },
      label: { show: true, position: 'top', color: '#eaf6ff', fontSize: 10 },
      data: houseCats.value.map((c) => c.value)
    }]
  })
}

function disposeCharts() {
  if (funcChart) { funcChart.dispose(); funcChart = null }
  if (catChart) { catChart.dispose(); catChart = null }
}

function handleResize() {
  funcChart && funcChart.resize()
  catChart && catChart.resize()
}

// 切换标签后重新初始化对应图表（隐藏容器尺寸为 0，需在显示后再初始化）
watch(houseTab, async () => {
  disposeCharts()
  await nextTick()
  if (houseTab.value === 'func') initFuncChart()
  if (houseTab.value === 'category') initCatChart()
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
