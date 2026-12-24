# TechTree 数据来源与改编说明

[TechTree contributors](https://github.com/yodakohl/techtree)，*TechTree: Source-backed Human Technology Dependency Graph*，固定版本 [60dd15ddfe4718fbb50189b3c96c987f64f7a601](https://github.com/yodakohl/techtree/tree/60dd15ddfe4718fbb50189b3c96c987f64f7a601)，MIT。版权归属为 Copyright (c) 2025 Tech Tree authors。随附[完整许可及免责声明](../licenses/TechTree-MIT.txt)。

[上游 CITATION.cff](https://github.com/yodakohl/techtree/blob/60dd15ddfe4718fbb50189b3c96c987f64f7a601/CITATION.cff) 将本项目明确列作 MIT 许可的数据集，[README](https://github.com/yodakohl/techtree/blob/60dd15ddfe4718fbb50189b3c96c987f64f7a601/README.md) 说明可在科研、教育和软件项目中使用 JSON 数据。本次检查的版本中没有发现另行限制七份时代数据文件使用的条款。分发时请保留上述署名、项目链接与完整 MIT 许可。数据集引用的论文、书籍和网页各有自己的授权范围，索引只收录链接。

## 选取的内容

[点子世界的 TechTree 索引](../../content/open/techtree.json)收录[上游 data 目录](https://github.com/yodakohl/techtree/tree/60dd15ddfe4718fbb50189b3c96c987f64f7a601/data)中远古、古典、中世纪、文艺复兴、工业、现代和未来七份 JSON 的 1,658 个主条目。各时代分别有 198、173、158、148、242、501、238 项。

- 1,591 项常规条目以 `tt-` 开头，后接把下划线换成连字符的上游 ID。`title` 为英语原名，界面按 ID 叠加[前四个时代的中文短标题](../../content/open/tt-early-zh.json)和[后三个时代的中文短标题](../../content/open/tt-late-zh.json)。两份译名分别覆盖 667、924 项，中文短标题作检索和阅读之用。
- 67 项仅有高层目录信息，使用单独编号 `tt-catalog-001` 至 `tt-catalog-067`，标记 `catalogueOnly: true`。中英文短标题均为概括。保留领域和时间或进展信息，只链接到上游固定版本首页。没有专题论文、技术说明、操作步骤、额外标签或上游关联。
- `category` 取自点子世界参照[上游分类](https://github.com/yodakohl/techtree/blob/60dd15ddfe4718fbb50189b3c96c987f64f7a601/data/taxonomy.json)划分的 14 个中文大类。上游未为每条数据提供唯一主类。常规条目有 575 项按首个上游专业领域映射，另 1,016 项按名称逐项归类。`tags` 保留时代和已有的上游领域名，便于查找跨领域内容。
- 常规条目的 `url` 指向该提交下对应的 `tech/{id}.html` 文件。上游部署的部分独立条目页在抽查时返回 404，因此采用 GitHub 文件页。已核对该版本目录中的条目文件路径。
- 1,362 条非预测常规条目附有 `citation`。选取上游标为 `source_checked` 的记录中首个明确支持条目本身的 HTTPS 地址，排除夹带凭据或格式不合要求的链接。不同条目可能引用同一份资料。已检查链接结构，未逐条复核网页可达性、授权或证据强度。未复制原文、长描述、路线图、网站代码或视觉素材。

## 时间与关系

`history` 为历史记录，共 1,390 项。上游标为新兴技术的 29 项使用 `current`，已知年份只表示上游记载的首次出现时间。另有 239 项 `future`，其中 238 项来自未来时代，1 项是现代记录中标为预测的自主车辆技术。未来设想仅用 `dateLabel` 标注预测或参考年，不写入时间线排序年份。

1,221 项有 `year` 排序值，公元前取负值。十年、世纪和千年尺度的日期在 `dateLabel` 表明粒度。198 项上游标注定年存疑的历史记录仅保留时间说明。按时代或粒度划分的记录不能用来确定某项发明的精确时间或唯一发明人。

依据[上游数据说明](https://github.com/yodakohl/techtree/blob/60dd15ddfe4718fbb50189b3c96c987f64f7a601/docs/DATA_COVERAGE.md)使用 `dependencyEdges`，不重复读取兼容字段 `prerequisites`。仅对两个端点都属于常规条目的关系作转换。

| 上游关系类型 | 条数 | 本库表示 |
| --- | ---: | --- |
| `required` | 337 | `[A, B, "requires"]` 表示上游列 B 为 A 的前置条件 |
| `enabling` | 2,748 | `related` |
| `historical_predecessor` | 469 | `related` |
| `accelerates` | 10 | `related` |
| `common_dependency` | 169 | `related` |
| `commercial_or_scaling_dependency` | 127 | `related` |
| `speculative` | 835 | `related` |

4,695 条关系中，4,358 条仅供关联浏览。历史先例、促进因素、共同背景、商业化条件和推测都不能据此认定为必要条件。需进一步查证时请回看上游对具体关系的说明。

## 重新生成

[导入脚本](../../tools/import-techtree.py)使用 Python 3.10 以上的标准库。默认从固定版本获取七份数据和完整 LICENSE，分别核对原始字节的 SHA-256。只解析 JSON，不执行上游项目程序。第一行命令更新索引和许可，第二行只读检查。第三行可使用未更改换行符的本地源码快照离线核对。

```sh
python tools/import-techtree.py
python tools/import-techtree.py --check
python tools/import-techtree.py --source-dir /path/to/techtree --check
```

升级前请检查授权、原始数据格式与领域变化，核对目录编号、中文短标题及跨库引用关系。索引按 ID 排序，每条记录和关系各占一行。
