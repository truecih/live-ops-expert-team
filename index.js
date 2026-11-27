import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { defineTool } from '@deepseek-ai/dsh-tools'

export const name = 'live-ops-expert-team'
// 只声明核心依赖；web/subagents/agentPresets 用 ctx.inject 惰性绑定，
// 保证缺少任一可选服务时插件整体仍可加载，相关功能自动降级。
export const inject = ['tools']

const ROOT = dirname(fileURLToPath(import.meta.url))
const DATA_DIR = join(ROOT, 'data')
const REF_DIR = join(DATA_DIR, 'references')
const TPL_EXTRA_DIR = join(DATA_DIR, 'templates_extra')
const ROLES_DIR = join(ROOT, 'presets', 'roles')

/** 统一读取 UTF-8 文本文件，缺失时给出可诊断的提示而不是崩溃。 */
function readText(path, label) {
  try {
    return readFileSync(path, 'utf8')
  } catch (error) {
    return `【资料缺失】${label}（${error.message}）。请检查插件安装是否完整。`
  }
}
function load(file) {
  return readText(join(DATA_DIR, file), `data/${file}`)
}
function loadRef(name) {
  return readText(join(REF_DIR, name), `data/references/${name}`)
}
function loadRole(id) {
  return readText(join(ROLES_DIR, `${id}.txt`), `presets/roles/${id}.txt`)
}

/** 截取以 startMark 开头、到下一个二级标题之前的一段。 */
function sliceSection(text, startMark, nextPrefix = '\n## ') {
  const start = text.indexOf(startMark)
  if (start === -1) return text
  const next = text.indexOf(nextPrefix, start + startMark.length)
  return text.slice(start, next === -1 ? text.length : next)
}

const TEXT_OUTPUT = {
  schema: { type: 'string' },
  render: (_args, value) => [{ type: 'text', text: value }],
}

// ---------------------------------------------------------------------------
// 静态文本
// ---------------------------------------------------------------------------

const INDEX_TEXT = `# 直播运营专家团 · 全部能力

一个新装的直播运营方法论 + 16 人专家团编组插件。按需求调用工具，不要一次读全部。

## 一、知识与方法（按需加载）
| 工具 | 用途 | 何时调用 |
|---|---|---|
| \`expert_core\` | 核心纪律：七层漏斗/铁律/三个数/输出四要素 | 任何直播任务开始 |
| \`expert_foundation\` | 漏斗归因、指标定义与健康区间 | 诊断问题、算指标 |
| \`expert_roles\` | 15 类角色手册（按组筛选） | 需要某角色详细职责 |
| \`expert_sop\` | 11 步 SOP、质量门、异常分支 | 规划流程、检查跳步 |
| \`expert_templates\` | 10 套可填写模板 | 要输出方案/表格/脚本/复盘 |
| \`expert_verify\` | 10 道验收题 | 自检产出质量 |
| \`expert_reference\` | 10 篇深度参考（按编号 01–10） | 需要某一主题的完整方法论 |
| \`expert_roster\` | 16 人专家团花名册与人格 | 组队、按角色分工 |

## 二、工具化脚本（本地算法，不联网）
| 工具 | 用途 | 何时调用 |
|---|---|---|
| \`expert_script_doctor\` | 脚本体检：钩子/违禁词/时长/密度/CTA 评分 | 脚本定稿前 |
| \`expert_selfcheck\` | 插件结构自检：文件齐全性与体积 | 安装后、改动后 |

## 三、联网能力（借宿主 web provider）
| 工具 | 用途 | 何时调用 |
|---|---|---|
| \`expert_research\` | 关键词检索，带来源与可信度提示 | 查平台规则/投流政策/时效信息 |
| \`expert_fetch\` | 抓取指定网页正文 | 需要读某篇文章/规则原文 |
| \`expert_trend\` | 热榜选题雷达，生成选题卡 | 找选题、追热点 |

## 四、多人编组
| 工具 | 用途 | 何时调用 |
|---|---|---|
| \`expert_delegate\` | 启动一个子智能体，指派某专家角色执行任务 | 需要专家分工、并行产出 |

## 铁律
1. 漏斗优先：先定位哪一层漏水，再给方案。
2. 不承诺结果：不说必爆、保证 GMV。
3. 合规一票否决：资质/广告法/价格/AI 标识存疑即停，联网核实后继续。
4. 每条建议写清「谁 / 何时 / 做什么 / 怎么验收」。
5. 平台规则、投流政策、类目资质必须联网核实并标注核实日期。
6. 接任何直播任务先问或先给三个数：预算、人力、时长。
7. 不确定信息标注「待核实」并说明核实方式。

## 按需检索
先判断任务类型，只调取需要的 1–2 个模块；不要一次读取全部资料。
`

const REFERENCE_INDEX = {
  '01': ['01-funnel-metrics.md', '七层漏斗与九项指标'],
  '02': ['02-goods-lineup.md', '货盘结构与毛利公式'],
  '03': ['03-script-pitch.md', '脚本与话术'],
  '04': ['04-traffic-ads.md', '引流与投流'],
  '05': ['05-compliance.md', '合规终检'],
  '06': ['06-stage-device.md', '场控与设备'],
  '07': ['07-private-domain.md', '私域承接'],
  '08': ['08-templates-index.md', '模板索引'],
  '09': ['09-team-roster.md', '专家团花名册与 SOP'],
  '10': ['10-web-research.md', '联网检索与反幻觉'],
}

const ROSTER = [
  ['lead', 'live-team-lead', '总控·主理人', '首席运营官：接需求、问三个数、拆 SOP、调度 15 人、把质量门'],
  ['策划内容 A', '', '', ''],
  ['', 'live-planner', '策划', '场次目标、节奏节点、预算分配、立项五问'],
  ['', 'live-script', '脚本', '分钟级脚本、5 分钟循环、开场 30 秒钩子、救场预案'],
  ['', 'live-pitch', '话术', '五类话术、四段式输出（结论/证据/改法/验证）'],
  ['人货场 B', '', '', ''],
  ['', 'live-host', '主播', '状态、表达、控场、救场四句'],
  ['', 'live-stage', '场控', '中控动作到秒、暗号表、30 分钟联调'],
  ['', 'live-goods', '货盘', '四类排品、含退货毛利公式、库存赠品'],
  ['', 'live-scene', '场景', '布景、灯光、机位、贴片、色彩对比'],
  ['流量 C', '', '', ''],
  ['', 'live-traffic', '引流', 'T-3~T-0 预热、切片、预约、进入率'],
  ['', 'live-ads', '投流', '千川/随心推计划、出价、止损线、ROI/GPM'],
  ['', 'live-private', '私域', '粉丝团、社群承接、复购话术'],
  ['支撑 D', '', '', ''],
  ['', 'live-data', '数据', '实时盯盘、七层漏斗、复盘定位到分钟'],
  ['', 'live-convert', '转化', '三因分析法（没听懂/不信/不划算）'],
  ['', 'live-device', '设备', '声卡/网络/备份、故障 30 秒恢复'],
  ['', 'live-compliance', '合规', '广告法/新规/AI 标识、终检一票否决'],
  ['', 'live-supply', '供应', '库存、发货时效、售后、退货率控制'],
]

// 16 个角色 preset 的元信息；人格正文从 presets/roles/<id>.txt 读取。
const ROLE_PRESETS = [
  ['live-team-lead', '直播总控', '主理人：接需求、问三个数、拆 SOP、调度专家团、把质量门与合规否决'],
  ['live-planner', '直播策划', '场次目标、节奏节点、预算分配、立项五问'],
  ['live-script', '直播脚本', '分钟级脚本、5 分钟循环、开场 30 秒钩子、救场预案'],
  ['live-pitch', '直播话术', '留人/痛点/信任/逼单/转款五类话术、四段式输出'],
  ['live-host', '直播主播', '状态、表达、控场、救场四句'],
  ['live-stage', '直播场控', '中控动作到秒、暗号表、30 分钟联调'],
  ['live-goods', '直播货盘', '四类排品、含退货毛利公式、库存赠品'],
  ['live-scene', '直播场景', '布景、灯光、机位、贴片、色彩对比'],
  ['live-traffic', '直播引流', 'T-3~T-0 预热、切片、预约、进入率'],
  ['live-ads', '直播投流', '千川/随心推计划、出价、止损线、ROI/GPM'],
  ['live-private', '直播私域', '粉丝团、社群承接、复购话术'],
  ['live-data', '直播数据', '实时盯盘、七层漏斗、复盘定位到分钟'],
  ['live-convert', '直播转化', '三因分析法（没听懂/不信/不划算）'],
  ['live-device', '直播设备', '声卡/网络/备份、故障 30 秒恢复'],
  ['live-compliance', '直播合规', '广告法/新规/AI 标识、终检一票否决'],
  ['live-supply', '直播供应', '库存、发货时效、售后、退货率控制'],
]

const STANDING_DISCIPLINE = `# 直播运营专家团纪律（live-ops-expert-team）

遇到直播、开播、大场、货盘、话术、场控、投流、复盘、合规类任务时，先调用 \`expert_index\` 了解可用能力，再按需调取 1–2 个模块，不要凭记忆输出方法论。

硬规则：
1. 漏斗优先——任何「效果不好」先拆七层漏斗定位到具体层，禁止跳过诊断直接开药方。
2. 不承诺结果——不说必爆、保证 GMV、一定出单；只能说「按此执行，目标 X，需盯 Y 指标」。
3. 合规一票否决——资质、广告法用语、价格标示、AI 内容标识存疑即停，联网查证后继续。
4. 可执行四要素——每条建议写清「谁 / 何时 / 做什么 / 怎么验收」。
5. 联网核实——平台规则、投流政策、类目资质必须联网查证并标注核实日期。
6. 结论先行、表格优先；不确定的信息标注「待核实」并说明核实方式。
7. 多人协作时由主理人（live-team-lead）统一对外，成员产出经主理人汇总，成员之间不直连。

接任何直播任务先给出或问出三个数：投多少（预算）、几个人（人力）、播多久（时长）。
`

// ---------------------------------------------------------------------------
// 脚本体检算法：时长估算 / 钩子 / 违禁词 / 长句 / CTA 评分
// ---------------------------------------------------------------------------

const CHARS_PER_SEC = 4.5
const BANNED_TERMS = [
  '国家级', '最高级', '最佳', '最好', '最优', '最强', '顶级', '极致',
  '唯一', '第一品牌', '全网第一', '全网最低', '史上最低', '100%',
  '保证', '必爆', '稳赚', '包治', '永久', '无副作用', '绝无仅有', '根治',
]
const SOFT_TERMS = ['最', '第一', '绝对', '彻底', '完全', '立刻见效', '马上见效']
const FILLER_TERMS = ['那个', '就是说', '然后呢', '怎么说呢', '对吧', '嗯', '这个这个']
const HOOK_PATTERNS = [
  { name: '问句', re: /[？?]/ },
  { name: '数字', re: /\d/ },
  { name: '冲突反常识', re: /竟然|居然|反而|没想到|别再|千万别|误区|其实/ },
  { name: '亲历', re: /我自己|亲测|实测|踩坑|用过|试过/ },
  { name: '利益', re: /省|赚|便宜|免费|领|福利|亏|划算/ },
]
const CTA_RE = /关注|点赞|收藏|评论|进群|私信|下单|购买|加入|领取|预约|转发|扣1|打1/

function scriptDoctor(script, targetMinutes) {
  const text = String(script || '').trim()
  if (!text) return '脚本为空，无法体检。请提供要检查的口播文案。'

  const findings = []
  let score = 100
  const firstLine = text.split('\n')[0].slice(0, 120)

  const hooks = HOOK_PATTERNS.filter((p) => p.re.test(firstLine)).map((p) => p.name)
  if (hooks.length === 0) {
    score -= 25
    findings.push(['钩子', '扣 25', '开场首句没有命中任何钩子类型（问句/数字/冲突/亲历/利益）', '把首句改成五类钩子之一，30 秒内抛出'])
  }

  const banned = BANNED_TERMS.filter((w) => text.includes(w))
  if (banned.length) {
    score -= 20
    findings.push(['违禁词', '扣 20', `命中绝对化/违规词：${banned.join('、')}`, '删除或改为可验证的客观描述；存疑词联网核实'])
  } else {
    const soft = SOFT_TERMS.filter((w) => text.includes(w))
    if (soft.length) findings.push(['敏感词', '提示', `出现需斟酌的强调词：${soft.join('、')}`, '尽量换成事实、数据或场景'])
  }

  const sentences = text.split(/[。！？!?\n]/).map((s) => s.trim()).filter(Boolean)
  const longSentences = sentences.filter((s) => s.replace(/\s/g, '').length > 30)
  if (longSentences.length) {
    score -= 8
    findings.push(['长句', '扣 8', `${longSentences.length} 句超过 30 字，最长 ${Math.max(...longSentences.map((s) => s.length))} 字`, '长句拆短，一句一个意思，便于口播与留人'])
  }

  const hasCTA = CTA_RE.test(text)
  if (!hasCTA) {
    score -= 10
    findings.push(['行动号召', '扣 10', '未检测到关注/点赞/下单等 CTA', '每 5 分钟循环至少安排一次明确 CTA'])
  }

  const filler = FILLER_TERMS.filter((w) => text.includes(w))
  if (filler.length) {
    score -= 5
    findings.push(['填充词', '扣 5', `出现口头填充：${filler.join('、')}`, '删掉填充词，提高信息密度'])
  }

  const chars = text.replace(/\s/g, '').length
  const estimated = chars / CHARS_PER_SEC
  const target = Number(targetMinutes) > 0 ? Number(targetMinutes) : 0
  if (target > 0) {
    const actual = estimated / 60
    if (Math.abs(actual - target) > target * 0.15) {
      score -= 5
      findings.push(['时长', '扣 5', `按 ${CHARS_PER_SEC} 字/秒估算约 ${actual.toFixed(1)} 分钟，目标 ${target} 分钟`, '按目标时长增删内容，或调整语速假设'])
    }
  }

  score = Math.max(0, Math.min(100, score))
  const verdict = score >= 85 ? '可直接拍' : score >= 70 ? '小幅修改后可拍' : score >= 50 ? '建议重写关键段落' : '结构性重写'

  const rows = findings.length
    ? findings.map((f) => `| ${f[0]} | ${f[1]} | ${f[2]} | ${f[3]} |`).join('\n')
    : '| 全部 | 通过 | 未发现明显问题 | 保持 |'

  return [
    '# 脚本体检报告',
    '',
    `**结论：${verdict}（${score} 分）**`,
    '',
    `字数 ${chars}，按 ${CHARS_PER_SEC} 字/秒估算约 **${(estimated / 60).toFixed(1)} 分钟**${target ? `，目标 ${target} 分钟` : ''}。`,
    `开场钩子命中：${hooks.length ? hooks.join('、') : '无'}。`,
    '',
    '| 项目 | 判定 | 发现 | 改法 |',
    '|---|---|---|---|',
    rows,
    '',
    '> 评分是启发式自检，不替代真人审校；涉及功效、价格、资质的表述请联网核实并标注日期。',
  ].join('\n')
}

// ---------------------------------------------------------------------------
// 注册工具
// ---------------------------------------------------------------------------

export function apply(ctx) {
  const register = (def) => ctx.tools.register(defineTool(def))

  // 可选服务惰性绑定：缺失时对应工具优雅降级，不影响其余工具加载。
  let webSvc = null
  let subagentsSvc = null
  ctx.inject(['web'], (wctx) => { webSvc = wctx.web })
  ctx.inject(['subagents'], (sctx) => { subagentsSvc = sctx.subagents })

  register({
    name: 'expert_index',
    description: '直播运营专家团总索引。列出全部知识工具、脚本工具、联网工具和编组工具。提出直播、开播、大场、货盘、话术、场控、投流、复盘、合规需求时先调用本工具。',
    parameters: {},
    output: TEXT_OUTPUT,
    async execute() { return INDEX_TEXT },
  })

  register({
    name: 'expert_core',
    description: '加载直播运营核心纪律：七层漏斗、铁律、三个数（钱/人/时）、输出四要素。接到任何直播任务时先调用。',
    parameters: {},
    output: TEXT_OUTPUT,
    async execute() { return load('core.md') },
  })

  register({
    name: 'expert_foundation',
    description: '加载核心方法论全文：七层漏斗各层归因、指标定义与健康判断、角色协作纪律、自检清单。用于诊断漏斗问题和计算指标。',
    parameters: {},
    output: TEXT_OUTPUT,
    async execute() { return load('01-foundation.md') },
  })

  register({
    name: 'expert_roles',
    description: '加载 15 类直播角色手册。可按类别筛选：planning(策划内容3类) / stage(人货场4类) / traffic(流量4类) / support(支撑4类)。不传返回全部。',
    parameters: {
      category: { type: 'string', description: '可选筛选：planning / stage / traffic / support。不传返回全部。' },
    },
    output: TEXT_OUTPUT,
    async execute(args) {
      const roles = load('02-roles.md')
      const category = (args.category || '').toLowerCase()
      if (!category) return roles
      const marks = { planning: ['## A 组', '## B 组'], stage: ['## B 组', '## C 组'], traffic: ['## C 组', '## D 组'], support: ['## D 组', '## 角色协作规则'] }[category]
      if (!marks) return `未知类别「${category}」。可选：planning / stage / traffic / support。以下返回全部：\n\n${roles}`
      const start = roles.indexOf(marks[0])
      const end = roles.indexOf(marks[1], start + 1)
      return start === -1 || end === -1 ? roles : roles.slice(start, end)
    },
  })

  register({
    name: 'expert_sop',
    description: '加载 11 步标准作业流程、每步质量门、异常分支。可传 step（1-11）只取某一步。用于规划执行顺序、检查跳步。',
    parameters: {
      step: { type: 'number', description: '可选步骤号 1-11，只返回该步骤详情。不传返回完整 SOP。' },
    },
    output: TEXT_OUTPUT,
    async execute(args) {
      const sop = load('03-sop.md')
      if (args.step === undefined) return sop
      const step = Number(args.step)
      if (!Number.isInteger(step) || step < 1 || step > 11) return `步骤号须为 1-11 整数，收到：${args.step}。以下返回完整 SOP：\n\n${sop}`
      return sliceSection(sop, `## 第 ${step} 步：`)
    },
  })

  register({
    name: 'expert_templates',
    description: '加载可直接填写的输出模板。可传 name 只取某个模板，不传返回全部 10 套。输出方案/排品表/脚本/话术卡/场控表/投流计划/合规终检/复盘报告时必须调用。',
    parameters: {
      name: { type: 'string', description: '模板关键词：task / plan / goods / script / pitch / control / ads / compliance / review / private。不传返回全部。' },
    },
    output: TEXT_OUTPUT,
    async execute(args) {
      const templates = load('04-templates.md')
      const key = (args.name || '').toLowerCase()
      if (!key) return templates
      const alias = { task: '模板 1', plan: '模板 2', goods: '模板 3', script: '模板 4', pitch: '模板 5', control: '模板 6', ads: '模板 7', compliance: '模板 8', review: '模板 9', private: '模板 10' }[key]
      if (!alias) return `未知模板「${key}」。可选：task / plan / goods / script / pitch / control / ads / compliance / review / private。以下返回全部：\n\n${templates}`
      return sliceSection(templates, `## ${alias} `, '\n## 模板 ')
    },
  })

  register({
    name: 'expert_verify',
    description: '加载 10 道验收题与补强对照表。用于自检方案是否合格、验收产出质量。',
    parameters: {},
    output: TEXT_OUTPUT,
    async execute() { return load('06-verification.md') },
  })

  register({
    name: 'expert_reference',
    description: '加载 10 篇深度参考之一。编号 01 漏斗指标 / 02 货盘毛利 / 03 脚本话术 / 04 引流投流 / 05 合规 / 06 场控设备 / 07 私域 / 08 模板索引 / 09 专家团SOP / 10 联网检索反幻觉。传编号或留空看清单。',
    parameters: {
      id: { type: 'string', description: '两位编号 01–10；留空返回可用清单。' },
    },
    output: TEXT_OUTPUT,
    async execute(args) {
      const id = String(args.id || '').trim()
      if (!id) {
        return '# 可用参考文档\n\n' + Object.entries(REFERENCE_INDEX).map(([k, [, title]]) => `| ${k} | ${title} | 调用 \`expert_reference(id:"${k}")\` |`).join('\n').replace(/^/, '| 编号 | 主题 | 调用 |\n|---|---|---|\n')
      }
      const entry = REFERENCE_INDEX[id]
      if (!entry) return `未知编号「${id}」。可用编号：01–10。`
      return loadRef(entry[0])
    },
  })

  register({
    name: 'expert_roster',
    description: '加载 16 人直播专家团花名册（主理人+15 成员，分 4 组）。可传 id 查看某成员的人格设定（用于指派角色或自己扮演）。不传返回花名册。',
    parameters: {
      id: { type: 'string', description: '可选成员 id（如 live-team-lead / live-ads / live-compliance）。不传返回花名册。' },
    },
    output: TEXT_OUTPUT,
    async execute(args) {
      const id = (args.id || '').trim()
      if (id) {
        if (!/^live-[a-z-]+$/.test(id)) return `成员 id 格式应为 live-xxx，收到：${id}`
        return `# ${id} · 人格设定\n\n${loadRole(id)}`
      }
      const lines = ROSTER.map(([group, rid, name, duty]) => {
        if (!rid) return `\n### ${group}\n`
        return `- **${name}**（\`${rid}\`）：${duty}`
      })
      return ['# 直播运营专家团 · 16 人阵容', '', '由主理人统一对外，成员产出经主理人汇总。', ...lines, '', '> 用 `expert_delegate(role:"<id>")` 指派某成员执行任务；用 `expert_roster(id:"<id>")` 查看其人格设定。'].join('\n')
    },
  })

  register({
    name: 'expert_script_doctor',
    description: '脚本体检：检查开场钩子、广告法绝对化用语、长句、信息密度、行动号召，按 4.5 字/秒估算时长并给出 0-100 分与改法。传 script 文案，可选 target_minutes 目标时长。纯本地算法，不联网。',
    parameters: {
      script: { type: 'string', description: '要体检的口播脚本文案。' },
      target_minutes: { type: 'number', description: '可选目标时长（分钟），用于估算偏差。' },
    },
    output: TEXT_OUTPUT,
    async execute(args) { return scriptDoctor(args.script, args.target_minutes) },
  })

  register({
    name: 'expert_selfcheck',
    description: '插件结构自检：核对必备知识文件、参考文档、角色人格、模板是否齐全并报告体积。安装后或改动文件后调用。',
    parameters: {},
    output: TEXT_OUTPUT,
    async execute() {
      const must = ['data/core.md', 'data/01-foundation.md', 'data/02-roles.md', 'data/03-sop.md', 'data/04-templates.md', 'data/06-verification.md', 'package.json', 'index.js', 'cordis.patch.yml']
      const rows = must.map((f) => {
        const p = join(ROOT, f)
        const ok = existsSync(p)
        return `| ${f} | ${ok ? '✓' : '✗ 缺失'} | ${ok ? statSync(p).size + ' B' : '-'} |`
      })
      const refs = existsSync(REF_DIR) ? readdirSync(REF_DIR).filter((f) => f.endsWith('.md')) : []
      const roles = existsSync(ROLES_DIR) ? readdirSync(ROLES_DIR).filter((f) => f.endsWith('.txt')) : []
      const tpls = existsSync(TPL_EXTRA_DIR) ? readdirSync(TPL_EXTRA_DIR).filter((f) => f.endsWith('.md')) : []
      const missing = must.filter((f) => !existsSync(join(ROOT, f)))
      return [
        '# 插件结构自检',
        '',
        `**结论：${missing.length === 0 && refs.length === 10 && roles.length === 16 ? '齐全' : '有缺项，见下'}**`,
        '',
        '| 文件 | 状态 | 体积 |',
        '|---|---|---|',
        ...rows,
        '',
        `参考文档：${refs.length}/10 篇；角色人格：${roles.length}/16 个；扩展示例模板：${tpls.length}/4 套。`,
        missing.length ? `缺失必备文件：${missing.join('、')}` : '必备文件齐全。',
      ].join('\n')
    },
  })

  // ---- 联网工具：借宿主 web provider，不自造爬虫 ---------------------------

  register({
    name: 'expert_research',
    description: '联网关键词检索，返回来源与可信度提示。用于核实平台规则、投流政策、类目资质、广告法边界等时效信息。结果必须标注核实日期，不确定则标注待核实。需要宿主已启用联网 provider。',
    parameters: {
      query: { type: 'string', description: '检索关键词。' },
      max_results: { type: 'number', description: '返回条数，默认 5，上限 10。' },
      time_range: { type: 'string', description: '可选时间范围：day / week / month / year。' },
    },
    output: TEXT_OUTPUT,
    async execute(args, exec) {
      const query = String(args.query || '').trim()
      if (!query) return 'query 不能为空。'
      if (!webSvc) return '宿主未提供联网 provider（web 服务不可用），请启用联网后重试。'
      try {
        const request = { query, maxResults: Math.min(10, Math.max(1, Number(args.max_results) || 5)) }
        if (args.time_range) request.timeRange = args.time_range
        const result = await webSvc.search(request, exec?.signal)
        const sources = Array.isArray(result?.sources) ? result.sources : []
        if (!sources.length) return `检索「${query}」未返回来源。请换关键词或稍后重试。`
        const lines = sources.map((s, i) => `${i + 1}. [${s.title || s.url || '来源'}](${s.url || '#'})${s.publishedAt ? ` · ${s.publishedAt}` : ''}${s.snippet ? `\n   ${String(s.snippet).replace(/\s+/g, ' ').slice(0, 200)}` : ''}`)
        return ['# 联网检索结果', '', `关键词：${query}`, `核实日期：${new Date().toISOString().slice(0, 10)}`, '', ...lines, '', '> 来源为外部资料，仅作参考；以平台官方最新规则为准。'].join('\n')
      } catch (error) {
        return `检索失败：${error.message}。可稍后重试或换关键词。`
      }
    },
  })

  register({
    name: 'expert_fetch',
    description: '抓取指定网页正文，用于阅读平台规则或文章原文。传 url。返回正文摘要，需自行判断时效并标注核实日期。',
    parameters: {
      url: { type: 'string', description: '要抓取的 http(s) 网址。' },
    },
    output: TEXT_OUTPUT,
    async execute(args, exec) {
      const url = String(args.url || '').trim()
      if (!/^https?:\/\//.test(url)) return 'url 必须是 http(s) 网址。'
      if (!webSvc) return '宿主未提供联网 provider（web 服务不可用）。'
      try {
        const result = await webSvc.fetch({ url }, exec?.signal)
        const content = String(result?.content || result?.text || result?.markdown || '')
        if (!content) return `未抓取到「${url}」的正文。`
        return ['# 网页正文', '', `来源：${url}`, `抓取日期：${new Date().toISOString().slice(0, 10)}`, '', content.slice(0, 12000), '', '> 外部内容仅供参考，以官方最新规则为准。'].join('\n')
      } catch (error) {
        return `抓取失败：${error.message}。`
      }
    },
  })

  register({
    name: 'expert_trend',
    description: '热榜选题雷达：围绕指定类目关键词检索当下热点，生成 5 张选题卡（反常识解读/利益相关/身份代入/避坑清单/趋势判断）。需联网 provider。',
    parameters: {
      topic: { type: 'string', description: '关注的类目或主题关键词，如「女装 直播」。' },
    },
    output: TEXT_OUTPUT,
    async execute(args, exec) {
      const topic = String(args.topic || '').trim() || '直播电商'
      if (!webSvc) return '宿主未提供联网 provider（web 服务不可用）。'
      const queries = [`${topic} 热榜`, `${topic} 最新趋势`, `${topic} 避坑`]
      const hits = []
      for (const q of queries) {
        try {
          const r = await webSvc.search({ query: q, maxResults: 5 }, exec?.signal)
          for (const s of (Array.isArray(r?.sources) ? r.sources : [])) {
            hits.push({ title: s.title || '', url: s.url || '', snippet: String(s.snippet || '').replace(/\s+/g, ' ').slice(0, 120) })
          }
        } catch {
          // 单条查询失败不影响整体
        }
      }
      const uniq = [...new Map(hits.filter((h) => h.title).map((h) => [h.title, h])).values()].slice(0, 8)
      const angles = [
        ['反常识解读', `大家都说「${topic}」要这样做，其实有个前提被忽略了`],
        ['利益相关', `这样做「${topic}」，谁多赚了、谁多花了钱`],
        ['身份代入', `如果你是做「${topic}」的，这三条你一定遇到过`],
        ['避坑清单', `「${topic}」新手最容易踩的 5 个坑`],
        ['趋势判断', `从最近的信号看，「${topic}」接下来会怎么变`],
      ]
      const cards = angles.map(([a, t], i) => `### 选题卡 ${i + 1} · ${a}\n- 标题参考：${t}\n- 结构：钩子 3 秒 → 冲突/证据 → 结论 → 引导互动`)
      return ['# 热榜选题雷达', '', `主题：${topic}`, `生成日期：${new Date().toISOString().slice(0, 10)}`, '', '## 当前热点素材', ...(uniq.length ? uniq.map((h, i) => `${i + 1}. [${h.title}](${h.url})${h.snippet ? ` — ${h.snippet}` : ''}`) : ['（未取到热点素材，请检查联网 provider 或换关键词）']), '', '## 可拍选题卡', ...cards, '', '> 热点有时效，发布前请再次核实来源与平台规则。'].join('\n')
    },
  })

  // ---- 调度工具：启动一个专家子智能体 -------------------------------------

  register({
    name: 'expert_delegate',
    description: '启动一个子智能体，指派 16 人专家团中的某位成员执行任务。主理人用它在后台并行分配工作，成员结果以完成通知返回。需宿主已启用 subagent 能力。不等待结果，不要轮询。',
    parameters: {
      role: { type: 'string', description: '成员 id，如 live-team-lead / live-ads / live-compliance / live-data。' },
      task: { type: 'string', description: '派给该成员的具体任务，写清产出要求与验收标准。' },
      name: { type: 'string', description: '可选子智能体名字（1-32 小写字母数字连字符，字母开头，不能是 lead）。省略自动分配。' },
    },
    output: TEXT_OUTPUT,
    async execute(args, exec) {
      const role = String(args.role || '').trim()
      const task = String(args.task || '').trim()
      if (!/^live-[a-z-]+$/.test(role)) return 'role 须为 live-xxx 格式的成员 id。'
      if (!task) return 'task 不能为空，请写清任务与验收标准。'
      const parent = exec?.agent
      if (!parent) return '当前没有可派活的父智能体（exec.agent 为空），调度不可用。'
      if (!subagentsSvc) return '宿主未提供子智能体能力（subagents 服务不可用）。'
      const persona = loadRole(role)
      const prompt = `你现在扮演直播专家团的「${role}」成员。以下是你的人格设定，请严格遵循：\n\n${persona}\n\n---\n\n本次任务：\n${task}\n\n请按你人格设定中的输出格式产出，结论先行、可执行、不承诺结果、合规存疑即标注待核实。`
      try {
        const spec = {
          provider: 'spawn',
          label: `直播专家团/${role}`,
          prompt: [{ type: 'text', text: prompt }],
          parent,
          signal: exec.signal,
          delivery: 'parent',
        }
        if (args.name) spec.name = String(args.name)
        // agentPreset 只在宿主已注册对应 preset 时生效；未注册也不影响任务提示词。
        const started = await subagentsSvc.startActivation(spec)
        return `已启动子智能体 **${started.name}**（成员 ${role}）。它在后台执行，完成后会自动通知你；期间不要轮询，继续处理其他工作。`
      } catch (error) {
        return `调度失败：${error.message}。若宿主未启用 spawn 后端，可让主理人直接用 expert_roster(id) 读取人格后自行扮演。`
      }
    },
  })

  // ---- 16 个角色 preset：人格正文注入为 dsh-persona prefix ---------------
  // register 是异步的；用 IIFE 异步注册，单个失败不影响其他与核心功能。
  // 即使宿主未启用 preset，expert_roster / expert_delegate 仍可用人格。
  ctx.inject(['agentPresets'], (apctx) => {
    if (!apctx.agentPresets || typeof apctx.agentPresets.register !== 'function') return
    void (async () => {
      for (const [index, [id, label, desc]] of ROLE_PRESETS.entries()) {
        try {
          const prefix = loadRole(id)
          if (prefix.startsWith('【资料缺失】')) continue
          await apctx.agentPresets.register({
            id,
            name: label,
            description: desc,
            order: 100 + index,
            plugins: [
              {
                id: 'persona',
                name: '@deepseek-ai/dsh-persona',
                config: { prefix },
              },
            ],
          })
        } catch {
          // 重复注册或宿主未启用该包时静默跳过；核心功能不依赖 preset。
        }
      }
    })()
  })

  // ---- 常驻纪律 ------------------------------------------------------------

  ctx.inject(['systemPrompt'], (sctx) => {
    let dispose = null
    sctx.effect(() => {
      dispose = sctx.systemPrompt.section({
        name: 'live-ops-expert-team:core',
        order: 640,
        text: STANDING_DISCIPLINE,
      })
      return () => {
        if (dispose) dispose()
        dispose = null
      }
    }, 'live-ops-expert-team: standing discipline prompt')
  })
}
