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

/** 统一读取 UTF-8 文本文件，缺失时给出可诊断提示而不是崩溃。 */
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
function loadTpl(name) {
  return readText(join(TPL_EXTRA_DIR, name), `data/templates_extra/${name}`)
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

const INDEX_TEXT = `# 直播运营专家团 · 全能力超集

一个把直播运营专家团、短视频精细化运营与单视频情报分析工具化的插件。按需求调用工具，不要一次读全部。

## 一、知识与方法（按需加载）
| 工具 | 用途 | 何时调用 |
|---|---|---|
| \`expert_core\` | 直播核心纪律：七层漏斗/铁律/三个数/输出四要素 | 任何直播任务开始 |
| \`expert_foundation\` | 直播漏斗归因、指标定义与健康区间 | 诊断直播问题、算指标 |
| \`expert_roles\` | 15 类直播角色手册（按组筛选） | 需要某角色详细职责 |
| \`expert_sop\` | 11 步 SOP、质量门、异常分支 | 规划流程、检查跳步 |
| \`expert_templates\` | 14 套可填写模板（直播10 + 短视频4） | 要输出方案/表格/脚本/复盘 |
| \`expert_review_standard\` | 复盘交付标准（五阶段12节HTML模板+达标表+checklist） | 任何直播数据复盘任务，必须先加载 |
| \`expert_review_template\` | 复盘 HTML 可套用样板（标准模板的完整 HTML 骨架，含必收两指标与套用说明） | 生成新一场复盘时，复制此样板逐节替换为实际数据 |
| \`expert_verify\` | 10 道验收题 | 自检产出质量 |
| \`expert_reference\` | 12 篇深度参考（直播01-10 + 视频11-12） | 需要某主题完整方法论 |
| \`expert_roster\` | 17 人专家团花名册与人格（含抖音运营专家） | 组队、按角色分工 |
| \`expert_douyin_core\` | 抖音精细化运营方法论（3451/人群资产/流量结构/ROI/黄金标准等） | 短视频/本地生活诊断开始前 |
| \`expert_video_workflow\` | 单视频情报采集六件套与 5 步工作流 | 做一条视频的完整分析 |

## 二、工具化脚本（本地算法，不编造缺失数据）
| 工具 | 用途 | 何时调用 |
|---|---|---|
| \`expert_script_doctor\` | 脚本综合体检：黄金六秒+8类钩子+2113544七段+违禁词+长句+CTA+时长+评分 | 脚本定稿前、拆解对标 |
| \`expert_video_data\` | 抓公开分享页→解析→结构性比率诊断（不编造播放量） | 分析一条公开视频的互动数据 |
| \`expert_transcript\` | 解析视频链接与原始直链，给出逐字稿采集指引（不编造文本） | 需要口播文案时 |
| \`expert_scorecard\` | 视频六维评分卡（流量/吸引/互动/健康/文案/传播） | 视频综合定级 |
| \`expert_selfcheck\` | 插件结构自检：文件齐全性与体积 | 安装后、改动后 |

## 三、联网能力（借宿主 web provider）
| 工具 | 用途 | 何时调用 |
|---|---|---|
| \`expert_research\` | 关键词检索，带来源与核实日期 | 查平台规则/投流政策/时效信息 |
| \`expert_fetch\` | 抓取指定网页正文 | 需要读某篇文章/规则原文 |
| \`expert_trend\` | 热点选题雷达，生成 5 张选题卡 | 找选题、追热点 |

## 四、专家调度
| 工具 | 用途 | 何时调用 |
|---|---|---|
| \`expert_delegate\` | 启动一个子智能体，指派 17 人专家团中某成员执行任务 | 需要专家分工、并行产出 |

## 铁律
1. 漏斗优先：先定位哪一层漏水，再给方案。
2. 数据不造假：播放量/完播率/跳出率等公开接口拿不到的字段绝不编造，只用结构性比率。
3. 不承诺结果：不说必爆、保证 GMV。
4. 合规一票否决：资质/广告法/价格/AI 标识/低价洗流存疑即停，联网核实后继续。
5. 每条建议写清「谁 / 何时 / 做什么 / 怎么验收」。
6. 经营验证：分析顺序固定为 流量→人群→门店→商品→账号→经营，用经营数据收口。
7. 平台规则、投流政策、类目资质必须联网核实并标注核实日期；不确定标注「待核实」。
8. 接直播任务先问或先给三个数：预算、人力、时长。
9. 先判断任务类型，只调取需要的 1–2 个模块；不要一次读取全部资料。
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
  '11': ['11-video-metrics-caliber.md', '短视频数据口径与诊断标准'],
  '12': ['12-video-teardown-framework.md', '爆款视频对标拆解与仿写框架'],
}

// 模板别名：直播核心 10 套 + 短视频扩展 4 套
const TEMPLATE_ALIAS = {
  task: ['core', '模板 1'],
  plan: ['core', '模板 2'],
  goods: ['core', '模板 3'],
  script: ['core', '模板 4'],
  pitch: ['core', '模板 5'],
  control: ['core', '模板 6'],
  ads: ['core', '模板 7'],
  compliance: ['core', '模板 8'],
  review: ['core', '模板 9'],
  private: ['core', '模板 10'],
  teardown: ['extra', '视频拆解报告.md'],
  copy: ['extra', '仿写脚本模板.md'],
  topics: ['extra', '选题卡模板.md'],
  reviewvideo: ['extra', '运营复盘模板.md'],
}

const ROSTER = [
  ['lead', 'live-team-lead', '总控·主理人', '首席运营官：接需求、问三个数、拆 SOP、调度全员、把质量门'],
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
  ['', 'live-data', '数据', '实时盯盘、七层漏斗、复盘定位到分钟'],
  ['', 'live-douyin-expert', '短视频运营', '3451/人群资产/流量结构/ROI生死线/视频情报交叉诊断'],
  ['支撑 D', '', '', ''],
  ['', 'live-convert', '转化', '三因分析法（没听懂/不信/不划算）'],
  ['', 'live-device', '设备', '声卡/网络/备份、故障 30 秒恢复'],
  ['', 'live-compliance', '合规', '广告法/新规/AI 标识、终检一票否决'],
  ['', 'live-supply', '供应', '库存、发货时效、售后、退货率控制'],
]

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
  ['live-douyin-expert', '短视频运营', '3451/人群资产/流量结构/ROI生死线/视频情报交叉诊断'],
  ['live-convert', '直播转化', '三因分析法（没听懂/不信/不划算）'],
  ['live-device', '直播设备', '声卡/网络/备份、故障 30 秒恢复'],
  ['live-compliance', '直播合规', '广告法/新规/AI 标识、终检一票否决'],
  ['live-supply', '直播供应', '库存、发货时效、售后、退货率控制'],
]

const STANDING_DISCIPLINE = `# 直播运营专家团 · 作业纪律（全能力超集）

遇到直播、短视频、开播、大场、货盘、话术、场控、投流、视频情报、复盘、合规类任务时，先调用 \`expert_index\` 了解可用能力，再按需调取 1–2 个模块，不要凭记忆输出方法论。

硬规则：
1. 漏斗优先——任何「效果不好」先拆七层漏斗定位到具体层，禁止跳过诊断直接开药方。
2. 数据不造假——播放量/完播率/2s跳出/5s完播/推荐流占比等公开接口拿不到的字段绝不编造；只用结构性比率（分享·收藏·评论 除以点赞）做诊断。
3. 不承诺结果——不说必爆、保证 GMV、一定出单；只能说「按此执行，目标 X，需盯 Y 指标」。
4. 合规一票否决——资质、广告法用语、价格标示、AI 内容标识、低价洗流存疑即停，联网核实后继续。
5. 可执行四要素——每条建议写清「谁 / 何时 / 做什么 / 怎么验收」。
6. 经营验证——分析顺序固定为 流量→人群→门店→商品→账号→经营，用经营数据收口；直播间的问题常在直播间外。
7. 联网核实——平台规则、投流政策、类目资质必须联网查证并标注核实日期；不确定标注「待核实」。
8. 结论先行、表格优先；先判断任务类型，只调取需要的 1–2 个工具。
9. 多人协作时由主理人（live-team-lead）统一对外，成员产出经主理人汇总，成员之间不直连。

接任何直播任务先给出或问出三个数：投多少（预算）、几个人（人力）、播多久（时长）。

## 复盘任务强制模板（用户已固化为交付标准）
凡「直播数据复盘 / 复盘这场直播 / 分析直播数据」类任务，必须：
1. 先调用 \`expert_review_standard\` 加载交付标准，严格按其中「五阶段递进 12 节 + 第02节达标对照表 + 目录版 HTML 配色骨架」执行；不得自由发挥结构或换配色。
2. 第 02 节达标判定只认「近7天本账号中位数」基线，无基线/无数据一律标注、绝不编造阈值。
3. 交付后按标准 checklist 逐项校验并登记作品库。
`

// ---------------------------------------------------------------------------
// 脚本体检算法（合并增强版）：
// 直播侧——违禁词/敏感词/长句/CTA/填充词/时长/评分；
// 视频侧——黄金六秒 + 8 类钩子 + 2113544 七段完整度。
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
  { name: '悬念', re: /想知道|结果|后来|的秘密|原因是/ },
  { name: '身份', re: /如果你是|做.{0,4}的|宝妈|上班族|老板|新手|本地人/ },
  { name: '场景', re: /早上|晚上|通勤|家里|店里|路上|下班/ },
]
const CTA_RE = /关注|点赞|收藏|评论|进群|私信|下单|购买|加入|领取|预约|转发|扣1|打1/
const SEGMENTS_2113544 = [
  ['2 秒钩子', /钩子|开头|第一句|前三秒|3秒|开场/],
  ['1 痛点', /痛点|问题|困扰|难受|麻烦|踩坑/],
  ['1 方案', /方案|方法|解决|做法|步骤|教你/],
  ['3 卖点', /卖点|优势|特点|好处|亮点|功能/],
  ['5 信任', /信任|证据|实测|案例|数据|认证|资质|口碑/],
  ['4 互动', /互动|评论|点赞|收藏|关注|扣1|评论区/],
  ['4 转化', /转化|下单|购买|链接|团购|私信|领取|预约/],
]

/** 脚本综合体检：合并直播脚本评分与短视频脚本结构检查。 */
function scriptDoctor(script, targetMinutes) {
  const text = String(script || '').trim()
  if (!text) return '脚本为空，无法体检。请提供要检查的口播文案。'

  const findings = []
  let score = 100
  const chars = text.replace(/\s/g, '').length
  const estimated = chars / CHARS_PER_SEC
  const target = Number(targetMinutes) > 0 ? Number(targetMinutes) : 0
  const firstLine = text.split('\n')[0].slice(0, 120)
  const first6 = text.replace(/\s/g, '').slice(0, 27) // 黄金六秒约 27 字

  // 1) 钩子：用扩展后的 8 类，开场首句与黄金六秒都看
  const hooks = HOOK_PATTERNS.filter((p) => p.re.test(firstLine)).map((p) => p.name)
  const first6Hits = HOOK_PATTERNS.filter((p) => p.re.test(first6)).map((p) => p.name)
  if (hooks.length === 0) {
    score -= 25
    findings.push(['钩子', '扣 25', '开场首句没有命中任何钩子类型（问句/数字/冲突/亲历/利益/悬念/身份/场景）', '把首句改成钩子之一，前 2 秒抛出'])
  }

  // 2) 违禁词 / 敏感词
  const banned = BANNED_TERMS.filter((w) => text.includes(w))
  if (banned.length) {
    score -= 20
    findings.push(['违禁词', '扣 20', `命中绝对化/违规词：${banned.join('、')}`, '删除或改为可验证的客观描述；存疑词联网核实'])
  } else {
    const soft = SOFT_TERMS.filter((w) => text.includes(w))
    if (soft.length) findings.push(['敏感词', '提示', `出现需斟酌的强调词：${soft.join('、')}`, '尽量换成事实、数据或场景'])
  }

  // 3) 长句
  const sentences = text.split(/[。！？!?\n]/).map((s) => s.trim()).filter(Boolean)
  const longSentences = sentences.filter((s) => s.replace(/\s/g, '').length > 30)
  if (longSentences.length) {
    score -= 8
    findings.push(['长句', '扣 8', `${longSentences.length} 句超过 30 字，最长 ${Math.max(...longSentences.map((s) => s.length))} 字`, '长句拆短，一句一个意思，便于口播与留人'])
  }

  // 4) CTA
  if (!CTA_RE.test(text)) {
    score -= 10
    findings.push(['行动号召', '扣 10', '未检测到关注/点赞/下单等 CTA', '每 5 分钟循环至少安排一次明确 CTA'])
  }

  // 5) 填充词
  const filler = FILLER_TERMS.filter((w) => text.includes(w))
  if (filler.length) {
    score -= 5
    findings.push(['填充词', '扣 5', `出现口头填充：${filler.join('、')}`, '删掉填充词，提高信息密度'])
  }

  // 6) 时长偏差
  if (target > 0) {
    const actual = estimated / 60
    if (Math.abs(actual - target) > target * 0.15) {
      score -= 5
      findings.push(['时长', '扣 5', `按 ${CHARS_PER_SEC} 字/秒估算约 ${actual.toFixed(1)} 分钟，目标 ${target} 分钟`, '按目标时长增删内容，或调整语速假设'])
    }
  }

  score = Math.max(0, Math.min(100, score))
  const verdict = score >= 85 ? '可直接拍' : score >= 70 ? '小幅修改后可拍' : score >= 50 ? '建议重写关键段落' : '结构性重写'

  // 7) 2113544 七段结构完整度
  const segRows = []
  let missing = 0
  for (const [segName, re] of SEGMENTS_2113544) {
    const ok = segName === '2 秒钩子' ? first6Hits.length > 0 || hooks.length > 0 : re.test(text)
    if (!ok) missing++
    segRows.push(`| ${segName} | ${ok ? '✓' : '⚠️ 缺失'} | ${ok ? '-' : '按 2113544 补上这一段'} |`)
  }

  const rows = findings.length
    ? findings.map((f) => `| ${f[0]} | ${f[1]} | ${f[2]} | ${f[3]} |`).join('\n')
    : '| 全部 | 通过 | 未发现明显问题 | 保持 |'

  return [
    '# 脚本综合体检报告',
    '',
    `**结论：${verdict}（${score} 分）**`,
    '',
    `字数 ${chars}，按 ${CHARS_PER_SEC} 字/秒估算约 **${(estimated / 60).toFixed(1)} 分钟**${target ? `，目标 ${target} 分钟` : ''}。`,
    `开场六秒（约 27 字）：${first6}`,
    `钩子命中：${hooks.length ? hooks.join('、') : '无'}。`,
    '',
    '## 一、扣分项与改法',
    '| 项目 | 判定 | 发现 | 改法 |',
    '|---|---|---|---|',
    rows,
    '',
    `## 二、2113544 结构完整度（${missing === 0 ? '七段齐全' : `缺 ${missing} 段`}）`,
    '| 结构段 | 是否检测到 | 建议 |',
    '|---|---|---|',
    ...segRows,
    '',
    '> 评分与结构检测是启发式自检，不替代真人审校；涉及功效、价格、资质的表述请联网核实并标注日期。钩子与分段基于关键词，最终以实际镜头与口播为准。',
  ].join('\n')
}

// ---------------------------------------------------------------------------
// 视频情报：结构性比率诊断（原创实现，不编造分母缺失的指标）
// ---------------------------------------------------------------------------

const MAG_W = [
  [100000, 'S', '百万级爆款素材'],
  [10000, 'A', '万赞优质内容'],
  [3000, 'B', '中量级有效内容'],
  [500, 'C', '初级内容'],
  [0, 'D', '冷启动内容'],
]
const RATIO_BENCH = {
  share: { good: 33, warn: 15, label: '分享/点赞', meaning: '低于达标线说明缺少社交货币，内容不易被转发' },
  collect: { good: 33, warn: 12, label: '收藏/点赞', meaning: '低于达标线说明卖点未清单化、缺少可留存的价值' },
  comment: { good: 15, warn: 5, label: '评论/点赞', meaning: '低于达标线说明缺少互动引导与讨论空间' },
}

function pickMagnitude(n) {
  for (const [threshold, level, desc] of MAG_W) {
    if (n >= threshold) return { level, desc }
  }
  return { level: 'D', desc: '冷启动内容' }
}
function pct(n, d) {
  return d > 0 ? +(n / d * 100).toFixed(1) : null
}
function judgeRatio(value, bench) {
  if (value === null) return '无法计算（分母缺失）'
  if (value >= bench.good) return '优秀'
  if (value >= bench.warn) return '达标'
  return '偏低'
}

/** 从公开互动数计算结构性比率：以点赞为基数消掉缺失的播放量。 */
function computeStructural(stats) {
  const digg = Number(stats.digg_count || 0)
  const share = Number(stats.share_count || 0)
  const collect = Number(stats.collect_count || 0)
  const comment = Number(stats.comment_count || 0)
  const followers = Number(stats.follower_count || 0)
  const ratios = {
    share: pct(share, digg),
    collect: pct(collect, digg),
    comment: pct(comment, digg),
  }
  const mag = pickMagnitude(digg)
  const diggFollower = followers > 0 ? +(digg / followers).toFixed(2) : null
  const lines = []
  lines.push('| 指标 | 数值 | 判定 | 说明 |')
  lines.push('|---|---|---|---|')
  for (const key of ['share', 'collect', 'comment']) {
    const bench = RATIO_BENCH[key]
    const v = ratios[key]
    lines.push(`| ${bench.label} | ${v === null ? '-' : v + '%'} | ${judgeRatio(v, bench)} | 优秀≥${bench.good}% / 达标≥${bench.warn}% |`)
  }
  lines.push(`| 点赞量级 | ${digg}（${mag.level}） | ${mag.desc} | S≥10万 / A≥1万 / B≥3千 / C≥500 |`)
  lines.push(`| 点赞粉丝比 | ${diggFollower === null ? '未公开粉丝数' : diggFollower} | ${diggFollower === null ? '-' : diggFollower >= 1 ? '吃推荐流破圈' : diggFollower >= 0.3 ? '正常' : '标签可能漂移'} | ≥1 说明内容跑出了粉丝池 |`)
  const advice = []
  if (judgeRatio(ratios.collect, RATIO_BENCH.collect) === '偏低') advice.push('收藏偏低：把卖点/步骤清单化，给用户「先存后看」的理由')
  if (judgeRatio(ratios.share, RATIO_BENCH.share) === '偏低') advice.push('分享偏低：加入可转述的观点或社交货币，让转发有面子')
  if (judgeRatio(ratios.comment, RATIO_BENCH.comment) === '偏低') advice.push('评论偏低：结尾抛具体问题、留争议点，别只喊「评论区见」')
  if (advice.length === 0) advice.push('三项结构比率均达线，优先放大流量而非改结构')
  return { lines: lines.join('\n'), advice }
}

/** 从分享页内嵌数据里抽取视频条目；失败返回可诊断的原因。 */
function parseRouterData(html) {
  if (!html || typeof html !== 'string') return { error: '未取得页面内容' }
  const m = html.match(/window\._ROUTER_DATA\s*=\s*([\s\S]*?)<\/script>/)
  if (!m) return { error: '页面中未找到可解析的作品数据（可能非公开作品或页面结构已变化）' }
  let data
  try {
    data = JSON.parse(m[1].trim().replace(/;$/, ''))
  } catch {
    return { error: '作品数据不是合法 JSON，可能是页面结构已变化' }
  }
  const item = data?.loaderData?.['video_(id)/page']?.videoInfoRes?.item_list?.[0]
    || data?.loaderData?.videoInfoRes?.item_list?.[0]
    || data?.videoInfoRes?.item_list?.[0]
  if (!item) return { error: '作品中未找到 item_list 条目（可能已删除或非公开）' }
  return { item }
}

/** 统一字段：把平台原始对象压成稳定结构，不臆造缺失字段。 */
function normalizeItem(item) {
  const s = item.statistics || {}
  const a = item.author || {}
  const v = item.video || {}
  const play = Array.isArray(v.play_addr?.url_list) ? v.play_addr.url_list : []
  const rawUrl = play[0] || ''
  const cleanUrl = rawUrl.replace('playwm', 'play') // 原始直链签名约一天有效
  const topics = Array.isArray(item.text_extra)
    ? item.text_extra.map((t) => t.hashtag_name).filter(Boolean)
    : []
  return {
    id: String(item.aweme_id || ''),
    desc: String(item.desc || ''),
    statistics: {
      digg_count: s.digg_count ?? null,
      comment_count: s.comment_count ?? null,
      collect_count: s.collect_count ?? null,
      share_count: s.share_count ?? null,
      total_interaction: s.total_interaction ?? null,
      follower_count: a.follower_count ?? null,
    },
    author: {
      nickname: a.nickname || '',
      sec_uid: a.sec_uid || '',
      follower_count: a.follower_count ?? null,
      aweme_count: a.aweme_count ?? null,
    },
    media: {
      duration: v.duration || null,
      width: v.width || null,
      height: v.height || null,
      cover: v.cover?.url_list?.[0] || '',
      raw_url: cleanUrl,
    },
    music: item.music?.title || '',
    topics,
  }
}

/** 从各种输入形态里抽出作品 ID：纯数字 / 分享口令里的链接 / 长短链。 */
function extractAwemeId(input) {
  const s = String(input || '').trim()
  if (/^\d{6,}$/.test(s)) return s
  const urlMatch = s.match(/https?:\/\/[^\s，,。]+/)
  if (!urlMatch) return null
  const url = urlMatch[0]
  const long = url.match(/\/(?:video|note|slides)\/(\d+)/) || url.match(/[?&]modal_id=(\d+)/) || url.match(/[?&]vid=(\d+)/)
  return long ? long[1] : null
}

/** 六维评分卡。 */
function scorecard(args) {
  const dims = [
    ['流量规模', 15, 'traffic'],
    ['内容吸引力', 25, 'attraction'],
    ['互动质量', 20, 'interaction'],
    ['流量健康', 15, 'health'],
    ['文案结构', 15, 'copy'],
    ['传播潜力', 10, 'spread'],
  ]
  let total = 0
  const lines = ['# 视频六维评分卡', '', '| 维度 | 满分 | 得分 |', '|---|---|---|']
  for (const [name, full, key] of dims) {
    const raw = Number(args[key])
    const v = Number.isFinite(raw) ? Math.max(0, Math.min(full, raw)) : 0
    total += v
    lines.push(`| ${name} | ${full} | ${v} |`)
  }
  const verdict = total >= 90 ? '优秀' : total >= 75 ? '良好' : total >= 60 ? '及格' : '待改进'
  lines.push('', `**总分：${total} / 100 · ${verdict}**`)
  lines.push('', '> 打分依据来自可验证的数据与结构检查；公开数据缺分母时不要臆造，参考 expert_reference(11) 的结构性比率。')
  return lines.join('\n')
}

// ---------------------------------------------------------------------------
// 注册工具
// ---------------------------------------------------------------------------

export function apply(ctx) {
  const register = (def) => ctx.tools.register(defineTool(def))

  // 宿主 web.fetch 返回 WebFetchResult：{ statusCode, body:{kind,content}, truncated }
  // 正文在 body.content；同时兼容直接给 content/text/markdown 的 provider。
  const fetchText = (r) => String(r?.body?.content ?? r?.content ?? r?.text ?? r?.markdown ?? '')

  // 可选服务惰性绑定：缺失时对应工具优雅降级，不影响其余工具加载。
  let webSvc = null
  let subagentsSvc = null
  ctx.inject(['web'], (wctx) => { webSvc = wctx.web })
  ctx.inject(['subagents'], (sctx) => { subagentsSvc = sctx.subagents })

  // ---- 知识与方法 ----------------------------------------------------------

  register({
    name: 'expert_index',
    description: '直播运营专家团全能力超集总索引。列出全部知识工具、脚本工具、联网工具、视频情报工具和编组工具。提出直播、短视频、开播、大场、货盘、话术、场控、投流、视频情报、复盘、合规需求时先调用本工具。',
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
    description: '加载可填写模板共 14 套：直播核心 10 套（task/plan/goods/script/pitch/control/ads/compliance/review/private）+ 短视频扩展 4 套（teardown 视频拆解/copy 仿写脚本/topics 选题卡/reviewvideo 运营复盘）。传 name 取单个，不传返回清单。',
    parameters: {
      name: { type: 'string', description: '模板关键词：task / plan / goods / script / pitch / control / ads / compliance / review / private / teardown / copy / topics / reviewvideo。不传返回全部。' },
    },
    output: TEXT_OUTPUT,
    async execute(args) {
      const key = String(args.name || '').trim().toLowerCase()
      if (!key) {
        return [
          '# 可用模板',
          '',
          '## 直播核心（10 套）',
          ...Object.entries(TEMPLATE_ALIAS).filter(([, v]) => v[0] === 'core').map(([k, v]) => `- ${k} → ${v[1]}`),
          '',
          '## 短视频扩展（4 套）',
          ...Object.entries(TEMPLATE_ALIAS).filter(([, v]) => v[0] === 'extra').map(([k, v]) => `- ${k} → ${v[1]}`),
          '',
          '> 调用 expert_templates(name:"<关键词>") 取单个。',
        ].join('\n')
      }
      const entry = TEMPLATE_ALIAS[key]
      if (!entry) return `未知模板「${key}」。可选：${Object.keys(TEMPLATE_ALIAS).join(' / ')}。`
      if (entry[0] === 'core') return sliceSection(load('04-templates.md'), `## ${entry[1]} `, '\n## 模板 ')
      return loadTpl(entry[1])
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
    name: 'expert_review_standard',
    description: '加载直播数据复盘的统一交付标准：五阶段递进12节HTML模板骨架、第02节达标对照表（浅层数据+成交数据+官方考核指标）、判定口径、作业纪律与每场执行checklist。任何直播数据复盘任务必须先调用本工具，按此标准交付，保证跨场次结构一致。',
    parameters: {},
    output: TEXT_OUTPUT,
    async execute() { return load('review-standard.md') },
  })

  register({
    name: 'expert_review_template',
    description: '加载直播复盘 HTML 可套用样板：一份五阶段递进12节、目录版配色骨架的完整 HTML 模板（文件头含套用说明与必收两指标提示）。生成新一场复盘时，先加载本样板，复制为 复盘_YYYYMMDD_完整直播复盘.html，再逐节把示例数据替换为本场数据。应与 expert_review_standard 配合使用。',
    parameters: {},
    output: TEXT_OUTPUT,
    async execute() { return load('review-sample.html') },
  })

  register({
    name: 'expert_reference',
    description: '加载 12 篇深度参考之一。直播：01漏斗指标/02货盘毛利/03脚本话术/04引流投流/05合规/06场控设备/07私域/08模板索引/09专家团SOP/10联网检索反幻觉；短视频：11视频数据口径/12爆款对标拆解。传编号或留空看清单。',
    parameters: {
      id: { type: 'string', description: '编号 01–12；留空返回可用清单。' },
    },
    output: TEXT_OUTPUT,
    async execute(args) {
      const id = String(args.id || '').trim()
      if (!id) {
        return '# 可用参考文档\n\n| 编号 | 主题 | 调用 |\n|---|---|---|\n' + Object.entries(REFERENCE_INDEX).map(([k, [, title]]) => `| ${k} | ${title} | \`expert_reference(id:"${k}")\` |`).join('\n')
      }
      const entry = REFERENCE_INDEX[id]
      if (!entry) return `未知编号「${id}」。可用编号：01–12。`
      return loadRef(entry[0])
    },
  })

  register({
    name: 'expert_roster',
    description: '加载 17 人专家团花名册（主理人+15 直播成员+1 短视频运营专家，分 4 组）。可传 id 查看某成员的人格设定（用于指派角色或自己扮演）。不传返回花名册。',
    parameters: {
      id: { type: 'string', description: '可选成员 id（如 live-team-lead / live-ads / live-douyin-expert / live-compliance）。不传返回花名册。' },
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
      return ['# 直播运营专家团 · 17 人阵容', '', '由主理人统一对外，成员产出经主理人汇总。', ...lines, '', '> 用 `expert_delegate(role:"<id>")` 指派某成员执行任务；用 `expert_roster(id:"<id>")` 查看其人格设定。'].join('\n')
    },
  })

  register({
    name: 'expert_douyin_core',
    description: '加载抖音精细化运营核心方法论全文：3451框架、5A6C/4L人群资产、M1-M3流量结构、成交效率与ROI生死线、洗人群、数据分析顺序、黄金数据标准、黄金六秒与2113544、7天养号、直播打法、经营分、职人马场与矩阵、算法原理、不可能三角。短视频/本地生活团购诊断或规划开始前先调用。',
    parameters: {},
    output: TEXT_OUTPUT,
    async execute() { return load('douyin-method.md') },
  })

  register({
    name: 'expert_video_workflow',
    description: '加载单视频情报采集六件套与 5 步标准工作流：抓公开数据→接入后台全量数据→结构性比率诊断→对标拆解与仿写→综合分析。做一条视频的完整分析时先调用。',
    parameters: {},
    output: TEXT_OUTPUT,
    async execute() { return load('video-workflow.md') },
  })

  // ---- 工具化脚本 ----------------------------------------------------------

  register({
    name: 'expert_script_doctor',
    description: '脚本综合体检（合并增强版）：检测黄金六秒与8类钩子、2113544七段结构完整度，同时扫描广告法绝对化用语、敏感词、长句、信息密度、行动号召与填充词，按 4.5 字/秒估算时长并给出 0-100 分与逐项改法。传 script 文案，可选 target_minutes 目标时长。纯本地算法，不联网。',
    parameters: {
      script: { type: 'string', description: '要体检的口播脚本文案。' },
      target_minutes: { type: 'number', description: '可选目标时长（分钟），用于估算偏差。' },
    },
    output: TEXT_OUTPUT,
    async execute(args) { return scriptDoctor(args.script, args.target_minutes) },
  })

  register({
    name: 'expert_video_data',
    description: '抓一条公开视频的分享页并解析互动数据，输出数据卡与结构性比率诊断。只报告接口真实返回的字段；播放量等公开拿不到的字段绝不编造。退出原因会明确告知（输入无法识别 / 非公开 / 页面结构变化）。',
    parameters: {
      input: { type: 'string', description: '作品链接（长链/短链）或纯数字作品 ID，也支持含链接的分享口令。' },
    },
    output: TEXT_OUTPUT,
    async execute(args, exec) {
      const raw = String(args.input || '').trim()
      if (!raw) return '请提供作品链接或数字 ID。'
      const id = extractAwemeId(raw)
      if (!id) return '无法从输入中识别作品 ID：请传 16–20 位数字 ID，或包含 /video/数字 / /note/数字 的完整链接。'
      if (!webSvc) return '宿主未提供联网 provider（web 服务不可用），无法抓取公开数据。'
      const url = `https://www.iesdouyin.com/share/video/${id}/`
      let text = ''
      try {
        const result = await webSvc.fetch({ url }, exec?.signal)
        text = fetchText(result)
      } catch (error) {
        return `网络抓取失败：${error.message}。可稍后重试；作品可能非公开或链接已失效。`
      }
      const parsed = parseRouterData(text)
      if (parsed.error) return `数据解析失败：${parsed.error}。请确认作品公开且链接有效。`
      const item = normalizeItem(parsed.item)
      const structural = computeStructural(item.statistics)
      const lines = [
        '# 单视频公开数据卡',
        '',
        `作品 ID：${item.id}`,
        `作者：@${item.author.nickname || '未知'}`,
        `发布描述：${item.desc || '（无描述）'}`,
        item.topics.length ? `话题：${item.topics.map((t) => '#' + t).join(' ')}` : '',
        item.music ? `配乐：${item.music}` : '',
        '',
        '## 一、公开可得数据',
        '| 字段 | 数值 |',
        '|---|---|',
        `| 点赞 | ${item.statistics.digg_count ?? '未公开'} |`,
        `| 评论 | ${item.statistics.comment_count ?? '未公开'} |`,
        `| 收藏 | ${item.statistics.collect_count ?? '未公开'} |`,
        `| 分享 | ${item.statistics.share_count ?? '未公开'} |`,
        `| 总互动 | ${item.statistics.total_interaction ?? '未公开'} |`,
        `| 时长 | ${item.media.duration ? (item.media.duration / 1000).toFixed(0) + ' 秒' : '未公开'} |`,
        `| 画幅 | ${item.media.width && item.media.height ? item.media.width + '×' + item.media.height : '未公开'} |`,
        '',
        '> 播放量、完播率、2s 跳出、5s 完播、推荐流占比等字段公开接口不返回（或恒为 0），此处不列、不猜。',
        '',
        '## 二、结构性比率诊断（以点赞为基数）',
        structural.lines,
        '',
        '## 三、可执行建议',
        ...structural.advice.map((a, i) => `${i + 1}. ${a}`),
        '',
        item.media.raw_url ? `## 四、原始直链\n${item.media.raw_url}\n\n> 直链签名约一天有效，失效请重新抓取。` : '',
        `抓取日期：${new Date().toISOString().slice(0, 10)}`,
      ].filter((x) => x !== '')
      return lines.join('\n')
    },
  })

  register({
    name: 'expert_transcript',
    description: '解析视频链接、获取原始直链，并给出把口播转成逐字稿的可操作指引。本插件不内置语音识别，绝不会凭空生成逐字稿；拿不到文本时会如实说明。',
    parameters: {
      input: { type: 'string', description: '作品链接或数字 ID。' },
    },
    output: TEXT_OUTPUT,
    async execute(args, exec) {
      const raw = String(args.input || '').trim()
      const id = extractAwemeId(raw)
      if (!id) return '无法从输入中识别作品 ID，请传完整链接或数字 ID。'
      let rawUrl = '（未取得）'
      if (webSvc) {
        try {
          const r = await webSvc.fetch({ url: `https://www.iesdouyin.com/share/video/${id}/` }, exec?.signal)
          const parsed = parseRouterData(fetchText(r))
          if (!parsed.error) rawUrl = normalizeItem(parsed.item).media.raw_url || '（该作品未返回可下载直链）'
        } catch {
          // 直链失败不影响下面的采集指引
        }
      }
      return [
        '# 口播逐字稿采集指引',
        '',
        `作品 ID：${id}`,
        `原始直链：${rawUrl}`,
        '',
        '## 可操作步骤',
        '1. 用直链下载音视频（直链签名约一天有效，失效请重新解析）。',
        '2. 抽成单声道 16kHz 音频：`ffmpeg -i 输入 -vn -ac 1 -ar 16000 -f wav 输出.wav`。',
        '3. 用本地或云端语音识别转写中文，开启 VAD 与标点；输出 txt / srt / json 三种格式便于对照。',
        '4. 纯音乐或图文幻灯片没有口播时无文本属正常，不要强填。',
        '5. 拿到逐字稿后，用 expert_script_doctor 做黄金六秒与 2113544 结构体检，用 expert_reference(12) 做对标拆解。',
        '',
        '> 本插件不内置语音识别模型，也不会编造逐字稿；以上为可执行采集路径。',
      ].join('\n')
    },
  })

  register({
    name: 'expert_scorecard',
    description: '六维综合评分卡：按流量规模(15)/内容吸引力(25)/互动质量(20)/流量健康(15)/文案结构(15)/传播潜力(10)打分并定级。各维传 0 到该维满分的数值；缺失传 0 并在说明中标注。',
    parameters: {
      traffic: { type: 'number', description: '流量规模 0–15。' },
      attraction: { type: 'number', description: '内容吸引力 0–25。' },
      interaction: { type: 'number', description: '互动质量 0–20。' },
      health: { type: 'number', description: '流量健康 0–15。' },
      copy: { type: 'number', description: '文案结构 0–15。' },
      spread: { type: 'number', description: '传播潜力 0–10。' },
    },
    output: TEXT_OUTPUT,
    async execute(args) { return scorecard(args) },
  })

  register({
    name: 'expert_selfcheck',
    description: '插件结构自检：核对必备知识文件、参考文档（12篇）、角色人格（17个）、模板（14套）与视频情报文件是否齐全并报告体积。安装后或改动文件后调用。',
    parameters: {},
    output: TEXT_OUTPUT,
    async execute() {
      const must = [
        'data/core.md', 'data/01-foundation.md', 'data/02-roles.md', 'data/03-sop.md',
        'data/04-templates.md', 'data/06-verification.md', 'data/douyin-method.md', 'data/video-workflow.md',
        'data/review-standard.md', 'data/review-sample.html',
        'package.json', 'index.js', 'cordis.patch.yml',
      ]
      const rows = must.map((f) => {
        const p = join(ROOT, f)
        const ok = existsSync(p)
        return `| ${f} | ${ok ? '✓' : '✗ 缺失'} | ${ok ? statSync(p).size + ' B' : '-'} |`
      })
      const refs = existsSync(REF_DIR) ? readdirSync(REF_DIR).filter((f) => f.endsWith('.md')) : []
      const roles = existsSync(ROLES_DIR) ? readdirSync(ROLES_DIR).filter((f) => f.endsWith('.txt')) : []
      const tpls = existsSync(TPL_EXTRA_DIR) ? readdirSync(TPL_EXTRA_DIR).filter((f) => f.endsWith('.md')) : []
      const missing = must.filter((f) => !existsSync(join(ROOT, f)))
      const ok = missing.length === 0 && refs.length === 12 && roles.length === 17 && tpls.length === 8
      return [
        '# 插件结构自检',
        '',
        `**结论：${ok ? '齐全' : '有缺项，见下'}**`,
        '',
        '| 文件 | 状态 | 体积 |',
        '|---|---|---|',
        ...rows,
        '',
        `参考文档：${refs.length}/12 篇（直播10+视频2）；角色人格：${roles.length}/17 个（直播16+短视频1）；扩展模板：${tpls.length}/8 套（直播4+视频4）。`,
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
        const content = fetchText(result)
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
      topic: { type: 'string', description: '关注的类目或主题关键词，如「女装 直播」或「餐饮 团购」。' },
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
      const cards = angles.map(([a, t], i) => `### 选题卡 ${i + 1} · ${a}\n- 标题参考：${t}\n- 结构：黄金六秒钩子 → 冲突/证据 → 结论 → 引导互动`)
      return ['# 热榜选题雷达', '', `主题：${topic}`, `生成日期：${new Date().toISOString().slice(0, 10)}`, '', '## 当前热点素材', ...(uniq.length ? uniq.map((h, i) => `${i + 1}. [${h.title}](${h.url})${h.snippet ? ` — ${h.snippet}` : ''}`) : ['（未取到热点素材，请检查联网 provider 或换关键词）']), '', '## 可拍选题卡', ...cards, '', '> 热点有时效，发布前请再次核实来源与平台规则。'].join('\n')
    },
  })

  // ---- 调度工具：启动一个专家子智能体 -------------------------------------

  register({
    name: 'expert_delegate',
    description: '启动一个子智能体，指派 17 人专家团中的某位成员执行任务（含短视频运营专家 live-douyin-expert）。主理人用它在后台并行分配工作，成员结果以完成通知返回。需宿主已启用 subagent 能力。不等待结果，不要轮询。',
    parameters: {
      role: { type: 'string', description: '成员 id，如 live-team-lead / live-ads / live-douyin-expert / live-compliance / live-data。' },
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
      if (persona.startsWith('【资料缺失】')) return `成员 ${role} 的人格文件不存在。可选成员见 expert_roster。`
      const prompt = `你现在扮演专家团的「${role}」成员。以下是你的人格设定，请严格遵循：\n\n${persona}\n\n---\n\n本次任务：\n${task}\n\n请按你人格设定中的输出格式产出，结论先行、数据不造假、可执行、不承诺结果、合规存疑即标注待核实。`
      try {
        const spec = {
          provider: 'spawn',
          label: `专家团/${role}`,
          prompt: [{ type: 'text', text: prompt }],
          parent,
          signal: exec.signal,
          delivery: 'parent',
        }
        if (args.name) spec.name = String(args.name)
        const started = await subagentsSvc.startActivation(spec)
        return `已启动子智能体 **${started.name}**（成员 ${role}）。它在后台执行，完成后会自动通知你；期间不要轮询，继续处理其他工作。`
      } catch (error) {
        return `调度失败：${error.message}。若宿主未启用 spawn 后端，可用 expert_roster(id) 读取人格后自行扮演。`
      }
    },
  })

  // ---- 17 个角色 preset：人格正文注入为 dsh-persona prefix -----------------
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
