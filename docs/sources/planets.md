# 行星贴图来源与使用条件

三张 JPEG 均来自公开发布的卫星观测合成图或据此制作的行星地图。项目保留原始文件字节，仅更改文件名，未用生成式 AI 制作或补画。下表链接指向发布者提供的原图。随在线版或离线版再分发时请一并保留署名和使用条件。

| 仓库文件 | 发布者与作品 | 原图尺寸 | 字节数 |
| --- | --- | --- | ---: |
| [earth.jpg](../../content/sky/earth.jpg) | NASA Earth Observatory · [Blue Marble 2002，地表、海洋、海冰与云层](https://assets.science.nasa.gov/content/dam/science/esd/eo/content-feature/bluemarble/images/land_ocean_ice_cloud_2048.jpg) | 2048 × 1024，RGB | 593729 |
| [night.jpg](../../content/sky/night.jpg) | NASA Earth Observatory · [Black Marble 2016，灰度夜光](https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/144000/144897/BlackMarble_2016_01deg_gray.jpg) | 3600 × 1800，灰度 | 365655 |
| [mars.jpg](../../content/sky/mars.jpg) | Solar System Scope · [Mars 2K](https://www.solarsystemscope.com/textures/download/2k_mars.jpg) | 2048 × 1024，RGB | 750547 |

## 来源与署名

- **地球日间**。[NASA Goddard Space Flight Center，Blue Marble 2002](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/)。Reto Stöckli 制作地表、浅海和云层影像，Robert Simmon 负责海洋色彩与合成。云层和地表取自不同时段，不能用于判断实时天气。
- **地球夜间**。[NASA Earth Observatory，Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/)。Suomi NPP 卫星 VIIRS 观测，Miguel Román（NASA GSFC）提供数据，Joshua Stevens [处理影像](https://science.nasa.gov/svs/black-marble-2016/)。选用灰度版，黑色背景没有叠加彩色陆海底图。
- **火星**。[Solar System Scope，Solar Textures](https://www.solarsystemscope.com/textures/)，适用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。发布者基于 NASA 的高程与影像制作贴图并调整色彩。此处按原版分享。再使用时请保留作者、出处、许可链接，改动时标明改动。

[NASA 地球科学使用说明](https://science.nasa.gov/earth/faq/)允许未另标版权的影像再发布和复用，包括商业用途。这两张地球图的发布页未标示额外版权限制。请注明 NASA 来源，并遵守 [NASA 媒体使用指南](https://www.nasa.gov/nasa-brand-center/images-and-media/)，避免暗示 NASA 背书。本项目的代码和原创文字许可不改变上述素材的使用条件。

## 经纬方向与复核

三张图均按 2∶1 等距圆柱投影使用。上北下南，向右为东，中央经线为 0°，左右接缝为 180°。以左上角为原点，东经取正，北纬取正，归一化坐标为 `u = (经度 + 180) / 360`、`v = (90 - 纬度) / 180`。两张地球图可用同一组坐标采样。火星以[奥林匹斯山](https://planetarynames.wr.usgs.gov/Feature/4453)复核方向，东经 226° 等同于西经 134°，北纬 18.4°，约在原图 (262, 407) 像素。

| 文件 | SHA-256 |
| --- | --- |
| earth.jpg | `fb67ac030214c1891994c8f976e7f6c9cd5b0f21586aba8567250781a4fe708e` |
| night.jpg | `4d2158f59123dadf0696a1cf8909c45018a1de8d0daab40da04122a5aa7f27c6` |
| mars.jpg | `2d187f3e77a98eaa8cea5f4cc722f633c122ef170b9e94ace6b5fb6cbc3f8e01` |
