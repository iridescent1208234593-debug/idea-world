# Human Tech Tree 数据来源和改编说明

[Human Tech Tree](https://humantechtree.org/)（humantechtree.org）· [运营及内容负责人 Felix Witte](https://humantechtree.org/imprint/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。[上游的授权与编写说明](https://humantechtree.org/about/)允许在署名条件下分享和改编文本与数据。点子世界整理主节点，翻译了中文短标题、领域与阶段标签，转换了标识符和日期字段，并整理了先修关系。[改编索引](../../content/open/human.json)沿用 CC BY 4.0。再次分享请保留原作者与项目署名、来源链接、许可链接和改动说明。上游并未为本项目背书。

## 数据边界

[上游首页](https://humantechtree.org/)公开预载[图谱数据文件](https://humantechtree.org/data.a30c6e6450.js)。本次采用该文件标记的 2026 年 10 月快照。获取时核对了 [robots.txt](https://humantechtree.org/robots.txt) 对公开访问的许可，并在[站点地图](https://humantechtree.org/sitemap.xml)中找到全部 1,163 条直接链接的原文地址。未逐页访问，也未核验每项成果和先修关系。上游说明内容经 AI 辅助汇编和复查，仍可能有误，尤其需要区分已取得的成果、尚在推进的研究与未来设想。

| 上游分类 | 原始主节点 | 纳入点子世界 | 状态标记 |
| --- | ---: | ---: | --- |
| 历史成果 | 880 | 880 | `history` |
| 当前研究 | 100 | 100 | `current` |
| 开放问题 | 104 | 104 | `problem`，另有 `problem: true` |
| 未来设想 | 97 | 97 | `future` |
| 合计 | 1,181 | 1,181 | 18 个领域 |

- 仅收录高层主题。其中 18 项仅保留高层目录信息和项目入口，不收录它们涉及的 123 条先修关系。未收录具体待办步骤、技术操作、长文、参考文献全文、AI 潜力评分、网站程序和美术资源。
- `title` 为点子世界的中文译名，有时为简写。查核原意时请参照 `en` 英文名及 `url` 原条目。`category` 保留英文领域名，`tags` 依次为中文领域、中文阶段，个别条目另有上游存疑标记。
- `dateLabel` 保留上游的原日期、范围、估计或开放状态。仅 867 个历史条目有整数 `year` 用于排序，区间取首年，公元前取负值。13 条仅给出距今时长或千纪的历史记录不强行换算。研究、问题和未来设想不写入历史排序年份。状态反映快照时的编排判断，不能据此推断当前进展。
- 上游 3,480 条先修关系保留 3,357 条。`[A, B, "requires"]` 表示上游把 B 列为 A 的前置条件。删减后没有自动推导替代关系，使用时仍需查证具体历史条件。

## 复现

[导入脚本](../../tools/import-human.py)只使用 Python 标准库。默认获取固定版本的公开数据文件，在内存里核对 SHA-256 摘要后，去掉外层赋值并按 JSON 解析，不执行网页脚本。原文件的 SHA-256 为 `a30c6e64509a2d8318875cf505acd10df29eb9b97a86641acc322696e77dee38`。

在仓库根目录执行第一行可重建索引。第二行只检查当前文件，第三行使用已保存且字节未改变的源文件离线检查。

```sh
python tools/import-human.py
python tools/import-human.py --check
python tools/import-human.py --source-file /path/to/data.a30c6e6450.js --check
```

若上游改用新文件，先复核授权、数据结构、标题译名及筛选范围。更新摘要后重新生成索引，并核查所有以 `ht-` 开头的跨库链接。原站未承诺永久保留旧版下载入口。
