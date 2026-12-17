# 直播运营专家团 · live-ops-expert-team

一个面向 **直播电商 + 短视频精细化运营** 的 DeepSeek Harness（DSH）宿主插件（v1.2.0），把「直播运营专家团」「短视频精细化运营（3451）」「单视频情报分析」与「标准化直播复盘交付」合并为一份全功能超集。

所有方法论与工具均为原创实现，遵循**合规一票否决、数据不造假、不承诺结果**三条铁律。

## 设计动机

把整本运营手册一次性塞进 system prompt 既昂贵又低效：绝大多数时候模型只需要其中一小段。本插件沿用「常驻纪律 + 按需调取」的思路：

- **常驻**：只注入一张精简的「硬规则 + 三个数 + 主理人对外」纪律段（约几百字）。
- **按需**：详细资料拆成独立工具与数据文件，模型按当前任务显式调用、只读需要的那一段，不一次加载全库。

## 安装与生效

在 DSH 插件面板选择「添加本地插件目录」，指向本目录；或用插件管理器：

```
plugin_manager install_bundle  <本目录绝对路径>
```

安装后在插件列表启用 **直播运营专家团 / live-ops-expert-team**。
本插件以 link 方式安装，**改动 `index.js` 后需重启 DSH 才会重载**（`data/`、`presets/` 下的 markdown 不缓存，改完下次调用即生效）。

## 工具一览（22 个，全部 `expert_` 前缀）

### 一、知识与方法（按需加载）
| 工具 | 用途 | 关键参数 |
| --- | --- | --- |
| `expert_index` | 能力总索引与调用纪律 | — |
| `expert_core` | 核心纪律：七层漏斗/铁律/三个数/输出四要素 | — |
| `expert_foundation` | 漏斗归因、指标定义与健康区间 | — |
| `expert_roles` | 15 类角色手册（按组切片） | `category`: planning/stage/traffic/support |
| `expert_sop` | 11 步 SOP、质量门、异常分支 | `step`: 1–11 |
| `expert_templates` | 14 套可填写模板（直播10 + 短视频4） | `name`: task/…/private/teardown/copy/topics/reviewvideo |
| `expert_reference` | 12 篇深度参考（直播01-10 + 视频11-12） | `id`: 01–12 |
| `expert_roster` | 17 人花名册；给 id 读该角色人格 | `id`（可选） |
| `expert_douyin_core` | 3451 / 人群资产 / 流量结构 / ROI 生死线等十五章方法论 | — |
| `expert_video_workflow` | 单视频情报六件套与 5 步工作流 | — |

### 二、直播复盘交付（v1.2.0 核心能力）
| 工具 | 用途 | 何时调用 |
| --- | --- | --- |
| `expert_review_standard` | 复盘交付标准：五阶段递进 12 节 HTML 骨架 + 第 02 节达标对照表 + 官方考核指标 + **必收两指标** + 短视频引流条件化模块 + checklist | **任何直播数据复盘任务，必须先加载** |
| `expert_review_template` | 复盘 HTML 可套用样板（`data/review-sample.html`，完整 12 节目录版配色骨架，文件头含套用说明） | 生成新一场复盘时，复制样板逐节替换为实际数据 |
| `expert_verify` | 10 道验收题与补强对照 | 产出自检 |

> 复盘标准的两处硬约束：**① 每场必收两个指标**——成交粉丝占比（直播大屏·基础版核心数据区读取）与消费者负反馈率 CCR（店铺维度、口径与单场不同，无数据如实标注、绝不编造）；**② 短视频引流条件化**——本场引流为 0 时按标准话术标注跳过，把「增量空位」列入作战地图，不为凑章节编造数据。

### 三、工具化脚本（本地算法，不编造缺失数据）
| 工具 | 用途 | 关键参数 |
| --- | --- | --- |
| `expert_script_doctor` | 脚本综合体检：黄金六秒 + 8 类钩子 + 2113544 七段 + 违禁词 + 长句 + CTA + 时长 + 评分 | `script`, `target_minutes` |
| `expert_video_data` | 抓公开分享页 → 解析 → 结构性比率诊断（不编造播放量） | `input` |
| `expert_transcript` | 解析直链并给逐字稿采集指引（不编造文本） | `input` |
| `expert_scorecard` | 视频六维评分卡（流量/吸引/互动/健康/文案/传播） | 六维分值 |
| `expert_selfcheck` | 插件结构自检：文件齐全性与体积 | — |

### 四、联网能力（借宿主 web provider）
| 工具 | 用途 | 关键参数 |
| --- | --- | --- |
| `expert_research` | 关键词检索，带来源与核实日期 | `query`, `max_results`, `time_range` |
| `expert_fetch` | 抓取指定网页正文（截断 12000 字） | `url` |
| `expert_trend` | 热点选题雷达，生成 5 张选题卡 | `topic` |

### 五、专家调度
| 工具 | 用途 | 关键参数 |
| --- | --- | --- |
| `expert_delegate` | 启动子智能体，指派 17 人专家团中某成员执行任务 | `role`, `task`, `name`（可选） |

## 参考文档（12 篇，`data/references/`）

- **直播**：01 漏斗与指标 · 02 货盘与排品 · 03 脚本与话术 · 04 引流与投流 · 05 合规终检 · 06 场控与设备 · 07 私域 · 08 模板索引 · 09 团队花名册与 SOP · 10 联网检索与反幻觉
- **短视频**：11 视频数据口径与诊断标准 · 12 爆款视频对标拆解与仿写框架（两篇均写明「公开接口拿不到的字段绝不编造」）

## 模板（14 套通过工具可调 + 8 份磁盘附加模板）

- **直播核心 10 套**（`data/04-templates.md`，工具别名 task/plan/goods/script/pitch/control/ads/compliance/review/private）
- **短视频扩展 4 套**（`data/templates_extra/`：teardown 视频拆解 / copy 仿写脚本 / topics 选题卡 / reviewvideo 运营复盘）
- 磁盘 `data/templates_extra/` 另存 4 份直播执行表（场控表/复盘表/排品表/直播脚本），供人工查阅。

## 复盘交付体系（v1.2.0，最值得用的一套）

一场直播复盘不再是「从零拼一份 HTML」，而是**先加载标准、再套样板、只换数据**：

1. `expert_review_standard` 定口径与纪律 → `expert_review_template` 取回完整 HTML 样板。
2. 复制为 `复盘_YYYYMMDD_完整直播复盘.html`，只替换数据、不动骨架（CSS、12 节目录、导航、6 列达标表、总览卡、文末脚本全部保留）。
3. 逐节填：结论先行 → 达标对照（含必收两指标）→ 七层漏斗 → 时间节奏 → 五大痛点 → 流量渠道（引流为 0 则标注跳过）→ 货盘 → 合规 → 毛利 → 作战地图 → 开场 SOP → 待核实与口径说明。
4. 结构校验 12 节闭合、关键数据齐全，登记作品库后交付。
5. 交付报告的同一轮回复里列出专家团，并询问客户是否需要专家团做下一步细节拆解与策划；客户只需点名回复，例如「短视频运营专家帮我策划一条爆款单品视频」。按 `review-standard.md` 第十一节的角色名→id 映射表用 `expert_delegate` 派活。

配套文件：`data/review-standard.md`（口径全集）、`data/review-sample.html`（可套用样板）。`expert_selfcheck` 已把两者纳入必备文件校验。

## 17 人专家团（preset）

主理人 + 15 位直播成员 + 1 位短视频运营专家，分四组；每人既是独立人格 preset，也可由 `expert_delegate` 调度为子智能体。完整花名册见 `data/references/09-team-roster.md`。

### 总控
| preset id | 角色 | 核心职责 |
| --- | --- | --- |
| `live-team-lead` | 总控·主理人 | 接需求、问三个数、拆 SOP 调度全员、汇总验收；对外唯一出口 |

### A 组 · 策划与内容（3 人）
| preset id | 角色 | 核心职责 |
| --- | --- | --- |
| `live-planner` | 策划 | 定场次目标、拆节奏节点、分预算，产出《场次方案》 |
| `live-script` | 脚本 | 写分钟级流程脚本：5 分钟循环、开场 30 秒钩子、救场预案 |
| `live-pitch` | 话术 | 写五类带货话术并做合规改写，按「结论/证据/改法/验证」四段式输出 |

### B 组 · 人货场（4 人）
| preset id | 角色 | 核心职责 |
| --- | --- | --- |
| `live-host` | 主播 | 主播状态、表达、控场、救场动作训练 |
| `live-stage` | 场控 | 现场执行与中控配合：动作到秒、暗号表、30 分钟联调 |
| `live-goods` | 货盘 | 四类排品、含退货毛利核算、库存与赠品设计 |
| `live-scene` | 场景 | 布景、灯光、机位、贴片与色彩对比方案 |

### C 组 · 流量（5 人）
| preset id | 角色 | 核心职责 |
| --- | --- | --- |
| `live-traffic` | 引流 | T-3~T-0 预热、切片、预约导流，提升进入率 |
| `live-ads` | 投流 | 千川/随心推计划、预算定向出价、止损线、ROI/GPM 优化 |
| `live-private` | 私域 | 粉丝团、社群、复购与召回话术 |
| `live-data` | 数据 | 实时盯盘、七层漏斗诊断、场次复盘定位到分钟 |
| `live-douyin-expert` | 短视频运营 | 短视频方法论(3451/人群资产/流量结构/ROI)；单视频数据+文案+结构拆解、爆款对标仿写、脚本体检与六维评分 |

### D 组 · 支撑（4 人）
| preset id | 角色 | 核心职责 |
| --- | --- | --- |
| `live-convert` | 转化 | 三因分析法(没听懂/不信/不划算)定位不成交原因并给改法 |
| `live-device` | 设备 | 声卡/网络/备份方案，故障 30 秒恢复 |
| `live-compliance` | 合规 | 广告法/平台新规/AI 标识终检，一票否决 |
| `live-supply` | 供应 | 库存深度、发货时效、售后与退货率控制 |

### 协作方式

- **11 步 SOP 串起全员**：立项 → 策划 → 货盘+供应 → 脚本+话术 → 人场 → 场控 → 引流+投流 → 合规终检 → 开播盯盘 → 复盘 → 私域承接；前一步质量门没过不进下一步。
- **4 条调用链**处理常见异常：转化异常、掉人急救、投流止损、合规否决。
- **纪律**：信息经主理人中转、成员不直连；不越权代写；合规一票否决；不承诺结果。
- **技术实现**：每个角色以 `@deepseek-ai/dsh-persona` prefix 注册为独立 preset，人格正文在 `presets/roles/*.txt`。`expert_delegate` 把对应人格注入子智能体 prompt，并以调用者 agent 作为 parent 启动（provider: spawn，delivery: parent）。即使宿主未启用 preset，`expert_roster` 仍可读取人格供模型自行扮演。

## 目录结构

```
live-ops-expert-team/
├── index.js              # 22 个工具 + 17 preset 注册 + 常驻纪律
├── package.json          # v1.2.0
├── cordis.patch.yml      # bundle patch：登记插件 id
├── icon.svg
├── locale/{zh,en}.json   # 插件面板元信息
├── data/
│   ├── core.md 01-foundation.md 02-roles.md 03-sop.md 04-templates.md 06-verification.md
│   ├── douyin-method.md  # 3451 抖音运营方法论（15 章）
│   ├── video-workflow.md # 单视频情报工作流
│   ├── review-standard.md    # 复盘交付标准（口径全集）
│   ├── review-sample.html    # 复盘 HTML 可套用样板（12 节）
│   ├── references/       # 12 篇深度参考（直播10 + 短视频2）
│   └── templates_extra/  # 8 份附加模板（短视频4 + 直播执行表4）
└── presets/roles/        # 17 份角色人格正文（含 live-douyin-expert）
```

## 已知边界

- 本插件**不缓存** `data/`、`presets/` 下的 markdown：改动后下次调用即生效；改 `index.js` 需重启 DSH。
- 平台规则、投流政策、类目资质、法规等**时效性信息需联网核实**；插件内数值区间仅为方法论基准，标注「待核实」处请自行查证。
- 方法论不针对任何具体店铺、商品或类目；不承诺 GMV、必爆、保证出单。
- 合规一票否决：资质、广告法用语、价格标示、AI 内容存疑时先停后查。
- 复盘涉及的两个指标中，CCR 是店铺维度、非单场指标，展示的是往前推 15 日的订单数据；报告须标注此口径差异，无数据如实写「暂无数据/需核实」，不编造。
- 关闭插件后一切恢复原状，不改动宿主全局配置。

## 许可

MIT。见 [LICENSE](./LICENSE)。
