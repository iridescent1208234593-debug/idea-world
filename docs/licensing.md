# 点子世界的许可与署名

© 2026 佳霖（iridescently）及各贡献者。各自保有对其贡献的权利。

本项目按下表分别授权。[iridescently 作品使用声明](../LICENSE.md) 适用于保留权利的部分，未经另行书面许可不得以这些内容获利。该声明不向 AGPL、CC BY 或第三方许可增设限制，已有授权继续有效。

| 范围 | 授权和说明 |
| --- | --- |
| 仓库原创程序、测试、构建工具 | [GNU Affero General Public License v3.0 only](../LICENSE)，标识为 `AGPL-3.0-only`。不保证适用于特定目的。 |
| [图谱](../content/)中的原创说明、关系理由与验证提议 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，注明项目、贡献者、来源和所作修改。事实、外部链接所指材料和第三方摘录不因收录改变权利归属。 |
| [首页图像](../src/art/)与其他项目文档 | 首页两幅插画由 OpenAI 图像工具生成。未另行授权且由 iridescently 保留权利的部分适用作品使用声明。此前版本中已获的许可继续有效。 |
| [个人图形标识](../src/brand.svg)、名称及品牌 | 遵循作品使用声明。不得独立提取或复用标识，不得冒充原作者或表示获得背书。截图中的标识同样保留权利。 |
| 本机贡献及外部证据 | 署名、许可、真实性由提交者说明，导出文件或加入链接不代表自动加入共享内容许可。 |

引用原创文字时可写为「点子世界 · 佳霖及贡献者，[项目地址](https://github.com/iridescent1208234593-debug/idea-world)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，已修改（按实际填写）」。完整条款见[法律文本](https://creativecommons.org/licenses/by/4.0/legalcode)。

## 对应源码与第三方声明

「源代码」与「关于点子世界」提供源码入口和许可。分发或提供修改后的网络版本时请遵守 LICENSE，包括第 13 条。构建前可设置 `VITE_SOURCE_URL` 指向与所运行版本一致、公众可免费获取的完整源码目录，例如上游仓库的具体提交路径。默认链接指向本次开发分支，合并或删除分支前应更新。构建脚本和锁文件随源码提供。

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
