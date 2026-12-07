# 开放解决路径 / Open Solution Pathways

点子世界不是固定的科研闯关任务表，而是允许无限拆分、组合、替代和衍生的创意网络。已有成果为基础，未实现的目标可以挂接现有项目作为候选解决路径，但工具存在不等于目标已达成。

## 创意图谱基础设施

|需求|开源候选与来源|可复用能力|边界|
|---|---|---|---|
|协作知识图谱|[Wikibase](https://wikiba.se/)|结构化知识、来源及协作维护|需要定制目标、路径、状态语义|
|可视化|[Cytoscape.js](https://github.com/cytoscape/cytoscape.js) (MIT)|交互式关系网络|大图需分层、聚合和按需加载|
|历史及现有科研索引|[OpenAlex](https://openalex.org/transparency) (数据 CC0)|论文及引用关系|论文存在不等于结论已验证|
|科研贡献结构化|[ORKG](https://docs.orkg.org/)|问题、研究方法和结果的结构化比较|数据许可需遵循具体来源及 CC BY-SA 条件|
|方案论证|[Argdown](https://argdown.org/)|支持、反驳及论证图|不能自动决定政策或科研结论|
|实验执行记录|[WfCommons](https://docs.wfcommons.org/en/latest/)|工作流及执行记录|适用于计算实验，不是通用实证验证|

## 示例：世界和平（未实现的宏观愿景）

以下关联均为待检验的候选贡献关系，不构成已证实的因果链，也不是唯一实现路径。

|子目标|已有开源项目或资源|候选贡献|仍未解决|
|---|---|---|---|
|扩大公共协商与相互理解|[Polis](https://github.com/compdemocracy/polis) (AGPL-3.0)|大规模意见收集、发现群体共识|代表性、治理及真实冲突调解|
|改善食物获取和分配|[Open Food Network](https://github.com/openfoodfoundation/openfoodnetwork)|连接供应者、分销者及消费者|贫困、基础设施、分配公平及制度障碍|
|减少食物浪费和援助物流损耗|[Pantry for Good](https://github.com/freeCodeCamp/pantry-for-good)|食物银行库存及物流管理|规模化、实际覆盖及成效验证|
|人道援助协作|[Humanitarian Mapper](https://github.com/oksimveiti/Humanitarian-Mapper)|共享地图与组织协调|隐私保护、数据质量及实地执行|
|跨领域环境与资源协作|[Open Sustainable Technology](https://opensustain.tech/)|发现开放气候和能源技术|资源冲突与气候适应并非单靠软件可解决|

## 节点与关系建议

节点类型：宏观愿景、问题、子目标、假设、方法、历史成果、实现项目、实验及证据。每个节点允许多父节点、不同尺度及重复利用。

关系类型：拆分为、需要、可能促进、替代方案、相互冲突、由某项目实现、由证据支持或反驳、衍生出。区分必要条件、充分条件和推测性关系；对必须同时满足的条件使用 AND 组合，对可替代方案使用 OR 组合。记录关系证据和置信度，不因某个工具上线而自动标记上层目标完成。

每条未实现路径应有来源、覆盖范围、限制、许可、验证指标、实际成效和待补缺口。发现新项目时先尝试复用，再决定是否自研。未找到现有实现时记录研究空白，不虚构方案。

本轮仅建立候选项目索引和原创设计，未部署、测试或复制源码；所有项目在实际集成前仍需逐项核验许可及维护状态。仓库保持私人状态。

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
