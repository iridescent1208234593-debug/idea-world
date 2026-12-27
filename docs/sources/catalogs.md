# 精选数据库与数据目录

2026 年 12 月 27 日整理。[机器可读目录](../../content/open/catalogs.json)收录 30 个入口。每项都有一个具体问题、一种可复查的验证方法和指向图谱已有主题的关联。所有关联只表示相关性（`related_to`），不据此推断技术依赖或攻克状态。

## 怎样用资料检验一个点子

- **火星永久基地**。从 NASA PDS 分别找测高与矿物光谱产品，先比较两种观测共同覆盖了多少候选区域。没有观测的部分保留空白。若要讨论能否取水，还须补充水的存在形态和可利用性证据。
- **全可再生能源与跨季节储能**。用 Ember 找出可再生发电占比高的地区，再在 OPSD 选有完整逐时数据的地区和年份，检查全年总量平衡时仍会出现多大的跨月缺口。用 ERA5 比较其他年份的风和日照条件，注明气象条件到实际出力的转换假设。各库年份、地理范围和时区须先取交集。
- **人工智能天气模型**。用 ERA5 统一格网评分，用 GHCNd 核对地面极值，用 IBTrACS 评估台风路径。三者对应不同的目标量。若基准或台站资料曾用于训练或同化，记录重叠范围，避免高估独立验证的强度。
- **知识与教育**。先以 UIS 定位学段差距，再逐课检查 MIT OpenCourseWare 对网络和材料的要求。课程资源是否可用、学生能否入学、学习质量如何，需要分别取证。

## 复核与再使用

1. 进入原站，记录检索日期、产品或版本 DOI、字段、单位、覆盖范围、筛选条件和缺失值处理。保留能复现对照的最小样本说明。
2. 留意站点条款、目录元数据、下载文件和第三方资产之间的区别。表中链接包括许可说明、数据集出处或引用指南。原站可能要求注册、限制自动请求或改变产品地址。此次按公开页面整理，未逐项测试账户下载、批量接口或实际运行表中的验证方法。
3. 提交证据时写清结果支持的范围和仍然缺少的观测。可先提供 DOI 与出处。发布数据、图片或改编材料之前，请检查各自的署名、非商业、相同方式共享及其他条件。

本目录只收录链接、标识和自行撰写的中文说明、问题与方法。原创说明按本仓库文字许可 CC BY 4.0 提供。各平台、数据集、馆藏与课件保留原有权利，未随本仓库再分发。部分机构也出现在科研仓储名录中，此处按具体验证用途编写，不应把两次出现计为两份独立证据。

## 入口与核对依据

| 原站或数据记录 | 发布者 | 核对入口 | 复用边界 |
| --- | --- | --- | --- |
| [NASA PDS 行星探测档案](https://pds.nasa.gov/) | NASA Planetary Data System | [出处或条款](https://pds.nasa.gov/datastandards/citing/) | 可免费获取公开档案，按数据集 DOI 引用并核对产品权利说明。 |
| [NASA 系外行星档案](https://exoplanetarchive.ipac.caltech.edu/) | NASA Exoplanet Science Institute · Caltech/IPAC | [出处或条款](https://exoplanetarchive.ipac.caltech.edu/docs/acknowledge.html) | 按档案要求致谢。引用具体观测时须核对原论文、数据集及其许可。 |
| [GWOSC 引力波开放数据中心](https://gwosc.org/) | GWOSC · LIGO、Virgo 与 KAGRA 合作组 | [出处或条款](https://gwosc.org/acknowledgement/) | 数据按 CC BY 4.0 发布，引用时遵循中心致谢指南。 |
| [CERN 粒子物理开放数据](https://opendata.cern.ch/) | CERN 与参与实验合作组 | [出处或条款](https://opendata.cern.ch/docs/terms-of-use) | 门户元数据与数据集为 CC0。软件、文档等另查各条目条款。 |
| [NOMAD 材料研究档案](https://nomad-lab.eu/prod/v1/gui/search/entries) | NOMAD Laboratory | [出处或条款](https://about.nomad-lab.eu/faqs.html) | 中央平台的公开数据可免登录检索，复用时逐条核对许可和作者署名。自建实例适用各自规则。 |
| [ERA5 逐小时气候再分析](https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels?tab=overview) | Copernicus Climate Change Service · ECMWF | [出处或条款](https://doi.org/10.24381/cds.adbb2d47) | 本产品标明 CC BY。下载按 CDS 流程办理，使用时注明产品、版本和改动。 |
| [NOAA GHCNd 地面站逐日观测](https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-daily) | NOAA National Centers for Environmental Information | [出处或条款](https://www.ncei.noaa.gov/pub/data/cdo/documentation/GHCND_documentation.pdf) | 可查阅逐日资料。部分供数方限制商业转发，复用前按要素、国家和来源标记核对。 |
| [IBTrACS 全球热带气旋路径](https://www.ncei.noaa.gov/products/international-best-track-archive) | NOAA National Centers for Environmental Information | [出处或条款](https://doi.org/10.25921/82ty-9e16) | 按 NOAA 要求引用数据版本、子集和论文。各机构贡献字段的使用条件须分别核对。 |
| [USGS 全球地震目录](https://earthquake.usgs.gov/earthquakes/search/) | USGS Earthquake Hazards Program | [出处或条款](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits) | USGS 自制数据在美国属公有领域，使用时标注来源。合作台网资料另查。 |
| [USGS Landsat Collection 2 陆地影像](https://www.usgs.gov/landsat-missions/landsat-collection-2) | U.S. Geological Survey | [出处或条款](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits) | USGS 自制数据在美国属公有领域，标注任务和产品版本。其他提供方资料另查。 |
| [USGS 2025 矿产品统计摘要](https://www.usgs.gov/publications/mineral-commodity-summaries-2025) | U.S. Geological Survey | [出处或条款](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits) | USGS 自制数据在美国属公有领域，注明年份并保留表注。第三方资料另查。 |
| [Copernicus Sentinel 地球观测数据空间](https://dataspace.copernicus.eu/) | European Union · Copernicus | [出处或条款](https://dataspace.copernicus.eu/terms-and-conditions) | Sentinel 数据按专门法律声明开放，须标注来源和改动。其他产品、网站素材和账户服务各有条款。 |
| [GEBCO 全球海底地形格网](https://www.gebco.net/data-products/gridded-bathymetry-data) | GEBCO · IHO 与 IOC-UNESCO | [出处或条款](https://www.gebco.net/data-products/gridded-bathymetry/terms-of-use) | GEBCO 格网属公有领域，引用时注明版次。底层测量资料另查，本产品不可用于航行。 |
| [GBIF 物种出现记录](https://www.gbif.org/occurrence/search) | GBIF 与数据发布机构 | [出处或条款](https://www.gbif.org/terms) | 逐数据集核对 CC0、CC BY 或 CC BY-NC，引用下载 DOI。图片和其他媒体单独核权。 |
| [OPSD 欧洲电力逐时序列](https://data.open-power-system-data.org/time_series/) | Open Power System Data | [出处或条款](https://open-power-system-data.org/legal/) | 按数据包、字段和原供数机构核对许可，引用所选版本。平台整理工作未统一上游授权。 |
| [Ember 全球年度电力数据](https://ember-energy.org/data/yearly-electricity-data/) | Ember | [出处或条款](https://ember-energy.org/data/) | Ember 发布的数据按 CC BY 4.0 使用，注明数据集与版本。另有标注的来源按原条款。 |
| [美国 EIA 开放能源数据](https://www.eia.gov/opendata/) | U.S. Energy Information Administration | [出处或条款](https://www.eia.gov/about/copyrights_reuse.php) | EIA 自制资料在美国属公有领域，标明来源和日期。第三方资料另计，API 按服务要求注册。 |
| [UCI 家庭逐分钟用电数据](https://archive.ics.uci.edu/dataset/235/individual+household+electric+power+consumption) | UCI Machine Learning Repository · G. Hébrail 与 A. Bérard | [出处或条款](https://doi.org/10.24432/C58K54) | 本数据集按 CC BY 4.0 发布，须署名并说明改动。 |
| [UCI 共享单车逐时记录](https://archive.ics.uci.edu/dataset/275/bike+sharing+dataset) | UCI Machine Learning Repository · H. Fanaee-T | [出处或条款](https://doi.org/10.24432/C5W894) | 本数据集按 CC BY 4.0 发布，须署名并说明改动。 |
| [OpenStreetMap 街道与设施数据](https://www.openstreetmap.org/) | OpenStreetMap 贡献者 | [出处或条款](https://www.openstreetmap.org/copyright) | 数据库按 ODbL 1.0 开放，要求署名，公开使用衍生数据库需遵循相应共享条款。地图瓦片另有规则。 |
| [UNESCO UIS 教育统计浏览器](https://databrowser.uis.unesco.org/) | UNESCO Institute for Statistics | [出处或条款](https://databrowser.uis.unesco.org/terms-and-conditions) | UIS 自有内容按 CC BY-SA 4.0 使用。第三方资料和例外项目依原标注。 |
| [MIT OpenCourseWare 开放课程库](https://ocw.mit.edu/search/) | Massachusetts Institute of Technology | [出处或条款](https://ocw.mit.edu/pages/privacy-and-terms-of-use/) | 一般适用 CC BY-NC-SA 4.0，限非商业使用并要求署名和相同方式共享。第三方及例外材料逐件核对。 |
| [Glottolog 语言与文献目录](https://glottolog.org/) | Glottolog · Max Planck Institute for Evolutionary Anthropology | [出处或条款](https://glottolog.org/glottolog) | 目录按 CC BY 4.0 使用，注明版本。书目所指向的论文、书籍和语料另行核权。 |
| [The Met 大都会艺术博物馆开放馆藏](https://www.metmuseum.org/hubs/open-access) | The Metropolitan Museum of Art | [出处或条款](https://metmuseum.github.io/) | 开放馆藏的基础数据及明确开放的公版作品图像为 CC0。使用图像前核对作品页和开放标记。 |
| [Smithsonian 开放馆藏](https://www.si.edu/openaccess) | Smithsonian Institution | [出处或条款](https://www.si.edu/openaccess/faq) | 仅对明确标记 CC0 的记录或数字资产适用，另查隐私、商标和第三方权利。 |
| [Crossref 学术文献元数据](https://search.crossref.org/) | Crossref 与登记成员 | [出处或条款](https://www.crossref.org/documentation/retrieve-metadata/) | 可复用公开书目事实，Crossref 自制元数据按 CC0 开放。摘要和全文须核对原权利。 |
| [DataCite Commons 研究成果索引](https://commons.datacite.org/) | DataCite | [出处或条款](https://support.datacite.org/docs/datacite-public-data-file) | DataCite 公共数据文件内的元数据为 CC0。外部索引、论文和数据文件另有条件。 |
| [Zenodo 开放研究成果仓储](https://zenodo.org/) | CERN · OpenAIRE | [出处或条款](https://about.zenodo.org/policies/) | 公开元数据按 CC0 提供，电子邮件地址除外。逐条查看附件许可、禁运或访问限制。 |
| [ROR 研究机构标识库](https://doi.org/10.5281/zenodo.6347574) | Research Organization Registry | [出处或条款](https://ror.readme.io/docs/data-dump) | ROR 注册表数据按 CC0 发布。外链机构网站和其他来源的研究成果另查。 |
| [OEIS 整数数列百科](https://oeis.org/) | The OEIS Foundation | [出处或条款](https://oeis.org/OEISTermsOfUse.pdf) | 可在线检索，引用请标明条目编号。批量获取、复制和再发布须查阅 OEIS 使用条款与最终用户协议。 |
