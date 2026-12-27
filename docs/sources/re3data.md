# re3data 科研数据仓储目录

来源为 [re3data.org – Registry of Research Data Repositories](https://doi.org/10.17616/R3D) 的[公开下载页](https://www.re3data.org/data)，核对日期为 2026 年 12 月 27 日。[2026 年 12 月存档](https://www.re3data.org/export/re3data-repositories-2026-12.zip)有 3,546 份 XML 记录，[本地索引](../../content/open/re3data.json)选入 1,040 个不同仓储编号，覆盖点子世界的 10 个领域，连接到 13 个 OpenAlex 学科入口。

## 范围与访问

[导入脚本](../../tools/import-re3data.py)要求数据访问类型含 `open`，无 `endDate`，有名称且至少有一个学科代码命中本地映射。另按脚本列出的学科前缀和标题词排除部分记录。按存档文件名排序，合并名称空白后忽略大小写，同名只保留首条。这会遗漏部分跨学科或同名仓储，数量不可用于推算全球仓储总数。

- 592 条仅标记开放，448 条还标记了限制访问、延迟开放或关闭访问。访问标记描述仓储中的数据，不能代替单份数据的授权。
- 本地 `rd-100000001` 对应 [re3data 记录 r3d100000001](https://www.re3data.org/repository/r3d100000001)。可沿目录记录进入仓储，核对目标数据的版本、下载条件和许可。未逐库测试下载，也未导入库内文件。

## 学科映射与权利

每行依次保存编号数字部分、名称、本地领域、OpenAlex 学科编号、中文分类、最多六个已映射的原始学科名称和访问类型。按德国研究基金会（DFG）学科代码选择已映射的最长代码，同长度取原顺序首项。每个仓储通过一条 `classified_as` 关系连接到 `oa-field-编号`。这是点子世界为检索编写的映射，未获上游认定。只选一个入口可能掩盖其他研究方向，例如天文学归入本地空间领域，同时连接 OpenAlex 的物理与天文学。

[re3data 数据许可](https://www.re3data.org/data)将目录条目按 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 开放。网站其他内容默认适用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，另有说明的除外。库内数据、图像和软件各有许可，目录授权不会延伸到这些材料。

## 复现

在仓库根目录用 Python 3.10 或更高版本运行以下命令。脚本仅依赖标准库，会下载固定月度存档，校验通过后重写本地索引。若已有相同 ZIP，可在命令末尾加 `--archive 文件路径`。

```sh
python tools/import-re3data.py
```

本次存档的 SHA-256 为 `aa31933037b884e78b354c52d1e3442a23925c11080fe2769630509bd04cf17a`，预期输出 `re3data 1040`。如校验失败，先核对存档月份与内容。更新快照时需重新核查筛选、映射、许可和数量。
