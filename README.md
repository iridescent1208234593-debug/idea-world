# 点子世界 · Idea World

从一个问题出发，找到已有研究和开源实现，提出自己的方案，把实验结果留给下一个人。

*Explore questions across disciplines, fork an idea, and share what you tried and what happened.*

![点子世界首页，金色树冠和象牙白纸船映在湖面上](docs/home.jpg)

0.3 版的[文明与科研进步图谱](docs/civilization-atlas.md)收录 **13,601 个节点、33,639 条关系和 14,121 条来源与证据记录**。十二个领域覆盖自然与生命科学、数学、物理化学、计算、工程、能源、地球与太空、社会、教育与人文。原有 57 个点子与本地贡献仍能继续使用。

在「项目与资料 → 开放数据」浏览七组来源。搜索「显微镜」可以看到四个来源和不同的年代判断。搜索「跨季节储能」可以从开放问题跳到当代研究主题。搜索「引力波」可以同时查找科学史、研究方向与授奖记录。

![文明与科研进步图谱的十二个领域](docs/atlas.jpg)

从首页进入图谱，拖动旋转，按住 Shift 拖动平移，滚轮缩放。选择亮点可以查看直接关联。也可从「点子库」按领域、类型和关联数量筛选或排序，再通过详情右上角的「在图谱定位」回到对应节点。

## 试一条路线

1. **发现问题**　搜索「光伏供需错配」。查看午间余电与傍晚需求之间的矛盾，再沿关联找到「弹性用电排程」与「社区共享储能」。
2. **验证想法**　打开[光伏移峰实验](docs/experiment.md)，把一部分用电挪到中午，观察购电峰值如何变化。保存后，四个相关点子可以共用这一条记录。实验使用合成数据，尚未经过现场验证。
3. **分叉方案**　试着加上一条限制，例如「每户可推迟用电的时间不同」。选一个或多个来源点子，为新路线写下待验证问题、步骤和判据。分叉会保留来源版本。
4. **补充证据**　关联公开资料或实验记录，写明结果和局限。反例、失败和暂无定论的结果都可以保留。
5. **交换记录**　在「我的贡献」中导出 JSON，与使用同版图谱的人交换，或预览单条 GitHub 提案。详见[本地贡献记录](docs/contributions.md)。

点子保存在当前浏览器中。清除站点数据、更换浏览器或切换到另一个地址前，请先导出备份。JSON 包含全部本地历史和署名。打开 GitHub 填写链接会把预填内容传给 GitHub，请提前核对隐私和授权。

## 在本机运行

准备 Node.js 22.12 或更高版本与 npm。在包含 `package.json` 的仓库根目录执行以下命令。

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

打开终端显示的本机地址。开发服务和图谱均可在本机运行，无需配置数据库、模型服务或 API 密钥。当前版本尚未部署为公共网站。

### 构建离线版

```sh
npm run build
```

构建会先检查 TypeScript 类型，再生成独立文件 `dist/index.html`。可以双击该文件离线使用，访问资料原站和 GitHub 时需要联网。也可运行 `npm run preview -- --host 127.0.0.1` 预览构建结果。浏览器对本地文件的存储支持可能不同，长期编辑建议使用固定的本机地址并定期导出。仓库不提交 `dist/`。

### 运行测试

```sh
npm test
npm run build
npx playwright install chromium --only-shell
npx playwright test
```

[单元测试](tests/)覆盖图谱完整性、检索、寻路、版本冲突、文件导入和实验模型。首次运行[浏览器测试](e2e/)前需安装 Chromium 无头浏览器。测试会自行启动本机 4186 端口的开发服务，检查分叉、证据、导入导出、提案预览和窄屏触控等流程。

## 参与协作

公开仓库接受 [Issue](https://github.com/iridescent1208234593-debug/idea-world/issues/new/choose) 和 Pull Request。可以带来一条待验证的问题、一个开源实现、一份失败记录或可运行的原型。欢迎 AI 辅助开发，贡献者需说明来源与验证范围。项目接纳不同技术栈，也欢迎游戏、科学、教育、环境、硬件和社会协作等方向的方案。

个人记录不会自动同步。共享图谱通过 Git 分支和 Pull Request 人工审查后更新。参阅[贡献指南](CONTRIBUTING.md)、[点子提案模板](ideas/TEMPLATE.md)和[创意协作协议](docs/idea-collaboration-protocol.md)。

## 代码与研究资料

- [架构与数据流](docs/architecture.md) · [图谱数据类型](src/model.ts) · [本地版本与证据交换](docs/contributions.md)
- [人类文明与科研进步图谱](docs/civilization-atlas.md) · [首批 16 项开放创意与实现索引](docs/open-idea-atlas.md)
- [开放解决路径与历次调研](docs/open-solution-pathways.md) · [上游项目部署预检记录](docs/upstream-deployment-evaluation.md)
- [2026 年 12 月的五节点原型](prototypes/idea-discovery/index.html)保留早期关键词检索和提案生成实验。当前应用从仓库根目录构建。

## 许可

未经权利人另行书面许可，不得利用 iridescently 有权独立许可的原创代码、图谱文字、文档、图像和标识直接或间接获利。公开可读不代表获准转载或改编。既有授权、第三方许可和其他贡献者的权利不受影响。详见[作品使用声明](LICENSE.md)、[授权范围与署名说明](docs/licensing.md)及[第三方声明](THIRD-PARTY.txt)。

引用外部项目时应记录原始仓库、版本、许可证与修改内容。仓库公开不等于授予开源许可；未经另行书面许可，不得利用 iridescently 保留权利的原创内容获利。见[作品使用声明](LICENSE.md)。
