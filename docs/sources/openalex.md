# OpenAlex 研究主题

[点子世界中的 OpenAlex 数据](../../content/open/openalex.json)覆盖上游 2026 年 12 月 21 日快照的全部 4,516 个研究主题。上级分类包含 4 个领域、26 个学科和 250 个子学科，共 4,796 条记录、4,792 条从属关系。这里收录分类名称、标识、层级、原站链接和精选关键词。分类层级用于发现相关研究，不能据此推断科学因果或验证状态。

例如，从[人体运动与动画](https://openalex.org/T12290)可以沿上级关系找到[计算机图形学与计算机辅助设计](https://openalex.org/subfields/1704)、[计算机科学](https://openalex.org/fields/17)和[物质科学](https://openalex.org/domains/3)。本地图谱中的路径为 `oa-topic-12290 → oa-subfield-1704 → oa-field-17 → oa-domain-3`。

## 来源与授权

- 数据提供方为 OurResearch 维护的 [OpenAlex](https://openalex.org/)。[主题与层级说明](https://help.openalex.org/data/topics/)和[历次调整](https://help.openalex.org/data/topic-hierarchy-changes/)介绍分类方法与变动。名称和父级可能随上游维护而变化。
- [OpenAlex 数据许可说明](https://help.openalex.org/access/pricing/)明确元数据按 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 开放。链接指向的论文、图像、附件等各自适用其原有授权。本次未导入论文全文、摘要、分类器代码、训练样本或模型权重。
- 原始文件为 [OurResearch 发布的 topics_current.json](https://github.com/ourresearch/openalex-topic-classification/blob/c99d2929dd28690d61b755bb78659f4fd3132b95/v2/data/topics/topics_current.json)。[分类项目的 MIT 许可证](https://github.com/ourresearch/openalex-topic-classification/blob/c99d2929dd28690d61b755bb78659f4fd3132b95/LICENSE)适用于其软件。点子世界用独立脚本读取公开分类元数据。
- 项目自行翻译了全部 280 个上级分类和 150 个相关主题。译名用于中文导航，`en` 保留英文原文，其余主题沿用英文标题。中文译名和[检索词表](../../content/open/keywords.json)由点子世界贡献者整理，含 AI 辅助翻译，适用[项目原创图谱文字许可](../licensing.md)。如需纠正译名，请同时注明 OpenAlex ID 和英文原名。

## 数据处理

每个主题的 `tags` 都包含中文子学科名称。为控制体积，3,229 个主题另保留至多四个简短英文关键词，其余只使用分类标签。研究主题和子学科按中文学科分组，学科与顶级领域按所属领域分组。每条 `parent` 关系的起点从属于终点。一个节点仅保留一个分类父级。跨来源连接由应用另行处理。

[导入脚本](../../tools/import-openalex.mjs)固定使用提交 `c99d2929dd28690d61b755bb78659f4fd3132b95`。原始 JSON 的 SHA-256 为 `05ceb7bf63175b92494f39c492df1a3a31d53ea2b1f47ea0ec06cb79df2e8849`。

在仓库根目录使用 Node.js 22.12 或更高版本。第一行只检查已提交的数据是否与固定快照一致，第二行重新生成数据。两个命令都可以在末尾传入未经改动的本地 `topics_current.json` 文件路径进行离线复现。

```sh
node tools/import-openalex.mjs --check
node tools/import-openalex.mjs
```

脚本在写入前检查文件摘要、层级数量、父节点一致性、主题 ID 唯一性和翻译表覆盖范围。升级快照时，请核对分类变动、新增与失效 ID、译名、关键词和已有跨来源连接，再更新脚本中的提交、摘要与预期数量。检索词表独立维护，不参与快照生成。
