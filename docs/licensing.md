# 点子世界的许可与署名

© 2026 佳霖（iridescently）及各贡献者。各自保有对其贡献的权利。

| 范围 | 授权和说明 |
| --- | --- |
| 原创程序、测试和构建工具 | [GNU Affero General Public License v3.0 only](../LICENSE)（`AGPL-3.0-only`）。允许按许可商用，不提供担保。 |
| [图谱](../content/)中的原创说明、关系理由、验证提议及项目原创文档 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。允许按许可商用和改编。事实、外部链接所指材料和第三方摘录不因收录改变权利归属。 |
| [横屏](../src/art/lake.png)和[竖屏](../src/art/lake-portrait.png)首页插画 | 为本项目用 OpenAI 图像工具生成。此前按 CC BY 4.0 发布的部分继续沿用该许可，不承诺独占性。 |
| [个人图形标识](../src/brand.svg)、Logo、名称及品牌 | 原权利人保留品牌权利。可随项目原样展示署名，派生版本可改用自己的图标与名称。不得冒充官方或暗示获得背书。 |
| 未另行授权的新增插画、模型及音视频等保留素材 | 适用[作品使用声明](../LICENSE.md)中的素材保留条款。该条款不对开源代码或开放文字增加限制。 |
| 本机贡献及外部证据 | 署名、许可、真实性由提交者说明，导出文件或加入链接不代表自动加入共享内容许可。 |

引用原创文字时可写为「点子世界 · 佳霖及贡献者，[项目地址](https://github.com/iridescent1208234593-debug/idea-world)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，已修改（按实际填写）」。分享时请保留原有署名及相关声明，标明所作修改。完整条款见[法律文本](https://creativecommons.org/licenses/by/4.0/legalcode)。

## 开放数据

[文明与科研进步图谱的来源清单](civilization-atlas.md)列明使用范围、署名、原始版本和处理过程。第三方数据按原有授权使用，项目的作品声明不为这些数据增加限制。分享数据或离线版时请保留所需署名与许可。点子世界为浏览所作的译名、分组、日期排序和跨库匹配可能与上游不同，引用时请核对原始记录。

- [Polytech Tree](sources/polytech.md) 的结构化字段、[Human Tech Tree](sources/human.md) 的主节点及 [Inventions Map](sources/inventions.md) 的编选按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。相关改编索引保留署名与同一许可。
- [TechTree 数据集](sources/techtree.md)提供方为 TechTree contributors，随应用附带[完整 MIT 许可](licenses/TechTree-MIT.txt)。
- [OpenAlex](sources/openalex.md)、[Knowledge Ecosystems](sources/knowledge.md) 和 [Wikidata 结构数据](sources/inventions.md)适用 [CC0](https://creativecommons.org/publicdomain/zero/1.0/)。[历届授奖记录](sources/awards.md)按来源归档的 CC0 和 API 条款处理。

- [re3data 目录](sources/re3data.md)仅取 CC0 授权的元数据。各仓储收录的数据集分别核对访问方式、署名和再分发许可。
- 37 项[世界发展指标](sources/metrics.md)源自 The World Bank, World Development Indicators。署名包含指标记录中的提供机构。使用时保留 CC BY 4.0 声明，遵守[世界银行数据集条款](https://www.worldbank.org/ext/en/legal/terms-conditions/datasets)及第三方例外。
- [软件清单](sources/software.md)和[精选数据库](sources/catalogs.md)链接到各自来源，未随应用打包这些项目的源码、二进制或数据库内容。第三方名称与标识的权利由权利人保留。

## 天文数据和行星地图

- [银河全天图](sources/sky.md)来自 NASA Goddard Scientific Visualization Studio 的 Deep Star Maps 2020，Ernie Wright 制作。保留公开原图、坐标版本和转码方法的记录。
- [亮星数据](sources/stars.md)源自 Astronomy Nexus HYG 4.1。[筛选、换算和标注后的星表](../content/sky/stars.json)单独按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 分发，分享改编星表时请保留署名并按相同或兼容许可共享。
- [行星地图](sources/planets.md)分别使用 NASA Earth Observatory 的日间地球与夜光图、Solar System Scope 的火星图。后者适用 CC BY 4.0。截图中的第三方素材继续适用各自条款。

## 既有授权

此前按 AGPL-3.0-only 提供的代码以及按 CC BY 4.0 提供的图谱文字、文档和图像，已取得的许可继续按各自条款执行。历史许可范围可查阅[当时的授权说明](https://github.com/iridescent1208234593-debug/idea-world/blob/f4f1b911d02d8ab5ea4fcf0694e366b6459d4ef6/docs/licensing.md)。其他贡献者和第三方保留对各自作品的权利。

## 对应源码与第三方声明

分发程序时请按 [AGPL 第 4 至 6 条](../LICENSE)保留许可和相关声明，并按分发方式履行对应源码义务。修改程序并通过网络与用户交互时，须按第 13 条向所有此类用户显著提供免费获取该版本对应源码的途径。

「源代码」和「关于点子世界」提供源码入口。构建前可设置 `VITE_SOURCE_URL`，指向包含全部修改、构建脚本和锁文件的对应源码，例如部署版本的具体提交地址。发布前请核对链接，确保用户可以免费获取与实际运行版本一致的完整源码。

| 随应用打包的依赖 | 用途 | 许可 |
| --- | --- | --- |
| [MiniSearch](https://github.com/lucaong/minisearch) | 本地检索 | MIT |
| [Zod](https://github.com/colinhacks/zod) | 输入与文件校验 | MIT |
| [simple-statistics](https://github.com/simple-statistics/simple-statistics) | 计算光伏实验统计量 | ISC |
| [Lucide](https://github.com/lucide-icons/lucide) | 操作图标 | ISC 及源自 Feather 的 MIT 声明 |

版本由 [package-lock.json](../package-lock.json) 固定，通过包接口使用，未修改上游库。随应用分发的许可原文与版本见 [THIRD-PARTY.txt](../THIRD-PARTY.txt)。更新依赖后可用 `node tools/notices.mjs` 刷新并审查声明。系统字体仅按用户设备可用情况引用。

## 设计来源

[Internal Beyond](https://github.com/Sui-IB/InternalBeyond) 的单一场景与留白、[诗云](https://github.com/Cohenjikan/shiyun) 的空间浏览与条目定位用于设计研究。两者的非商业条款见 [IB 许可](https://github.com/Sui-IB/InternalBeyond/blob/main/LICENSE) 和 [诗云许可](https://github.com/Cohenjikan/shiyun/blob/main/LICENSE)。本仓库独立实现，未纳入它们的代码、贴图、数据或字体。点子库的表头、筛选与详情组织参考 [Ant Design 数据列表](https://ant.design/docs/spec/data-list-cn/) 和 [Carbon 数据表](https://www.carbondesignsystem.com/building-blocks/core/components/data-table/guidelines)。

AI 辅助编写了代码、测试、文档和图谱初稿。收录来源用于核查，关联与验证路径包含提议，未经过全面同行评审。将某项目列为参考并不表示已复现其结果或获准复制其材料。
