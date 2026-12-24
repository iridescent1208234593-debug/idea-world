# Polytech Tree 数据来源与处理说明

[Polytech Tree](https://github.com/secwind7/polytech-tree) · secwind7 与项目贡献者 · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。点子世界选取结构化字段，转换标识符与日期显示，合并重复关联，并重新组织为[可检索的历史索引](../../content/open/polytech.json)。

固定上游版本为 [`51d6e1f5141e8487227dc48871e05032d226d0b4`](https://github.com/secwind7/polytech-tree/tree/51d6e1f5141e8487227dc48871e05032d226d0b4)。输入文件是 [techs.json](https://github.com/secwind7/polytech-tree/blob/51d6e1f5141e8487227dc48871e05032d226d0b4/data/techs.json)、[categories.json](https://github.com/secwind7/polytech-tree/blob/51d6e1f5141e8487227dc48871e05032d226d0b4/data/categories.json) 和 [eras.json](https://github.com/secwind7/polytech-tree/blob/51d6e1f5141e8487227dc48871e05032d226d0b4/data/eras.json)。

[上游数据许可](https://github.com/secwind7/polytech-tree/blob/51d6e1f5141e8487227dc48871e05032d226d0b4/LICENSE-data.md) 将结构化字段与中文摘要分别授权。本次仅提取 CC BY 4.0 结构化内容，未收录涉及 CC BY-SA 4.0 的 `desc`、维基百科正文、研究笔记、上游程序或视觉素材。链接指向的内容保留各自许可。再分发本索引时请保留项目署名、原始链接、许可链接与修改说明。

## 覆盖范围

| 项目 | 数量和处理 |
| --- | --- |
| 条目 | 全部 3,862 项，含中英文名称，分属 22 个领域、11 个时代 |
| 技术与知识的类型 | 工艺 1,361 项、器物 1,143 项、原理 710 项、制度 461 项、媒介 187 项 |
| 年代 | 排序年份从公元前 30 万年至 2024 年，75 项另有区间，23 项有定年争议。区间和争议可同时出现 |
| 参考入口 | 3,809 项根据 `wikiEn` 生成对应条目链接，53 项缺少此字段的有效值，回到固定版本的技术数据文件 |
| 直接关系 | 11,054 对，包括 4,962 条有向前置关系和 6,092 条其他关联。每个条目至少有一个邻居 |

## 怎样解释一条记录

- ID 为 `pt-` 加上游 ID，并把下划线换成连字符。查找原记录时去掉前缀，再把连字符换回下划线。例如 `pt-solar-cell` 对应 `solar_cell`。
- `title`、`en` 来自 `name`、`nameEn`。`category` 采用上游领域的中文名。`tags` 前两项依次是时代名称和类型，后续是保留原顺序的去重别名。来源网址由原条目名编码生成，未逐页核对链接可用性和历史结论。
- `year` 保留编者的整数估值，负数指公元前。展示年代时优先读 `dateLabel`，有区间时展示起止年，其余按 `year_basis` 标明约年、所取时代起点或定年争议等。“编者定年”对应上游的 `batch_asserted`。例如“火”使用史前时代的起点来排序，无法据此判断人类首次用火的确切年份。
- `[A, B, "requires"]` 表示上游将 B 列为 A 的前置条件。上游共列出 8,866 条 `related`，合并双向重复后有 7,428 对。其中 1,336 对已有前置关系，优先保留有向的前置关系。余下的 `related` 两端按 ID 排序，任一端都可用于查找。关系体现上游编排判断，验证历史因果仍需查原始资料。

## 重新生成

[导入脚本](../../tools/import-polytech.py) 只使用 Python 标准库。在仓库根目录运行以下命令，第一条覆盖索引，第二条只比较内容。

```sh
python tools/import-polytech.py
python tools/import-polytech.py --check
```

两种模式默认从固定提交读取三个文件，分别核验 SHA-256。可加 `--data-dir /path/to/polytech-tree/data` 使用保持原始字节和换行符的本地文件。节点按年份和 ID 排序，关系按端点和类型排序，每个对象或关系独占一行。

升级时先复核新提交的许可和字段定义，再更新脚本中的提交号和文件摘要。检查 ID 是否仍与现有跨来源链接相符，复核新增、移除和变更的关系，并同步更新本文的覆盖统计。
