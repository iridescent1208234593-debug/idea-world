# 世界发展指标中的未来问题

从[世界银行 World Development Indicators](https://databank.worldbank.org/source/world-development-indicators) 取世界汇总（WLD），将有数据可查的变化与点子世界中的问题和设想相连。2026-12-27 抓取的 37 项指标共 1,416 个有效年度值。API 的数据集更新日为 2026-12-16，各项数据的最新年份各不相同。73 条关联指向 47 个已有节点，标记为相关，不能解读为因果、技术依赖或完成度。

## 怎样读

例如，从「全面采用可再生能源」可同时查到两种进度。可再生能源发电占比只看电力，世界值到 2021 年。终端能源中的可再生能源份额还覆盖供热、交通等用途，世界值到 2020 年。比较两个指标时，应选共有年份并说明分母。衡量供电稳定性还需要逐时负荷、出力和停电记录。

- 年份和数值直接来自 WDI 的 WLD 行。每个序列按年递增，仅保留非空的有限数值。真实零值保留。缺失年份不插值。全库最早 1960 年，最晚 2025 年。研究人员密度在 2000 至 2020 年间只有 6 个有效值。
- 汇总使用上游的统计方法。教育支出占 GDP 比重采用中位数，温室气体排放和港口吞吐量采用加总，论文量采用上游补齐缺口后的总量。其余指标采用不同权重的加权平均。百分比直接按百分数记录，比率和订阅数可能超过 100。
- 部分数据来自模型估算或上游平滑处理。国际贫困线使用 2021 年购买力平价下的每日 3 美元标准。温室气体按 IPCC 第五次评估报告的全球变暖潜势折算，不含土地利用、土地利用变化及林业。世界值不能代表特定地区或个人，也不能据此判定某项技术已经解决问题。

## 来源和复用

请保留 **The World Bank, World Development Indicators**、各项 `by` 所列提供机构、指标名、指标页链接、许可与[世界银行数据集使用条款](https://www.worldbank.org/ext/en/legal/terms-conditions/datasets)。再分发时请让接收者同样遵守署名要求。涉及电信的三项指标同时署名 **International Telecommunication Union (ITU)**。世界银行及数据提供方未对本项目或其中的方案作出背书。

本次选入指标的 WDI 元数据均标注 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，须一并遵守[世界银行的补充条款及第三方例外](https://data.worldbank.org/summary-terms-of-use)。只摘取世行分发的年度世界汇总与英文指标名，未取得对其他数据库的整体授权。排除了元数据或来源说明中另有非商业、限用要求的保护区等序列。中文解释、问题、验证思路和关联说明由点子世界编写，原始指标数值未作换算。代码许可不改变这些数据的条款。

## 从来源核对或重建

在仓库根目录使用 Python 3 标准库运行。以下第一条命令仅核对在线数据，第二条才写入快照。

```sh
python tools/import-metrics.py --check
python tools/import-metrics.py
```

- [选取清单](../../tools/metrics-catalog.json)记录指标代码、提供机构、中文材料、单位和关联目标。[生成文件](../../content/open/metrics.json)保留原代码标签，节点 ID 为 `wb-` 加小写代码，各段用连字符连接。
- 在[指标 API](https://datahelpdesk.worldbank.org/knowledgebase/articles/898581-api-basic-call-structures) 中固定数据源 2、经济体 WLD，分组获取[年度数值](https://api.worldbank.org/v2/country/WLD/indicator/EG.ELC.ACCS.ZS?source=2&format=json&per_page=5000)和[指标元数据](https://api.worldbank.org/v2/sources/2/series/EG.ELC.ACCS.ZS/metadata?format=json&per_page=5000)。将示例中的代码换成其他指标即可复核。原始时间序列可能随上游修订，精确复现旧版请从对应 Git 版本取快照。
- 脚本检查响应完整性、元数据摘要、许可证、数据集、更新日一致性、经济体、重复年份与数值。摘要变化时，先逐项复核 `Source`、`Othernotes`、`License_Type`、`License_URL`、单位、定义和汇总方式，移除受限项或更新清单后，再维护脚本的 `REVIEWED_META`。重新生成后检查数据差异、日期与本文统计。
