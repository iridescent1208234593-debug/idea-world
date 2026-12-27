# 银河全天图

[starmap.webp](../../content/sky/starmap.webp) 取自 [Deep Star Maps 2020](https://science.nasa.gov/svs/deep-star-maps-2020/)，由 NASA Goddard Scientific Visualization Studio 发布，Ernie Wright 制作。按 [NASA SVS 使用说明](https://svs.gsfc.nasa.gov/help/)，没有另行标注的 SVS 内容属于公有领域。使用时请保留来源，不得暗示 NASA 为本项目背书。

## 画面里有什么

NASA 综合 Hipparcos-2、Tycho-2、Gaia DR2 等星表中约 17 亿颗恒星的位置、亮度和颜色，绘制了这幅全天图。星带与暗区来自这些观测数据。项目分发一张转码后的图和一份独立的 [HYG 亮星表](stars.md)。只有亮星表中的记录可以逐一查询。图像没有附带全部原始测量值。

- 采用赤道坐标版本，等距圆柱投影。赤经 0 时位于图像中心，向左递增，北天极在上。向量与像素的双向变换见 [celestial.ts](../../src/celestial.ts)。天球相机按短边视场投影，屏幕每条视线按天球方向取样。银心方向参考 [Chandra 的 Sgr A* 坐标](https://www.chandra.harvard.edu/photo/2024/football/index.html)。
- 「真实星空」叠加具有相同赤经赤纬投影的 HYG 亮星，使用视星等调整大小，以 B−V 色指数近似区分冷暖。屏幕上的光斑、亮度与颜色做了显示增强，不能据此测光。两份星表的来源、分辨率及处理方法不同。
- 「星际距离」用太阳为原点，将星表的秒差距按每秒差距约 3.26156 光年换算，按天球方向放入同一线性三维坐标系。距离环在天球赤道平面上，筛选边界是球面。投影有透视缩短，读数以选中记录为准。[ESA 对距离单位的说明](https://www.esa.int/nb/articles/about-us/directorates/science/gaia/cosmic-distances)。
- 「探索目标」与「全部资源」使用同一幅全天图作为远景。前景的地球、火星和研究节点为知识导航，未按天体位置或轨道排列。[行星素材与署名](planets.md)另列。

## 从公开原图复现

下载 [4K 赤道坐标 OpenEXR 原图](https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004800/a004851/starmap_2020_4k.exr)，保存在仓库外。原图 35,997,085 字节，SHA-256 为 `69b841cd048c2ef35543eb1c5819b322530e78aa4b0cab97ec1de3ef56a4ddcd`。

用支持 OpenEXR 和 libwebp 的 FFmpeg 将线性颜色转换到 sRGB，保留 4096 × 2048 的尺寸与原方向。将命令中的输入路径替换为本地原图位置。

```sh
ffmpeg -apply_trc iec61966_2_1 -i starmap_2020_4k.exr -frames:v 1 -c:v libwebp -quality 95 -pix_fmt yuv420p content/sky/starmap.webp
```

构建时图像与星表嵌入离线 HTML。打开网页不需要天文数据服务、定位权限或 API 密钥。星图来源按钮可查看图像、星表与行星的署名。
