# live-ops-expert-team

一个面向直播电商运营的 DeepSeek Harness（DSH）宿主插件，把「直播运营专家团」的方法论与工具能力完整搬进 DSH：七层漏斗诊断、指标健康区间、15 类角色手册、11 步 SOP、10 套输出模板、10 篇深度参考，外加脚本体检、联网核实、热榜选题与 16 人专家团的子智能体调度。

所有方法论与工具均为原创实现，遵循合规一票否决与不承诺结果原则。

## 设计动机

把整本《直播运营专家团》手册一次性塞进 system prompt 既昂贵又低效：绝大多数时候模型只需要其中一小段。本插件沿用「常驻纪律 + 按需调取」的思路：

- **常驻**：只注入一张精简的「硬规则 + 三个数 + 主理人对外」纪律段（约几百字）。
- **按需**：详细资料拆成独立工具与数据文件，模型按当前任务显式调用、只读需要的那一段，不一次加载全库。

## 安装

在 DSH 插件面板选择「添加本地插件目录」，指向本目录；或用插件管理器：

```
plugin_manager install_bundle  <本目录绝对路径>
```

安装后在插件列表启用 **直播运营专家团 / live-ops-expert-team**。

## 工具一览（15 个）

| 工具 | 用途 | 关键参数 |
| --- | --- | --- |
| `expert_index` | 能力总索引与调用纪律 | — |
| `expert_core` | 8 条硬规则 + 三个数 + 流程速记 | — |
| `expert_foundation` | 七层漏斗与 6 个核心指标归因 | — |
| `expert_roles` | 15 类角色手册（按组切片） | `category`: planning/stage/traffic/support |
| `expert_sop` | 11 步标准作业流程（按步切片） | `step`: 1–11 |
| `expert_templates` | 10 套输出模板（按别名切片） | `name`: task/plan/goods/script/pitch/control/ads/compliance/review/private |
| `expert_verify` | 10 道验收题与补强对照 | — |
| `expert_reference` | 10 篇深度参考（按需读一篇） | `id`: 01–10 |
| `expert_roster` | 16 人花名册；给 id 读该角色人格 | `id`（可选） |
| `expert_script_doctor` | 脚本时长/钩子/违禁词/CTA 体检评分 | `script`, `target_minutes` |
| `expert_selfcheck` | 插件自身结构完整性自检 | — |
| `expert_research` | 联网检索（带核实日期） | `query`, `maxResults`, `timeRange`, `engine` |
| `expert_fetch` | 抓取网页正文（截断 12000 字） | `url` |
| `expert_trend` | 多平台热榜 → 5 张选题卡 | `topic`, `queries` |
| `expert_delegate` | 调度角色子智能体（主理人 → 成员） | `role`, `task`, `name`（可选） |

## 参考文档（10 篇，`data/references/`）

01 漏斗与指标 · 02 货盘与排品 · 03 脚本与话术 · 04 引流与投流 · 05 合规终检 · 06 场控与设备 · 07 私域 · 08 模板索引 · 09 团队花名册与 SOP · 10 联网检索与反幻觉

## 16 人专家团（preset）

主理人 + 15 位成员，分四组；每人既是独立人格 preset，也可由 `expert_delegate` 调度为子智能体。完整花名册见 `data/references/09-team-roster.md`。

### 总控

| preset id | 角色 | 核心职责 |
| --- | --- | --- |
| `live-team-lead` | 直播运营总控（主理人） | 接收任务、问三个数、分发信息、汇总产出、把质量门 |

### A 组 · 策划与内容（3 人）

| preset id | 角色 | 核心职责 |
| --- | --- | --- |
| `live-planner` | 大场策划师 | 定目标、节奏、节点、预算，出《场次方案》 |
| `live-script` | 脚本编导 | 把方案写成分钟级流程脚本，每 5 分钟一循环 |
| `live-pitch` | 话术教练 | 产五类话术并做合规改写 |

### B 组 · 人货场（4 人）

| preset id | 角色 | 核心职责 |
| --- | --- | --- |
| `live-host` | 主播教练 | 训练状态、表达、控场与救场 |
| `live-stage` | 场控导演 | 设计现场执行、中控配合、暗号系统 |
| `live-goods` | 货盘操盘手 | 搭货盘、算含退货毛利、控库存与赠品 |
| `live-scene` | 场景美术师 | 布景、灯光、机位、贴片与陈列 |

### C 组 · 流量（4 人）

| preset id | 角色 | 核心职责 |
| --- | --- | --- |
| `live-traffic` | 短视频引流手 | 预热视频、切片、预约导流 |
| `live-ads` | 投流优化师 | 预算、定向、出价、止损、ROI 判读 |
| `live-private` | 私域承接官 | 粉丝团、社群、复购、召回 |
| `live-data` | 数据复盘师 | 实时盯盘 + 场次复盘，定位到分钟与环节 |

### D 组 · 支撑（4 人）

| preset id | 角色 | 核心职责 |
| --- | --- | --- |
| `live-convert` | 转化诊断师 | 定位漏斗断点，给具体改法 |
| `live-device` | 设备工程师 | 设备清单、网络备份、联调、故障恢复 |
| `live-compliance` | 合规风控官 | 话术 / 资质 / 价格 / AI 标识终检，一票否决 |
| `live-supply` | 供应链经理 | 库存深度、发货时效、售后、退货控制 |

### 协作方式

- **11 步 SOP 串起全员**：立项 → 策划 → 货盘+供应 → 脚本+话术 → 人场 → 场控 → 引流+投流 → 合规终检 → 开播盯盘 → 复盘 → 私域承接；前一步质量门没过不进下一步。
- **4 条调用链**处理常见异常：转化异常、掉人急救、投流止损、合规否决。
- **纪律**：信息经主理人中转、成员不直连；不越权代写；合规一票否决；不承诺结果。
- **技术实现**：每个角色以 `@deepseek-ai/dsh-persona` prefix 注册为独立 preset，人格正文在 `presets/roles/*.txt`。`expert_delegate` 会把对应人格注入子智能体 prompt，并以调用者 agent 作为 parent 启动（provider: spawn，delivery: parent）。即使宿主未启用 preset，`expert_roster` 仍可读取人格供模型自行扮演。

## 目录结构

```
live-ops-expert-team/
├── index.js              # 15 个工具 + 16 preset 注册 + 常驻纪律
├── package.json
├── cordis.patch.yml      # bundle patch：登记插件 id
├── icon.svg
├── locale/{zh,en}.json   # 插件面板元信息
├── data/                 # 基础方法论 6 篇
│   ├── core.md 01-foundation.md 02-roles.md 03-sop.md 04-templates.md 06-verification.md
│   ├── references/       # 10 篇深度参考
│   └── templates_extra/  # 4 套附加模板（场控/复盘/排品/脚本）
└── presets/roles/        # 16 份角色人格正文
```

## 已知边界

- 本插件**不缓存**资料：改动 `data/`、`presets/` 下的 markdown 后，下次调用即生效，无需重装。
- 平台规则、投流政策、类目资质、法规等**时效性信息需联网核实**，插件内的数值区间仅为方法论基准，标注「待核实」处请自行查证。
- 方法论不针对任何具体店铺、商品或类目；不承诺 GMV、必爆、保证出单。
- 合规一票否决：资质、广告法用语、价格标示、AI 内容存疑时先停后查。
- 关闭插件后一切恢复原状，不改动宿主全局配置。

## 许可

MIT。见 [LICENSE](./LICENSE)。
