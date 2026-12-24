# 发明索引

[本地发明索引](../../content/open/inventions.json)采用 Tristan Hotham 的 [Inventions Map](https://github.com/Tristan-Hotham/inventions-map/blob/8f10eeec485e5df39ac96f91f0b1e164b467c5fa/README.md) 编选结果。仅导入 [`8f10eee` 版 inventions_wikidata.csv](https://github.com/Tristan-Hotham/inventions-map/blob/8f10eeec485e5df39ac96f91f0b1e164b467c5fa/data/inventions_wikidata.csv)，共 **1,443 个 Wikidata 条目**，分为 11 类。未使用上游代码、地图图形或引用维基百科正文的两份 CC BY-SA 表格。

## 归属与改动

- © 2026 Tristan Hotham。[上游许可](https://github.com/Tristan-Hotham/inventions-map/blob/8f10eeec485e5df39ac96f91f0b1e164b467c5fa/LICENSE)将此选编数据列为 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。本次将分类译为中文，转换 ID，摘取名称、年份和发明者字段，并补充 Wikidata 信息。分享或改编选编数据时请保留作者、来源、许可链接与改动说明。
- Wikidata 贡献者提供的[结构化数据](https://www.wikidata.org/wiki/Wikidata:Licensing)适用 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。脚本按 Q 编号查询中文标签及简述，依次尝试 `zh-hans`、`zh-cn`、`zh`、`zh-hant`。找不到标签时沿用 CSV 原名。1,136 项的显示名与原名不同，另存原名供检索，388 项带有不同于标题的中文简述。原站其他内容另有授权，参见[项目授权说明](../licensing.md)。
- 仅 578 项有可用于排序的年份，其他条目留空。标签保留 Q 编号及至多八个发明者名称。**未导入任何坐标或地名字段。** 上游有些点以发明者出生地或来源国代替发明地点，不能由此判定发明发生在哪里。选集受语言覆盖、收录条件和署名习惯影响，不宜据此比较各地创新能力。

## 重新生成

在仓库根目录运行 `python tools/import-inventions.py`。[脚本](../../tools/import-inventions.py)读取固定 CSV，每批查询至多 50 项，使用 `.playwright/upstream/` 中的本地缓存。`--refresh` 只刷新 Wikidata 查询结果。Wikidata 会修订标签和简述，重新获取后应检查差异。本次 CSV 的 SHA-256 为 `a25f076fdd22c5c5beb570b114a5b1181370c33b420454074c78608fe53d927c`。
