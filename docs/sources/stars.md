# 全天亮星数据

[stars.json](../../content/sky/stars.json) 收录 HYG 4.1 中的 8,920 条亮星记录，按视星等从小到大排列。全部记录均有天球方向，其中 8,714 条可用源表距离估计三维位置。某时某地能看到哪些星还取决于观测时间、经纬度、地平线、天气和光污染。

## 署名与使用

> HYG Stellar Database v4.1 · [Astronomy Nexus / astronexus](https://www.astronexus.com/projects/hyg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。点子世界选取亮星，转换赤经单位，精简字段，排除无效距离值，补充中文常用名并排序。

本页的 CC BY-SA 4.0 授权适用于上述星表文件，项目代码与其他内容各按原有授权分发。可离线使用、分享或改编，含商业用途。再分发时请保留署名、原始来源与许可链接，标明改动，改编后的星表须按相同许可或兼容许可共享。不得另加限制或暗示上游背书。详见[上游版本和字段](https://github.com/astronexus/HYG-Database/blob/3bf37f4b2d5460e1278286320d1d62fab9b493c1/hyg/README.md)、[星表许可声明](https://github.com/astronexus/HYG-Database/blob/3bf37f4b2d5460e1278286320d1d62fab9b493c1/hyg/CURRENT/LICENSE)及[协议原文](https://creativecommons.org/licenses/by-sa/4.0/legalcode)。

## 数据字段与筛选

源表汇编自 Hipparcos、Yale Bright Star Catalog 和 Gliese 近邻恒星表。剔除太阳（`id = 0`），选取视星等 `mag ≤ 6.5` 的记录。保留星表对多星系统的分量划分，未合并相邻星点。8,920 条记录中有 8,918 组不同的赤经与赤纬，保留了上游共用坐标的记录。结果按视星等、赤经、赤纬依次升序排列。

每行结构为 `[raDegrees, decDegrees, mag, bvOrNull, nameOrEmptyString, pcOrNull, sourceId]`。

| 字段 | 含义 |
| --- | --- |
| 赤经 | J2000.0，源表 `ra` 的时数乘 15 转为度，保留至小数点后六位，范围为 [0, 360) |
| 赤纬 | J2000.0，沿用 `dec` 的角度值，北为正、南为负 |
| 视星等 | `mag` 值越小越亮。变星仅展示星表值 |
| B−V | `ci` 为蓝光星等减目视星等，40 条缺测记录保留 `null`。零是有效数值 |
| 中文名 | 为 17 颗常见亮星设置中文标签，其他记录留空字符串。以 HYG 的 `proper` 精确匹配 |
| 距离 | 单位为秒差距（pc），直接保留 `0 < dist < 100000` 的源表数值。缺失、无效或视差不可靠的 206 条记录填 `null`，不估算距离 |
| 星表编号 | 依次取源表 `hip`、`hd`、`hr`、`id` 中首个非空编号，保留星表前缀与一个空格，例如 `HIP 32349` |

本版共 8,920 个不同标识，含 Hipparcos（HIP）8,870 个、Henry Draper（HD）26 个、Harvard Revised（HR）0 个、HYG 24 个。HYG 编号是本次归档版本的内部主键，查询时用下文原表的 `id` 列。核对其他星表时也应保留前缀。天狼星为 `HIP 32349`，织女星为 `HIP 91262`，牛郎星为 `HIP 97649`，北极星为 `HIP 11767`。

坐标历元与分点均为 J2000.0。未校正岁差、自行、视差与大气折射。星名参考[香港太空馆亮星中英对照表](https://hk.space.museum/tc/web/spm/resources/teachers-corner/constellations-and-myths/glossary-of-bright-stars.html)和[夏季大三角介绍](https://hk.space.museum/sc/web/spm/resources/curators-blog/2020/08/chinese-valentine-s-day-when-altair-and-vega-meet.html)，织女一、河鼓二、勾陈一分别采用常用名织女星、牛郎星、北极星。

## 怎样读近邻分布

以太阳为中心，按距离小于或等于半径累计，25 pc 内有 397 条，100 pc 内有 3,383 条，其中 4 条恰为 100 pc。1,000 pc 内有 8,714 条。天狼星、牛郎星、织女星、北极星的源表距离依次为 2.6371、5.1295、7.6787、132.626 pc。

这些计数只覆盖亮星样本。视星等上限会漏掉许多近处的暗星，远处则更容易留下高光度恒星。距离来自星表估计，测距误差会影响近邻排序、边界计数和空间形状。源数据保留的小数位不代表测量精度。不能用这些点估计恒星总体密度。没有可靠距离的记录仍可用于天球方向显示，计算空间位置与距离分布时应排除。

## 复现

2026-12-27（UTC） 取自 [HYG 4.1 归档 CSV](https://raw.githubusercontent.com/astronexus/HYG-Database/3bf37f4b2d5460e1278286320d1d62fab9b493c1/hyg/CURRENT/hygdata_v41.csv)。原始文件的 SHA-256 为 `d9f69fd86bbf90a4e4d52b4c5c53eacfa6dfc0bfdef85bfd94f095e0bebe4ebd`。在项目根目录运行以下命令，仅需 Python 3 标准库。

```sh
python tools/import-stars.py --check
python tools/import-stars.py
```

第一条核对原始文件摘要与已保存的星表，第二条重建星表。可在任一命令后追加 `--csv hygdata_v41.csv`，使用已下载的原始文件离线运行。
