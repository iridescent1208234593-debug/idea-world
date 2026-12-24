# 点子世界的许可与署名

© 2026 佳霖（iridescently）及各贡献者。各自保有对其贡献的权利。

| 范围 | 授权和说明 |
| --- | --- |
| 原创程序、测试和构建工具 | 佳霖有权独立许可的部分适用[作品使用声明](../LICENSE.md)。未经另行书面许可，不得直接或间接获利。 |
| [图谱](../content/)中的说明、关系理由、验证提议及项目文档 | 佳霖有权独立许可的原创表达适用同一声明。事实、外部链接所指材料和第三方摘录不因收录改变权利归属。 |
| [首页图像](../src/art/) | 为本项目用 OpenAI 图像工具生成的横竖屏插画。声明仅适用于佳霖有权独立许可的部分，不承诺独占性。 |
| [个人图形标识](../src/brand.svg)、名称及品牌 | 权利由原权利人保留。不得擅自提取、替换或复用，不得冒充原作者或暗示获得背书。 |
| 本机贡献及外部证据 | 署名、许可、真实性由提交者说明，导出文件或加入链接不代表自动加入共享内容许可。 |

## 开放数据

[文明与科研进步图谱的来源清单](civilization-atlas.md)列明使用范围、署名、原始版本和处理过程。第三方数据按原有授权使用，项目的作品声明不为这些数据增加限制。分享数据或离线版时请保留所需署名与许可。点子世界为浏览所作的译名、分组、日期排序和跨库匹配可能与上游不同，引用时请核对原始记录。

- [Polytech Tree](sources/polytech.md) 的结构化字段、[Human Tech Tree](sources/human.md) 的主节点及 [Inventions Map](sources/inventions.md) 的编选按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。相关改编索引保留署名与同一许可。
- [TechTree 数据集](sources/techtree.md)提供方为 TechTree contributors，随应用附带[完整 MIT 许可](licenses/TechTree-MIT.txt)。
- [OpenAlex](sources/openalex.md)、[Knowledge Ecosystems](sources/knowledge.md) 和 [Wikidata 结构数据](sources/inventions.md)适用 [CC0](https://creativecommons.org/publicdomain/zero/1.0/)。[历届授奖记录](sources/awards.md)按来源归档的 CC0 和 API 条款处理。

## 既有授权

此前按 [AGPL-3.0-only](licenses/AGPL-3.0-only.txt) 提供的代码以及按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode) 提供的图谱文字、文档和图像，已取得的许可继续按各自条款执行。历史许可范围可查阅[当时的授权说明](https://github.com/iridescent1208234593-debug/idea-world/blob/f4f1b911d02d8ab5ea4fcf0694e366b6459d4ef6/docs/licensing.md)。这些许可不自动延伸到后续新增的原创内容。其他贡献者和第三方保留对各自作品的权利。

## 对应源码与第三方声明

「源代码」与「关于点子世界」提供源码入口和使用声明。构建前可设置 `VITE_SOURCE_URL` 指向与所运行版本一致的源码目录，例如上游仓库的具体提交路径。默认链接指向本次开发分支，合并或删除分支前应更新。构建脚本和锁文件随源码提供。

| 随应用打包的依赖 | 用途 | 许可 |
| --- | --- | --- |
| [Cytoscape.js](https://github.com/cytoscape/cytoscape.js) | 图索引和寻路 | MIT |
| [MiniSearch](https://github.com/lucaong/minisearch) | 本地检索 | MIT |
| [Zod](https://github.com/colinhacks/zod) | 输入与文件校验 | MIT |
| [simple-statistics](https://github.com/simple-statistics/simple-statistics) | 计算光伏实验统计量 | ISC |
| [Lucide](https://github.com/lucide-icons/lucide) | 操作图标 | ISC 及源自 Feather 的 MIT 声明 |

版本由 [package-lock.json](../package-lock.json) 固定，通过包接口使用，未修改上游库。随应用分发的许可原文与版本见 [THIRD-PARTY.txt](../THIRD-PARTY.txt)。更新依赖后可用 `node tools/notices.mjs` 刷新并审查声明。系统字体仅按用户设备可用情况引用。

## 设计来源

[Internal Beyond](https://github.com/Sui-IB/InternalBeyond) 的单一场景与留白、[诗云](https://github.com/Cohenjikan/shiyun) 的空间浏览与条目定位用于设计研究。两者的非商业条款见 [IB 许可](https://github.com/Sui-IB/InternalBeyond/blob/main/LICENSE) 和 [诗云许可](https://github.com/Cohenjikan/shiyun/blob/main/LICENSE)。本仓库独立实现，未纳入它们的代码、贴图、数据或字体。点子库的表头、筛选与详情组织参考 [Ant Design 数据列表](https://ant.design/docs/spec/data-list-cn/) 和 [Carbon 数据表](https://www.carbondesignsystem.com/building-blocks/core/components/data-table/guidelines)。

AI 辅助编写了代码、测试、文档和图谱初稿。收录来源用于核查，关联与验证路径包含提议，未经过全面同行评审。将某项目列为参考并不表示已复现其结果或获准复制其材料。
