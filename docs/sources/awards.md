# 授奖记录

数据源为 [Nobel Prize Outreach, nobelprize.org](https://www.nobelprize.org/) 提供的 [Nobel Prize API v2.1](https://api.nobelprize.org/2.1/laureates)。点子世界使用 DataHub 的 [datasets/nobel-prizes 2026.12.0](https://github.com/datasets/nobel-prizes/blob/46e70bfcfeba0f8768f6e7a1df7155f39d9893ce/datapackage.json)，取自 2026 年 12 月 18 日的 API 快照，固定使用 [`46e70bf` 版 nobel-awards.csv](https://github.com/datasets/nobel-prizes/blob/46e70bfcfeba0f8768f6e7a1df7155f39d9893ce/data/nobel-awards.csv)。

[本地索引](../../content/open/awards.json)把 1901 至 2026 年的 **1,036 条个人或机构授奖记录**按年份和奖项类别合成 **639 个节点**，包括瑞典央行纪念阿尔弗雷德·诺贝尔经济学奖。共同获奖者保留各自姓名或机构名称，同一授奖理由只列一次。每个节点链接至官方年度奖项页。

- 年份表示奖项所属年度。发现、发表或实际领奖的时间可能不同。一名获奖者可能多次获奖，不能把记录数当成不同获奖者的人数。
- 仅收录有获奖者的年份和类别。未导入奖金份额、年龄、出生地、任职机构、照片、演讲或传记。来源文件不提供图谱关系，跨库连接由点子世界另行整理。

## 许可与复现

[上游来源说明](https://github.com/datasets/nobel-prizes/blob/46e70bfcfeba0f8768f6e7a1df7155f39d9893ce/README.md#source-and-licence)标注 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。按[随快照归档的 API 条款](https://github.com/datasets/nobel-prizes/blob/46e70bfcfeba0f8768f6e7a1df7155f39d9893ce/archive/nobelprize-api-terms.html)，冲突时服务条款优先。使用时应保持数据原意，避免误导，不得以官方名称或商标为应用命名、制作标识或暗示背书。点子世界独立整理中文标题和索引，未获官方背书。再次接入服务前请查看[现行 API 条款](https://www.nobelprize.org/about/terms-of-use-for-api-nobelprize-org-and-data-nobelprize-org/)。

在仓库根目录运行 `python tools/import-history.py`。[脚本](../../tools/import-history.py)校验固定 CSV 的 SHA-256 及分组数量，同时重建[知识生态索引](knowledge.md)。应用读取本地数据，浏览时不向 API 逐项请求。网站材料和商标的授权独立于数据许可，另见[项目授权说明](../licensing.md)。
