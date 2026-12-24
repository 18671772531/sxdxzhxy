<template>
  <div
    class="gl-overview"
    :class="{
      'kpi-collapsed': kpiCollapsed,
      'left-collapsed': leftCollapsed,
      'right-collapsed': rightCollapsed,
    }"
  >
    <!-- 孪生场景挂载位（全局单例） -->
    <div ref="dtpSlotRef" class="dtp-slot"></div>
    <SceneMinimap v-if="!mapHidden" :right-collapsed="rightCollapsed" has-ticker />
    <CampusSceneNav has-ticker />

    <!-- 左边面板（黑色渐隐层和面板内容层） -->
    <div class="sidescrim sidescrim--l" aria-hidden="false">
      <!-- 左侧面板：平安校园 / 实验室安全监测 / 安消行一体化管控 -->
      <aside class="side left">
        <!-- 平安校园 -->
        <div class="panel panel-police">
          <div class="panel__hd">
            <span class="panel__tag"></span>
            <span class="panel__title">平安校园</span>
          </div>

          <div class="pol-hero">
            <span class="pol-hero__lbl">治安警情总量</span>
            <b class="pol-hero__val">{{ policeStats.total }}<i>起</i></b>
            <span class="pol-hero__sub"
              >安防设备在线率 <em>{{ policeStats.online }}%</em></span
            >
          </div>

          <div class="pol-cards">
            <div class="pol-card" v-for="p in patrolStats" :key="p.label">
              <span class="pol-card__lbl">{{ p.label }}</span>
              <b class="pol-card__val" :class="p.cls"
                >{{ p.value }}<i>{{ p.unit }}</i></b
              >
              <span class="pol-card__extra" v-if="p.extra">{{ p.extra }}</span>
            </div>
          </div>

          <div class="pol-pills">
            <span class="pol-pill" v-for="q in policePills" :key="q.label"
              >{{ q.label }} <b>{{ q.value }}</b></span
            >
          </div>

          <div class="pol-chart" ref="policeChartRef"></div>
          <div class="pol-foot">
            <span>{{ policeFoot.label }}</span>
            <em>{{ policeFoot.right }}</em>
          </div>
        </div>

        <!-- 实验室安全监测 -->
        <div class="panel panel-lab">
          <div class="panel__hd">
            <span class="panel__tag"></span>
            <span class="panel__title">实验室安全监测</span>
            <span class="panel__link">明细</span>
          </div>

          <div class="lab-badges">
            <span
              class="lab-badge"
              :class="b.cls"
              v-for="b in labBadges"
              :key="b.label"
              >{{ b.label }} <b>{{ b.value }}{{ b.unit }}</b></span
            >
          </div>

          <div class="lab-box">
            <div class="lab-chart" ref="labChartRef">
              <div class="lab-chart__center">
                <span>{{ labCenter.label }}</span>
                <b>{{ labCenter.value }}</b>
              </div>
            </div>
            <ul class="lab-legend">
              <li class="lab-legend__item" v-for="t in labTypes" :key="t.name">
                <i class="lab-legend__dot" :style="{ background: t.color }"></i>
                <span class="lab-legend__lbl">{{ t.name }}</span>
                <b class="lab-legend__val" :style="{ color: t.color }">{{
                  t.value
                }}</b>
              </li>
            </ul>
          </div>

          <div class="lab-row" v-for="r in labRows" :key="r.label">
            <span>{{ r.label }}</span>
            <b :class="r.cls">{{ r.value }}</b>
          </div>
        </div>

        <!-- 安消行一体化管控 -->
        <div class="aq-entry">
          <i class="ic ic-shield aq-entry__ico" aria-hidden="true"></i>
          <span class="aq-entry__txt">安消行一体化管控</span>
          <i class="ic ic-chev-right aq-entry__more" aria-hidden="true"></i>
        </div>
      </aside>
    </div>
    <!-- 左边隐藏面板的按钮 -->
    <button
      class="side-toggle side-toggle--left"
      type="button"
      @click="leftCollapsed = !leftCollapsed"
      aria-label="收起左侧面板"
    >
      <i class="side-toggle__chev ic ic-chev-left" aria-hidden="true"></i>
    </button>

    <!-- 右边面板（黑色渐隐层和面板内容层） -->
    <div class="sidescrim sidescrim--r" aria-hidden="false">
      <!-- 右侧面板：网络与信息安全 / 文化与舆情安全 / 公共卫生与心理健康 -->
      <aside class="side right">
        <!-- 网络与信息安全 -->
        <div class="panel panel-net">
          <div class="panel__hd">
            <i class="ic ic-shield panel__ico" aria-hidden="true"></i>
            <span class="panel__title">网络与信息安全</span>
            <span class="panel__link">明细</span>
          </div>

          <div class="pol-hero">
            <span class="pol-hero__lbl">网络攻击告警</span>
            <b class="pol-hero__val">{{ netTotal }}<i>次</i></b>
          </div>

          <div class="sec-row" v-for="r in netRows" :key="r.label">
            <span>{{ r.label }}</span>
            <b :class="r.cls">{{ r.value }}</b>
          </div>

          <div class="sec-card">
            <i class="ic ic-check sec-card__ico" aria-hidden="true"></i>
            <span class="sec-card__lbl">核心系统可用率</span>
            <b class="sec-card__val">{{ netAvailable }}</b>
          </div>
        </div>

        <!-- 文化与舆情安全 -->
        <div class="panel panel-pub">
          <div class="panel__hd">
            <i class="ic ic-star panel__ico" aria-hidden="true"></i>
            <span class="panel__title">文化与舆情安全</span>
            <span class="panel__link">明细</span>
          </div>

          <div class="pol-hero pol-hero--warn">
            <span class="pol-hero__lbl">涉校舆情总量</span>
            <b class="pol-hero__val">{{ pubTotal }}<i>起</i></b>
            <span class="pol-hero__sub"
              >平均处置时长 <em>{{ pubHours }} 小时</em></span
            >
          </div>

          <div class="pub-cards">
            <div class="pub-card" v-for="c in pubCards" :key="c.label">
              <span class="pub-card__lbl"
                ><i class="ic ic-warning pub-card__ico" aria-hidden="true"></i
                >{{ c.label }}</span
              >
              <b class="pub-card__val" :class="c.cls"
                >{{ c.value }}<i>{{ c.unit }}</i></b
              >
            </div>
          </div>

          <div class="sec-row" v-for="r in pubRows" :key="r.label">
            <span>{{ r.label }}</span>
            <b :class="r.cls">{{ r.value }}</b>
          </div>
        </div>

        <!-- 公共卫生与心理健康 -->
        <div class="panel panel-health">
          <div class="panel__hd">
            <i class="ic ic-pin panel__ico" aria-hidden="true"></i>
            <span class="panel__title">公共卫生与心理健康</span>
            <span class="panel__link">明细</span>
          </div>

          <div class="health-grid">
            <div class="health-card" v-for="g in healthGroups" :key="g.title">
              <span class="health-card__tt">{{ g.title }}</span>
              <div class="health-card__row" v-for="i in g.items" :key="i.label">
                <span>{{ i.label }}</span>
                <b :class="i.cls">{{ i.value }}</b>
              </div>
            </div>
          </div>

          <div class="sec-row" v-for="r in healthRows" :key="r.label">
            <span>{{ r.label }}</span>
            <b :class="r.cls">{{ r.value }}</b>
          </div>
        </div>
      </aside>
    </div>
    <!-- 右边隐藏面板的按钮 -->
    <button
      class="side-toggle side-toggle--right"
      type="button"
      @click="rightCollapsed = !rightCollapsed"
      aria-label="收起右侧面板"
    >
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
            <span class="kpibar__lbl"
              ><em v-if="kpi.starred" class="kpibar__star">★</em
              >{{ kpi.label }}</span
            >
            <span class="kpibar__num" :class="kpi.cls"
              >{{ kpi.value }}<i>{{ kpi.unit }}</i></span
            >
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
      <div class="ix-btn" title="收起/展开面板" @click="togglePanel">
        <span class="ix-btn__ring">
          <i class="ic ic-panel" aria-hidden="true"></i>
        </span>
        <span class="ix-btn__lbl">{{
          panelHidden ? "隐藏面板" : "展开面板"
        }}</span>
      </div>
      <div class="ix-btn" title="关闭/开启地图" @click="toggleMap">
        <span class="ix-btn__ring">
          <i class="ic ic-map" aria-hidden="true"></i>
        </span>
        <span class="ix-btn__lbl">{{
          mapHidden ? "开启地图" : "关闭地图"
        }}</span>
      </div>
      <!-- AI 问数面板 -->
      <div class="ai-ask">
        <div class="ai-ask__panel" :class="{ show: askPanel }">
          <div class="ai-ask__row">
            <i class="ai-search__icon ic ic-search" aria-hidden="true"></i>
            <input
              class="ai-search__input"
              type="text"
              placeholder="输入问题..."
            />
            <button class="ai-search__go" type="button">问数</button>
            <button
              class="ai-ask__close"
              type="button"
              @click="askPanel = false"
            >
              ×
            </button>
          </div>
          <div class="ai-result">
            <span class="ai-result__hint">示例：今天在校多少人？</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部：今日安全播报（滚动） -->
    <div class="sec-ticker">
      <i class="ic ic-broadcast sec-ticker__ico" aria-hidden="true"></i>
      <span class="sec-ticker__tt">今日安全播报</span>
      <div class="sec-ticker__track">
        <div class="sec-ticker__run">
          <div class="sec-ticker__group" v-for="n in 2" :key="n">
            <span
              class="sec-ticker__item"
              v-for="(t, i) in tickerList"
              :key="i"
              >{{ t }}</span
            >
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<style lang="scss" scoped src="@/assets/styles/jsc/xld/ldgl.scss"></style>
<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from "vue";
import * as echarts from "echarts";
import TopBar from "./top.vue";
import SceneMinimap from "@/components/SceneMinimap/index.vue";
import CampusSceneNav from "@/components/CampusSceneNav/index.vue";
import SceneTrafficButton from "@/components/SceneTrafficButton/index.vue";
import { useDtpScene } from "@/composables/useDtpScene";

// 孪生场景挂载位（全局单例，首次访问加载，切页不重新加载）
const dtpSlotRef = ref(null);
useDtpScene(dtpSlotRef);

// KPI 条折叠
const kpiCollapsed = ref(false);
function toggleKpi() {
  kpiCollapsed.value = !kpiCollapsed.value;
}

// 面板折叠
const leftCollapsed = ref(false);
const rightCollapsed = ref(false);
// 一键收起/展开：核心指标条 + 左右面板
const panelHidden = ref(true);
function togglePanel() {
  panelHidden.value = !panelHidden.value;
  const next = !kpiCollapsed.value;
  kpiCollapsed.value = next;
  leftCollapsed.value = next;
  rightCollapsed.value = next;
}

// AI 面板
const askPanel = ref(false);
// 小地图开关
const mapHidden = ref(true);
function toggleMap() {
  mapHidden.value = !mapHidden.value;
}

// KPI 列表
const kpiList = ref([
  {
    label: "今日预警事件",
    value: "5",
    unit: "起",
    cls: "warn",
    icon: "ic-warning kpi-ico--alert",
  },
  {
    label: "重大隐患/未闭环事件",
    value: "1",
    unit: "起",
    cls: "danger",
    icon: "ic-shield kpi-ico--risk",
    starred: true,
  },
  {
    label: "隐患排查闭环率",
    value: "94",
    unit: "%",
    cls: "good",
    icon: "ic-rise kpi-ico--up",
  },
  {
    label: "安防设备在线率",
    value: "98.6",
    unit: "%",
    cls: "good",
    icon: "kpi-dot",
  },
]);

// 平安校园
const policeStats = ref({ total: "8", online: "98.6" });
const patrolStats = ref([
  { label: "消防巡查", value: "92", unit: "次", cls: "good" },
  {
    label: "宿舍晚归 / 夜不归宿",
    value: "85",
    unit: "人次",
    cls: "warn",
    extra: "辅导员已跟进 100%",
  },
]);
const policePills = ref([
  { label: "今日进出校", value: "4.2 万人次" },
  { label: "异常告警", value: "18 次" },
]);
// 最近 7 天日期（MM-DD）
const policeDays = computed(() => {
  const days = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    days.push(
      `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`,
    );
  }
  return days;
});
const policeValues = ref([1, 2, 1, 0, 2, 1, 1]);
const policeFoot = ref({
  label: "近 7 日治安警情",
  right: "日均 1.1 起 · 峰值 2 起",
});

// 实验室安全监测
const labBadges = ref([
  { label: "重大危险源", value: "6", unit: "个", cls: "danger" },
  { label: "监控覆盖", value: "100", unit: "%", cls: "good" },
]);
const labCenter = ref({ label: "设备点位", value: "267" });
const labTypes = ref([
  { name: "运行正常", value: 240, color: "#3fe0a0" },
  { name: "消防/设施故障", value: 18, color: "#ff9a4c" },
  { name: "隐患待整改", value: 9, color: "#ff5f6d" },
]);
const labRows = ref([
  { label: "重点实验室 / 危化品库", value: "42 个", cls: "" },
  { label: "实验室巡检率", value: "96%", cls: "good" },
  { label: "实习实训安全打卡率", value: "98%", cls: "" },
  { label: "校舍隐患高等级", value: "1 项", cls: "danger" },
]);

// 网络与信息安全
const netTotal = ref("1,240");
const netRows = ref([
  { label: "高危漏洞修复率", value: "95%", cls: "" },
  { label: "弱口令整改率", value: "97.2%", cls: "" },
  { label: "核心数据脱敏审计", value: "0 违规", cls: "good" },
]);
const netAvailable = ref("99.99%");

// 文化与舆情安全
const pubTotal = ref("12");
const pubHours = ref("2.5");
const pubCards = ref([
  { label: "意识形态预警", value: "0", unit: "起", cls: "good" },
  { label: "保密/科研违规", value: "0", unit: "起", cls: "good" },
]);
const pubRows = ref([
  { label: "文化阵地安全达标率", value: "98%", cls: "" },
  { label: "安全教育综合覆盖", value: "95%", cls: "" },
]);

// 公共卫生与心理健康
const healthGroups = ref([
  {
    title: "饮用水与疾控",
    items: [
      { label: "饮用水合格率", value: "100%", cls: "good" },
      { label: "传染病监测", value: "15 例", cls: "warn" },
    ],
  },
  {
    title: "心理健康防线",
    items: [
      { label: "心理危机预警", value: "8 人", cls: "warn" },
      { label: "心理测评覆盖", value: "98%", cls: "good" },
    ],
  },
]);
const healthRows = ref([
  { label: "公共卫生综合达标率", value: "98.5%", cls: "good" },
]);

// 今日安全播报（滚动）
const tickerList = ref([
  "校安委会：今日 09:00 在教学楼开展消防疏散演练，请相关楼栋配合",
  "保卫处：东门人脸识别闸机完成升级，通行效率提升 30%",
  "实验室安全：化学实验中心 3 号危化品库完成双人双锁整改",
  "网络与信息安全：近期钓鱼邮件高发，请勿点击陌生链接",
  "公共卫生：校医院提醒流感高发期，注意通风与个人防护",
  "交通提示：17:30-18:30 西门高峰期实行单向通行",
]);

// ECharts
const policeChartRef = ref(null);
const labChartRef = ref(null);
let policeChart = null;
let labChart = null;
let chartObserver = null;

function initPoliceChart() {
  if (!policeChartRef.value) return;
  const grad = new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: "#8fe6ff" },
    { offset: 1, color: "#2f8fe8" },
  ]);
  const track = policeValues.value.map(() => 2.2);

  policeChart = echarts.init(policeChartRef.value);
  policeChart.setOption({
    grid: { top: 22, left: 4, right: 10, bottom: 2, containLabel: true },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
    xAxis: {
      type: "category",
      data: policeDays.value,
      axisLine: { lineStyle: { color: "rgba(120, 170, 235, 0.35)" } },
      axisTick: { show: false },
      axisLabel: { color: "#9fb8d6", fontSize: 10, margin: 6 },
    },
    yAxis: {
      type: "value",
      minInterval: 1,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: "#9fb8d6", fontSize: 10 },
      splitLine: {
        lineStyle: { color: "rgba(120, 170, 235, 0.16)", type: "dashed" },
      },
    },
    series: [
      {
        type: "bar",
        barWidth: "46%",
        barGap: "-100%",
        silent: true,
        itemStyle: {
          borderRadius: [3, 3, 0, 0],
          color: "rgba(120, 190, 255, 0.14)",
        },
        data: track,
      },
      {
        type: "bar",
        barWidth: "46%",
        itemStyle: {
          borderRadius: [3, 3, 0, 0],
          color: grad,
          shadowColor: "rgba(63, 200, 255, 0.55)",
          shadowBlur: 8,
        },
        label: {
          show: true,
          position: "top",
          distance: 4,
          color: "#dff2ff",
          fontSize: 11,
          fontWeight: 700,
        },
        data: policeValues.value,
      },
    ],
  });
}

function initLabChart() {
  if (!labChartRef.value) return;
  labChart = echarts.init(labChartRef.value);
  labChart.setOption({
    tooltip: { trigger: "item", formatter: "{b}：{c} 个" },
    series: [
      {
        type: "pie",
        radius: ["60%", "86%"],
        center: ["50%", "50%"],
        label: { show: false },
        labelLine: { show: false },
        //   itemStyle: { borderColor: 'rgba(6, 22, 44, 0.9)', borderWidth: 2 },
        data: labTypes.value.map((t) => ({
          name: t.name,
          value: t.value,
          itemStyle: { color: t.color, shadowColor: t.color, shadowBlur: 0 },
        })),
      },
    ],
  });
}

function handleResize() {
  policeChart && policeChart.resize();
  labChart && labChart.resize();
}

onMounted(async () => {
  await nextTick();
  initPoliceChart();
  initLabChart();
  window.addEventListener("resize", handleResize);

  // 容器尺寸变化（面板拉伸/收起）时同步图表尺寸
  if (typeof ResizeObserver !== "undefined") {
    chartObserver = new ResizeObserver(() => handleResize());
    policeChartRef.value && chartObserver.observe(policeChartRef.value);
    labChartRef.value && chartObserver.observe(labChartRef.value);
  }
});

onUnmounted(() => {
  if (chartObserver) chartObserver.disconnect();
  window.removeEventListener("resize", handleResize);
  policeChart && policeChart.dispose();
  labChart && labChart.dispose();
});
</script>
