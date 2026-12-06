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
