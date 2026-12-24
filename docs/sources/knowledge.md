# 知识生态与学术史

[点子世界的知识生态索引](../../content/open/knowledge.json)收录 487 条记录，其中学科演变 182 条、学术机构 118 条、知识传播与制度 187 条。数据来自 Enkerli 与贡献者的 [Knowledge Ecosystems: Parallel Timelines Dataset](https://enkerli.github.io/KnowledgeEcosystems/)，采用 [`a6d69c5` 版 data.json](https://github.com/Enkerli/KnowledgeEcosystems/blob/a6d69c5f12b59fdb0161c56d86da18530d3c4b3a/data.json)。[上游声明](https://github.com/Enkerli/KnowledgeEcosystems/blob/a6d69c5f12b59fdb0161c56d86da18530d3c4b3a/LICENSE)采用 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。

## 如何阅读

- `ke-e1` 对应原始编号 `e1`。每项保留英文标题、原记录行链接、起始年份、分类、地区和标签。时间线按 `start` 排列，未导入结束年份。学术思潮的起点往往是编者取值，不能当作确切的成立日期。
- 788 次原始链接经移除自链、合并双向或重复记录，得到 617 对无向关联。关联可用于发现其他条目，无法据此推断继承关系。相似标题按原 ID 分别保留。
- 388 项保留上游英文说明。另 99 项的说明以 `Canonical`、`Proposed` 或 `Seeded` 等编辑标记开头，导入时留空。原始文献依据尚不完整，研究引用前请独立核对。
- [中文标题表](../../content/open/knowledge-zh.json)由点子世界使用 AI 辅助翻译，部分近义条目根据说明区分译名。更正时请附原 ID。项目新增的原创表达按[项目授权说明](../licensing.md)处理，上游数据保留原许可。

## 重新生成

在仓库根目录运行 `python tools/import-history.py`。[导入脚本](../../tools/import-history.py)核验固定源文件的 SHA-256，检查翻译表覆盖所有原始 ID，并同时重建[授奖索引](awards.md)。首次运行需联网，此后可复用 `.playwright/upstream/` 内通过校验的缓存。
