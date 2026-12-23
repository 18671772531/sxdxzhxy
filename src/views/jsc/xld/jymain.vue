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
    <!-- 左侧面板：教学运行 / 专业与课程建设 / 学科建设与协同 -->
    <aside class="side left">
      <!-- 教学运行 -->
      <div class="panel panel-teach">
        <div class="panel__hd">
          <i class="ic ic-board panel__ico" aria-hidden="true"></i>
          <span class="panel__title">教学运行</span>
        </div>
        <div class="hl-row">
          <span class="hl-row__lbl"><em class="hl-row__star">★</em>今日开课</span>
          <b class="hl-row__val">{{ teachOpen }}<i>节</i></b>
        </div>
        <div class="sec-row" v-for="r in teachRows" :key="r.label">
          <span>{{ r.label }}</span>
          <b :class="r.cls">{{ r.value }}</b>
        </div>
      </div>

      <!-- 专业与课程建设 -->
      <div class="panel panel-major">
        <div class="panel__hd">
          <i class="ic ic-grid panel__ico" aria-hidden="true"></i>
          <span class="panel__title">专业与课程建设</span>
        </div>
        <div class="sec-row" v-for="m in majorRows" :key="m.label">
          <span>{{ m.label }}</span>
          <b :class="m.cls">{{ m.value }}</b>
        </div>
      </div>

      <!-- 学科建设与协同 -->
      <div class="panel panel-disc">
        <div class="panel__hd">
          <i class="ic ic-target panel__ico" aria-hidden="true"></i>
          <span class="panel__title">学科建设与协同</span>
        </div>

        <div class="sec-sub"><em>◆</em>规模与层次</div>
        <div class="disc-tiles">
          <div class="disc-tile" v-for="t in discTiles" :key="t.label">
            <span>{{ t.label }}</span>
            <b :class="t.cls">{{ t.value }}<i>{{ t.unit }}</i></b>
          </div>
        </div>

        <div class="sec-sub"><em>◆</em>核心建设成效</div>
        <div class="disc-rings">
          <div class="disc-ring" v-for="g in discRings" :key="g.label">
            <span class="disc-ring__lbl">{{ g.label }}</span>
            <div class="disc-ring__box" :style="{ '--pct': g.pct + '%' }">
              <span class="disc-ring__num">{{ g.center }}</span>
            </div>
            <div class="disc-ring__foot">
              <span>{{ g.footLabel }}</span>
              <b>{{ g.footValue }}<i>{{ g.footUnit }}</i></b>
            </div>
          </div>
        </div>

        <div class="sec-sub"><em>◆</em>协同与成效</div>
        <div class="sec-row" v-for="r in discRows" :key="r.label">
          <span>{{ r.label }}</span>
          <b :class="r.cls">{{ r.value }}</b>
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
      <!-- 右侧面板：科研总体规模与经费 / 科研高质量成果 / 成果转化与社会服务 -->
    <aside class="side right">
      <!-- 科研总体规模与经费 -->
      <div class="panel panel-res">
        <div class="panel__hd">
          <i class="ic ic-chart panel__ico" aria-hidden="true"></i>
          <span class="panel__title">科研总体规模与经费</span>
          <span class="panel__link">详情</span>
        </div>

        <div class="res-top">
          <div class="res-top__cell">
            <span class="res-top__lbl">学校科研总经费</span>
            <b class="res-top__val">{{ resFunds }}<i>亿</i></b>
          </div>
          <div class="res-top__cell res-top__cell--right">
            <span class="res-top__lbl">科研项目总数</span>
            <b class="res-top__val">{{ resProjects }}<i>项</i></b>
            <span class="res-top__sub"></span>
          </div>
        </div>

        <div class="sec-sub"><em>◆</em>经费结构</div>
        <div class="fund-row" v-for="f in fundRows" :key="f.label">
          <i class="fund-row__dot" :style="{ background: f.color }"></i>
          <span class="fund-row__lbl">{{ f.label }}</span>
          <div class="fund-row__bar"><i :style="{ width: f.pct + '%', background: f.color }"></i></div>
          <b class="fund-row__val">{{ f.value }}<i>亿</i></b>
          <em class="fund-row__pct">{{ f.pct }}%</em>
        </div>

        <div class="sec-row" v-for="r in resRows" :key="r.label">
          <span>{{ r.label }}</span>
          <b class="good">{{ r.value }}</b>
        </div>
      </div>

      <!-- 科研高质量成果 -->
      <div class="panel panel-ach">
        <div class="panel__hd">
          <i class="ic ic-doc panel__ico" aria-hidden="true"></i>
          <span class="panel__title">科研高质量成果</span>
          <span class="panel__link">详情</span>
        </div>

        <div class="ach-block" v-for="b in achBlocks" :key="b.label">
          <div class="ach-main__row">
            <span class="ach-main__lbl">{{ b.label }}</span>
            <b class="ach-main__val">{{ b.value }}<i>{{ b.unit }}</i></b>
          </div>
          <div class="ach-tags">
            <span class="ach-tag" :class="t.cls" v-for="t in b.tags" :key="t.text">{{ t.name }} {{ t.text }}</span>
          </div>
        </div>

        <div class="sec-row" v-for="r in achRows" :key="r.label">
          <div class="sec-row__txt">
            <span>{{ r.label }}</span>
            <em v-if="r.sub">{{ r.sub }}</em>
          </div>
          <b :class="r.cls">{{ r.value }}<em v-if="r.extra"> / {{ r.extra }}</em></b>
        </div>
      </div>

      <!-- 成果转化与社会服务 -->
      <div class="panel panel-trans">
        <div class="panel__hd">
          <i class="ic ic-flask panel__ico" aria-hidden="true"></i>
          <span class="panel__title">成果转化与社会服务</span>
          <span class="panel__link">详情</span>
        </div>

        <div class="trans-hero">
          <div class="trans-hero__main">
            <span class="trans-hero__lbl">成果转化金额</span>
            <b class="trans-hero__val">{{ transAmount }}<i>亿</i></b>
          </div>
          <div class="trans-hero__side">
            <span class="trans-hero__side-lbl">单项最高转化</span>
            <b class="trans-hero__side-val">{{ transMax }}<i>万</i></b>
          </div>
        </div>

        <div class="trans-box">
          <div class="trans-left">
            <div class="trans-ring" :style="{ '--pct': transPct + '%' }">
              <span>{{ transPct }}%</span>
            </div>
            <div class="trans-foot">已转化专利 <b>{{ transPatent }} 件</b></div>
          </div>
          <div class="trans-rows">
            <div class="trans-row" v-for="r in transRows" :key="r.label">
              <i v-if="r.icon" class="ic trans-row__ico" :class="r.icon" aria-hidden="true"></i>
              <span class="trans-row__lbl">{{ r.label }}</span>
              <b>{{ r.value }}<i>{{ r.unit }}</i></b>
            </div>
          </div>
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
    <div class="kpibar kpibar--multi">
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
            <span class="kpibar__lbl">{{ kpi.label }}</span>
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
      <div class="ix-btn" title="研究生培养" @click="gradPanel = true">
        <span class="ix-btn__ring">
          <i class="ic ic-cap" aria-hidden="true"></i>
        </span>
        <span class="ix-btn__lbl">研究生培养</span>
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

    <!-- 研究生培养成效弹层 -->
    <div v-if="gradPanel" class="gp-mask" @click.self="gradPanel = false">
      <div class="gp-dialog">
        <div class="gp-hd">
          <i class="ic ic-cap gp-hd__ico" aria-hidden="true"></i>
          <span class="gp-hd__tt">研究生培养成效</span>
          <span class="gp-hd__sub">研究生院 · 2026 年</span>
          <button class="gp-hd__close" type="button" title="关闭" @click="gradPanel = false">×</button>
        </div>

        <div class="gp-stats">
          <div class="gp-stat" v-for="s in gradStats" :key="s.label">
            <span class="gp-stat__lbl">{{ s.label }}</span>
            <b class="gp-stat__val">{{ s.value }}<i>{{ s.unit }}</i></b>
          </div>
        </div>

        <div class="gp-row">
          <!-- 赛事获奖级别分布 -->
          <div class="gp-card">
            <div class="gp-card__hd">
              <span class="gp-card__bar"></span>
              <span class="gp-card__tt">赛事获奖级别分布</span>
              <span class="gp-card__more">共 {{ gradAwardTotal }} 项</span>
            </div>
            <div class="gp-donut-box">
              <div class="gp-donut" :style="{ background: gradDonut }">
                <span>{{ gradAwardTotal }}</span>
              </div>
              <ul class="gp-legend">
                <li v-for="a in gradAwards" :key="a.name">
                  <i :style="{ background: a.color }"></i>
                  <span>{{ a.name }} {{ a.count }} 项 · {{ a.pct }}%</span>
                </li>
              </ul>
            </div>
          </div>

          <!-- 联合培养单位分布 -->
          <div class="gp-card">
            <div class="gp-card__hd">
              <span class="gp-card__bar"></span>
              <span class="gp-card__tt">联合培养单位分布</span>
              <span class="gp-card__more">{{ gradUnitCenter }}</span>
            </div>
            <div class="gp-graph">
              <div class="gp-graph__col">
                <div class="gp-node" v-for="u in gradUnitsLeft" :key="u.name">
                  <b>{{ u.name }}</b>
                  <span>{{ u.count }} 人 · 联合培养</span>
                </div>
              </div>
              <div class="gp-graph__center">
                <b>研究生院</b>
                <span>{{ gradUnitCenter }}</span>
              </div>
              <div class="gp-graph__col gp-graph__col--right">
                <div class="gp-node" v-for="u in gradUnitsRight" :key="u.name">
                  <b>{{ u.name }}</b>
                  <span>{{ u.count }} 人 · 联合培养</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="gp-row">
          <!-- 获奖清单 -->
          <div class="gp-card">
            <div class="gp-card__hd">
              <span class="gp-card__bar"></span>
              <span class="gp-card__tt">获奖清单</span>
              <span class="gp-card__more">共 32 项 · 示例 6 条</span>
            </div>
            <table class="gp-table">
              <thead>
                <tr><th>参赛赛事</th><th>级别</th><th>获奖人</th><th>指导教师</th></tr>
              </thead>
              <tbody>
                <tr v-for="r in gradAwardRows" :key="r.event">
                  <td>{{ r.event }}</td>
                  <td><em class="gp-lv" :class="r.lvCls">{{ r.level }}</em></td>
                  <td>{{ r.winner }}</td>
                  <td>{{ r.teacher }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- 联合培养清单 -->
          <div class="gp-card">
            <div class="gp-card__hd">
              <span class="gp-card__bar"></span>
              <span class="gp-card__tt">联合培养清单</span>
              <span class="gp-card__more">共 85 人 · 示例 6 条</span>
            </div>
            <table class="gp-table">
              <thead>
                <tr><th>联合培养单位</th><th>合作学科</th><th>人数</th></tr>
              </thead>
              <tbody>
                <tr v-for="u in gradUnitRows" :key="u.unit">
                  <td>{{ u.unit }}</td>
                  <td>{{ u.subject }}</td>
                  <td>{{ u.count }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<style lang="scss" scoped src="@/assets/styles/jsc/xld/ldgl.scss"></style>
<script setup>
import { ref, computed } from 'vue'
import TopBar from './top.vue'
import SceneMinimap from '@/components/SceneMinimap/index.vue'
import CampusSceneNav from '@/components/CampusSceneNav/index.vue'
import SceneTrafficButton from '@/components/SceneTrafficButton/index.vue'
import { useDtpScene } from '@/composables/useDtpScene'

// 孪生场景挂载位（全局单例，首次访问加载，切页不重新加载）
const dtpSlotRef = ref(null)
useDtpScene(dtpSlotRef)

// KPI 条折叠（默认收起）
const kpiCollapsed = ref(true)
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
  { label: '国家级科研项目（当年新增）', value: '45', unit: '项', cls: '', icon: 'ic-cube ic-cube--orange' },
  { label: '省级教学研究项目', value: '18', unit: '项', cls: '', icon: 'ic-cube ic-cube--blue' },
  { label: '教指委委员获批数', value: '5', unit: '人', cls: '', icon: 'ic-cube ic-cube--green' },
  { label: '新增省部级及以上科技/社科平台', value: '9', unit: '项', cls: '', icon: 'ic-cube ic-cube--teal' },
  { label: '国家级智库成果采纳', value: '4', unit: '项', cls: '', icon: 'ic-cube ic-cube--purple' },
  { label: '现代产业学院（新增）', value: '2', unit: '个', cls: '', icon: 'ic-cube ic-cube--orange' },
  { label: '联合培养研究生数', value: '125', unit: '人', cls: '', icon: 'ic-cube ic-cube--blue' },
  { label: '学科成果进课程数', value: '32', unit: '门', cls: '', icon: 'ic-cube ic-cube--green' },
  { label: '产学研合作项目（在研）', value: '88', unit: '项', cls: '', icon: 'ic-cube ic-cube--teal' },
  { label: '主持承担发展规划编制', value: '12', unit: '项', cls: '', icon: 'ic-cube ic-cube--purple' },
  { label: '新增省部级及以上平台', value: '8', unit: '个', cls: '', icon: 'ic-cube ic-cube--orange' },
  { label: '博士点立项建设数', value: '3', unit: '个', cls: '', icon: 'ic-cube ic-cube--blue' },
  { label: '新增百万以上横向项目', value: '12', unit: '项', cls: '', icon: 'ic-cube ic-cube--green' },
  { label: '新增国家一流课程', value: '6', unit: '门', cls: '', icon: 'ic-cube ic-cube--teal' },
  { label: '高价值专利转化数', value: '85', unit: '件', cls: '', icon: 'ic-cube ic-cube--purple' }
])

// 教学运行
const teachOpen = ref('1,286')
const teachRows = ref([
  { label: '当前课程', value: '36 节', cls: '' },
  { label: '学生出勤率', value: '82%', cls: '' },
  { label: '教师到课率', value: '99.2%', cls: 'good' }
])

// 专业与课程建设
const majorRows = ref([
  { label: '国家级一流专业', value: '28 个', cls: '' },
  { label: '省级一流专业', value: '42 个', cls: '' },
  { label: '专业认证通过率', value: '92%', cls: '' },
  { label: '国家一流课程', value: '26 门', cls: '' },
  { label: '国家规划教材', value: '12 部', cls: '' },
  { label: '现代产业学院', value: '4 个', cls: '' }
])

// 学科建设与协同
const discTiles = ref([
  { label: '一级学科', value: '25', unit: '个', cls: '' },
  { label: '高水平学科', value: '12', unit: '个', cls: 'good' }
])
const discRings = ref([
  { label: '博士点占比', pct: 25, center: '25%', footLabel: '博士点', footValue: '6', footUnit: '个' },
  { label: 'ESI 前 1% 学科', pct: 60, center: '4', footLabel: '潜力学科', footValue: '8', footUnit: '个' }
])
const discRows = ref([
  { label: '学院对 ESI 贡献度', value: '最高 45%', cls: 'good' },
  { label: '学位点评估通过率', value: '100%', cls: 'good' }
])

// 科研总体规模与经费
const resFunds = ref('5.12')
const resProjects = ref('3,850')
const resNational = ref('271')
const fundRows = ref([
  { label: '纵向经费', value: '3.10', pct: 60, color: '#3fa6e8' },
  { label: '横向经费', value: '2.02', pct: 40, color: '#3fd6a0' }
])
const resRows = ref([
  { label: '国家社科/自科基金', value: '+145 项' },
  { label: '百万以上横向项目', value: '+58 项' },
  { label: '省部级及以上科研平台', value: '+42 个' }
])

// 科研高质量成果
const achBlocks = ref([
  {
    label: '高水平论文',
    value: '3,106',
    unit: '篇',
    tags: [
      { name: '理工', text: '三大高质量 2,486 篇', cls: 'blue' },
      { name: '文科', text: 'CSSCI及A刊 620 篇', cls: 'gold' }
    ]
  },
  {
    label: '省部级及以上奖项',
    value: '78',
    unit: '项',
    tags: [
      { name: '理工', text: '科技奖 36 项', cls: 'blue' },
      { name: '文科', text: '社科奖 42 项', cls: 'gold' }
    ]
  }
])
const achRows = ref([
  { label: '专利与著作', value: '386 件', sub: '发明专利授权 ｜ A级著作', extra: '24 部', cls: '' },
  { label: '国家级/省部级领导批示', value: '42 项', cls: '' },
  { label: '国家级智库成果', value: '12 项', cls: '' },
  { label: '省部级及以上科研平台（含新增）', value: '42 个', cls: '' }
])

// 成果转化与社会服务
const transAmount = ref('1.25')
const transMax = ref('500')
const transPct = ref('22')
const transRows = ref([
  { label: '产学研合作项目', value: '88', unit: '项', icon: 'ic-link' },
  { label: '成果转化总项数', value: '156', unit: '项', icon: 'ic-cube' },
  { label: '承担发展规划编制', value: '35', unit: '项' },
  { label: '参与行业标准制定', value: '12', unit: '项' }
])
const transPatent = ref('85')

// 研究生培养成效弹层
const gradPanel = ref(false)
const gradStats = ref([
  { label: '研究生招生数', value: '1,200', unit: '人' },
  { label: '教学案例库入库', value: '15', unit: '个' },
  { label: '研创网赛事获奖', value: '32', unit: '项' },
  { label: '联合培养', value: '85', unit: '人' }
])
const gradAwardTotal = ref('32')
const gradAwards = ref([
  { name: '国家级', count: 6, pct: 19, color: '#3fe0ff' },
  { name: '省级', count: 11, pct: 34, color: '#5ee08f' },
  { name: '行业学会', count: 15, pct: 47, color: '#a99bff' }
])
// 环形由各占比拼成 conic-gradient
const gradDonut = computed(() => {
  let acc = 0
  const segs = gradAwards.value.map((a) => {
    const seg = `${a.color} ${acc}% ${acc + a.pct}%`
    acc += a.pct
    return seg
  })
  return `conic-gradient(${segs.join(', ')})`
})
const gradUnitCenter = ref('6 家单位 · 85 人')
const gradUnitsLeft = ref([
  { name: '中国长江三峡集团', count: '22' },
  { name: '中国能建葛洲坝集团', count: '18' },
  { name: '湖北能源集团', count: '15' }
])
const gradUnitsRight = ref([
  { name: '长江设计集团', count: '12' },
  { name: '中电建成都院', count: '10' },
  { name: '宜昌市中心人民医院', count: '8' }
])
const gradAwardRows = ref([
  { event: '中国研究生创新实践系列大赛', level: '国家级', lvCls: 'national', winner: '张一鸣等 3 人', teacher: '王立新' },
  { event: '全国研究生数学建模竞赛', level: '国家级', lvCls: 'national', winner: '陈思远', teacher: '赵德海' },
  { event: '中国研究生电子设计竞赛', level: '国家级', lvCls: 'national', winner: '李泽宇等 2 人', teacher: '黄志远' },
  { event: '湖北省研究生创新创业大赛', level: '省级', lvCls: 'province', winner: '周珂', teacher: '方文斌' },
  { event: '中国研究生能源装备创新设计大赛', level: '行业学会', lvCls: 'society', winner: '吴梓涵等 4 人', teacher: '张国华' },
  { event: '全国大学生水利创新设计大赛', level: '行业学会', lvCls: 'society', winner: '何雨桐', teacher: '李建国' }
])
const gradUnitRows = ref([
  { unit: '中国长江三峡集团', subject: '水利工程', count: 22 },
  { unit: '中国能建葛洲坝集团', subject: '土木工程', count: 18 },
  { unit: '湖北能源集团', subject: '电气工程', count: 15 },
  { unit: '长江设计集团', subject: '水利工程', count: 12 },
  { unit: '中电建成都院勘察设计研究院', subject: '机械工程', count: 10 },
  { unit: '宜昌市中心人民医院', subject: '基础医学', count: 8 }
])

</script>


