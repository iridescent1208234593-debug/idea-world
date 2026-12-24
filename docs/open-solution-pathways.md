# 开放解决路径 / Open Solution Pathways

一个问题可以拆成多个子目标，现有技术也可能同时支持多个领域。记录候选项目时，请写清它能解决哪一部分、还缺哪些验证，给替代路线和反例留出位置。

## 0.2 版已接入的组件

| 用途 | 当前实现 | 验证入口 |
| --- | --- | --- |
| 检索与关联 | MiniSearch 在浏览器内检索中英文关键词。Cytoscape.js 以无界面模式计算关联路径。 | [索引与图算法](../src/atlas.ts) · [图谱和检索测试](../tests/atlas.test.ts) |
| 本地协作 | Zod 校验记录和导入文件。应用重放分叉、修订、关联及证据，遇到并行覆盖时保留本地记录。 | [贡献记录](contributions.md) · [交换测试](../tests/contributions.test.ts) |
| 光伏移峰 | simple-statistics 计算一天的购电量、峰值和波动。 | [实验设计及输入](experiment.md) · [逐时平衡测试](../tests/experiment.test.ts) |

当前代码、图谱与测试见[项目入口](../README.md)。下面保留 2026 年 12 月 7 日至 12 日的研究笔记，文中的仓库可见性、五节点原型、检索表现和部署结果均对应当时的版本。列为候选或在图谱中提供链接的项目，仍需分别核实集成情况和[授权范围](licensing.md)。

## 2026-12-07 初始候选

### 创意图谱基础设施

|需求|开源候选与来源|可复用能力|边界|
|---|---|---|---|
|协作知识图谱|[Wikibase](https://wikiba.se/)|结构化知识、来源及协作维护|需要定制目标、路径、状态语义|
|可视化|[Cytoscape.js](https://github.com/cytoscape/cytoscape.js) (MIT)|交互式关系网络|大图需分层、聚合和按需加载|
|历史及现有科研索引|[OpenAlex](https://openalex.org/transparency) (数据 CC0)|论文及引用关系|论文存在不等于结论已验证|
|科研贡献结构化|[ORKG](https://docs.orkg.org/)|问题、研究方法和结果的结构化比较|数据许可需遵循具体来源及 CC BY-SA 条件|
|方案论证|[Argdown](https://argdown.org/)|支持、反驳及论证图|不能自动决定政策或科研结论|
|实验执行记录|[WfCommons](https://docs.wfcommons.org/en/latest/)|工作流及执行记录|适用于计算实验，不是通用实证验证|

### 示例 · 世界和平（未实现的宏观愿景）

以下关联均为待检验的候选贡献关系，不构成已证实的因果链，也不是唯一实现路径。

|子目标|已有开源项目或资源|候选贡献|仍未解决|
|---|---|---|---|
|扩大公共协商与相互理解|[Polis](https://github.com/compdemocracy/polis) (AGPL-3.0)|大规模意见收集、发现群体共识|代表性、治理及真实冲突调解|
|改善食物获取和分配|[Open Food Network](https://github.com/openfoodfoundation/openfoodnetwork)|连接供应者、分销者及消费者|贫困、基础设施、分配公平及制度障碍|
|减少食物浪费和援助物流损耗|[Pantry for Good](https://github.com/freeCodeCamp/pantry-for-good)|食物银行库存及物流管理|规模化、实际覆盖及成效验证|
|人道援助协作|[Humanitarian Mapper](https://github.com/oksimveiti/Humanitarian-Mapper)|共享地图与组织协调|隐私保护、数据质量及实地执行|
|跨领域环境与资源协作|[Open Sustainable Technology](https://opensustain.tech/)|发现开放气候和能源技术|资源冲突与气候适应并非单靠软件可解决|

### 节点与关系建议

节点类型：宏观愿景、问题、子目标、假设、方法、历史成果、实现项目、实验及证据。每个节点允许多父节点、不同尺度及重复利用。

关系类型：拆分为、需要、可能促进、替代方案、相互冲突、由某项目实现、由证据支持或反驳、衍生出。区分必要条件、充分条件和推测性关系；对必须同时满足的条件使用 AND 组合，对可替代方案使用 OR 组合。记录关系证据和置信度，不因某个工具上线而自动标记上层目标完成。

每条未实现路径应有来源、覆盖范围、限制、许可、验证指标、实际成效和待补缺口。发现新项目时先尝试复用，再决定是否自研。未找到现有实现时记录研究空白，不虚构方案。

截至 2026 年 12 月 7 日，仓库仅向获授权成员开放。这次调研建立了候选项目索引和原创设计，未部署、测试或复制上游源码。实际集成前仍需逐项核验许可及维护状态。

## 2026-12-08 调研增量 / Research increment

|候选|许可（上游声明）|复用价值|不足|
|---|---|---|---|
|[TerminusDB](https://github.com/terminusdb/terminusdb) · [版本控制文档](https://terminusdb.org/docs/version-control-operations/)|Apache-2.0|结构化图数据的提交、分支、差异、合并、历史查询；适合多对多创意图谱的版本化存储|不提供创意语义审核、贡献治理或 AI 任务调度；不可把数据库分支等同于创意衍生节点；新版本混合检索能力需固定版本验证|
|[Qdrant](https://github.com/qdrant/qdrant)|Apache-2.0|稠密与稀疏向量混合检索、元数据过滤，适合相似创意候选召回|需另选多语言嵌入模型并核验模型许可；相似度不等于同一创意，不能自动合并；索引不应作为权威历史存储|

### 建议验证 / Proposed validation

先保留 GitHub 作为权威提案记录，建立 30 条人工标注的中英双语查询（同义、相关但不同、互相矛盾、无关各类），比较当前关键词基线和混合检索的 Recall@5、误合并候选率及延迟。图谱实验应验证同一节点支持两个目标、两个分支独立修改、冲突显式保留、历史版本可恢复。创意节点的 derived_from 与数据库提交父节点分别建模。AI 只产生候选关联及工作认领建议，真实认领需授权；OpenAlex 元数据仍按既有索引引用，全文授权单独检查。当前不建议同时引入两个数据库，先评估 TerminusDB 固定稳定版本的能力及运维成本，再决定是否需要 Qdrant。

English summary: TerminusDB is a candidate versioned graph store; Qdrant is a candidate similarity index. Preserve independent idea identities and explicit provenance. Benchmark retrieval before adopting either system. No upstream code was imported or executed in this research increment; licenses were checked against public upstream documentation, not a dependency audit.

### 前次部署复核 / Previous deployment follow-up

[IdeaMiner Actions run 47714288259](https://github.com/iridescent1208234593-debug/idea-world/actions/runs/47714288259)：容器构建步骤成功，localhost smoke test 失败，整体 failure。尚未取得具体失败日志，不推断根因；不能视为已部署。下一步核对启动命令、实际监听端口和健康检查路径后复测。


## 2026-12-09 调研增量 / Research increment

本轮补足成果交换与可复现证据层，不重复引入图数据库或检索引擎。核对现有协作协议及静态原型：原型仍使用五个示例节点、单 parent 字段和关键词匹配，尚未实现协议所述多父节点或证据交换。

|候选|上游许可（2026-12-09 核对）|复用价值|不足|
|---|---|---|---|
|[RO-Crate](https://github.com/ResearchObject/ro-crate) · [规范](https://www.researchobject.org/ro-crate/specification) · [1.3 发布记录](https://github.com/ResearchObject/ro-crate/releases)|规范及文档 Apache-2.0；规范 JSON-LD context 和示例 CC0-1.0|用 JSON-LD 打包研究输入、输出、软件、作者、许可和来源；允许引用外部资源；1.3 发布于 2026-06-22|不是版本数据库或事实验证器；包内各资源许可独立，不能因元数据开放而复制论文全文|
|[DataLad](https://github.com/datalad/datalad) · [文档](https://docs.datalad.org/)|上游 README 声明 MIT/Expat|Git/git-annex 管理数据、代码及嵌套数据集；适合大型实验资产和可复用成果的版本引用|需 git-annex 等依赖；远端可用性和访问授权仍需管理；不提供创意语义合并或任务调度|

### 最小接入设计 / Minimal integration design

保留现有 GitHub 提案与版本记录；新增可选 evidence package 导出层，而非立即部署新服务。每个实验结果可关联多个点子；每个点子也可关联多个独立实验。建议内部字段 evidence_id、idea_ids、source_uri、source_revision、artifact_digest、agent_id、authorized_by、method、result_status、license_uri、access_scope、verification_status。字段是 Idea World 候选内部设计，并非 RO-Crate 官方字段；导出时映射到 JSON-LD 实体与关系，使用固定规范版本并进行验证。AI 执行者和授权人分别记录，失败结果同样保留。禁止将未知许可默认为开放许可；外部受限资源仅保存允许保存的引用。

验收建议：构造两个点子共用一个实验、同一实验两次独立运行（一次失败）、一个受限数据引用；验证导出导入后关系和版本不丢失，未知许可不触发复制，失败不被标记为成功。先做小型 JSON-LD 导出验证，再考虑 DataLad 大文件后端。两项均未安装、运行或集成，本轮只核验上游公开文档及许可声明，未审计依赖。

English summary: RO-Crate provides a portable research-evidence metadata format; DataLad provides decentralized versioned research data management. Keep idea identity, evidence identity, execution provenance and access rights separate. Reuse existing standards before adding infrastructure. No upstream code was executed or imported.


## 2026-12-10 调研增量 / Research increment

本轮聚焦跨语言创意召回与图谱结构校验。已复核协作协议及静态原型；原型仍只有关键词匹配、五个节点、单 parent 和单 related_id，未实现语义检索或多对多关系。

|候选|上游许可（2026-12-10 核对）|复用价值|不足|
|---|---|---|---|
|[BAAI/bge-m3](https://huggingface.co/BAAI/bge-m3) · [固定版本模型卡](https://huggingface.co/BAAI/bge-m3/blob/a12bcd780a35568b0f3dc7c16da902622fe6af0f/README.md)|模型卡声明 MIT|多语言稠密、稀疏及多向量检索，1024 维稠密向量，最长 8192 tokens；可作为 Qdrant 的候选编码器|未验证中英创意召回效果；模型权重、依赖及训练数据授权应分别审查；相似度不能判定同一创意或事实|
|[pySHACL](https://github.com/RDFLib/pySHACL) · [W3C SHACL](https://www.w3.org/TR/shacl/)|上游 README 声明 Apache-2.0|校验 RDF 图的类型、必填属性、关系目标等约束，可用于 RO-Crate 映射后的创意图谱导入检查|不直接校验任意 JSON；结构合规不代表科学证据真实或许可证有效；需编写领域 shapes|

### 关键词基线实测 / Keyword baseline test
复现原型 dd7331529ce812d59c7b48814535cb67887242f6 的 rank 函数及五节点数据，执行 14 条本轮人工构造的单目标查询（非独立评测集）。Top-1 命中 9/14，候选命中 9/14。由于总共五个节点，候选命中等价于此小样本 Recall@5。未运行浏览器或 BGE-M3。

|查询|预期节点|首位结果|候选命中|
|---|---|---|---|
|公平食品供应|food|food|是|
|food distribution|food|food|是|
|equitable access to meals|food|none|否|
|世界和平|peace|peace|是|
|world peace|peace|peace|是|
|prevent armed conflict|peace|none|否|
|公共协商|dialogue|dialogue|是|
|public deliberation|dialogue|none|否|
|集体讨论形成共识|dialogue|dialogue|是|
|全球创意协作|collab|collab|是|
|global idea collaboration|collab|none|否|
|相似创意检索|search|search|是|
|semantic duplicate detection|search|none|否|
|AI 创意检索|search|search|是|

建议下一步固定模型 revision，扩充至至少 30 条独立标注查询并加入反例（相似但不同、矛盾、无关），比较关键词与稠密/混合检索；私有点子默认本地编码，不向外部模型服务发送。图谱校验先覆盖关系端点存在、证据来源必填、未知许可禁止自动复制、两个点子共享证据合法。结构检查与事实验证分离。未安装或集成上游代码，未改动原型。

English summary: BGE-M3 is a candidate multilingual encoder; pySHACL is a candidate RDF structural validator. The existing keyword baseline achieved 9/14 top-1 hits and 9/14 candidate hits on a small synthetic query set. Neither upstream component was executed. Preserve human review and independent idea identities.


## 2026-12-11 调研增量 / Research increment

复核原型 blob dd7331529ce812d59c7b48814535cb67887242f6 和协议 blob 7db69ca1493eb38e8e519344c3b66af90a01e1c2：仍为单 parent、单 related_id、关键词匹配；本轮不重复推荐图数据库或编码器。

- [Automerge](https://github.com/automerge/automerge) · [文档](https://automerge.org/docs/) · [LICENSE](https://github.com/automerge/automerge/blob/main/LICENSE)：已读取上游 MIT 许可文本。CRDT 支持离线编辑、并发同步和结构化文档合并；适合作为创意草稿协作层，不替代 Git 审查或图谱权威存储。并发收敛不代表语义冲突解决；访问控制、授权、同步边界需要单独设计。未安装或测试。
- [SPDX License List](https://spdx.org/licenses/) · [机器可读数据](https://github.com/spdx/license-list-data) · [源数据](https://github.com/spdx/license-list-XML)：标准许可标识符、例外及 JSON/JSON-LD 数据，可用于资源许可规范化。仅引用标准标识符及链接，不复制许可数据集；数据集再分发授权需单独核验。标识符有效不证明上传者拥有权利，也不证明特定使用场景兼容。

### 候选设计 / Proposed design

区分 draft_id（协作草稿）、idea_id（稳定创意身份）、revision_id（审核后的版本）、relation_id（多对多关系）与 evidence_id（成果证据）。CRDT 只负责同一草稿同步；不同创意的合并须提交审查，保留原始节点。许可字段建议 license_expression、license_source_uri、rights_holder、verification_status、access_scope；未知许可默认禁止自动复制，允许经授权的引用。许可审查不能由模型相似度或 SPDX 字符串自动替代。

验收计划：两个离线编辑者分别添加不同关系，重连后均保留；并发修改同一假设时显式保留冲突候选；未获授权的 AI 不能读取私人草稿；MIT 代码与 CC-BY 数据分别记录许可；未知许可资源不进入自动复制流程。上述均为待测试场景，不是已通过的测试。本轮仅文档调研，不引入依赖、不修改原型或项目许可证。

English summary: Automerge is a candidate local-first draft collaboration layer, not an authority for semantic merges. SPDX provides standardized license identifiers and machine-readable reference data, not proof of ownership or permission. Separate draft synchronization, reviewed revisions, idea identity and evidence rights. No upstream software was executed.


## 2026-12-12 调研增量 / Research increment

复核协议 blob 7db69ca1493eb38e8e519344c3b66af90a01e1c2 与原型 blob dd7331529ce812d59c7b48814535cb67887242f6，仍为关键词、单 parent 和单 related_id。新增候选聚焦关系型版本存储与 AI 成果证明，不改变现有架构。

- [Dolt](https://github.com/dolthub/dolt) · [合并文档](https://www.dolthub.com/docs/concepts/dolt/git/merge/)：Apache-2.0，已读取 LICENSE blob d645695673349e3947e8e5ae42332d0ac3164cd7。MySQL 兼容 SQL 接口，表及 schema 可分支、提交、差异比较和合并。作为 TerminusDB 的替代候选，而非叠加部署。单次合并提交最多两个父提交；创意多父关系应通过独立关系表表达。单元格合并不代表科学假设一致，仍需审核。
- [in-toto Attestation](https://github.com/in-toto/attestation) · [规范](https://github.com/in-toto/attestation/tree/main/spec)：已读取 Apache-2.0 LICENSE blob 702a3365c0666d8dd0658820ebaa157e7c2f5c27。借鉴 subject digest、predicate type、认证 envelope，绑定 AI 或人类提交的实验产物、执行记录和验证声明。签名证明声明来源及完整性，不证明科研结论真实、授权有效或执行者诚实；私有材料不得写入公开证明。与 RO-Crate 互补而非替代。未审计各语言实现及依赖。

### 最小验收设计 / Minimal acceptance design

用同一份合成数据比较 Dolt 与 TerminusDB：两个创意共享一个证据；两个分支各添加一条关系后合并；两个分支修改同一假设产生冲突；恢复历史版本；保留失败实验。另测试证据摘要篡改、未授权签名者、未知许可、有效签名但未经独立验证的结果。将 idea_id、revision_id、relation_id、evidence_id 与 attestation_id 分开；验证状态分为完整性、身份授权、独立复现、许可四个维度。以上为待执行验收，不是测试结果。暂不安装第三方组件，不上传私人数据，不修改项目许可证或原型。

English summary: Dolt is a relational alternative to TerminusDB for versioned graph storage. in-toto offers a standard structure for authenticated artifact claims, complementary to RO-Crate. Neither database merges nor authenticated claims establish scientific truth. Both upstream LICENSE files were inspected; no dependencies were audited or executed.
