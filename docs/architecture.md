# 点子世界的图谱与本地协作

点子世界在浏览器内运行。仓库中的 JSON 提供所有人共享的基础图谱，每台设备另外保存自己的贡献历史。启动或保存时，应用把这两部分组合成一张可搜索、可寻路的图。想让新内容出现在每个人下载的版本中，需要通过代码审阅更新基础图谱并重新构建。

## 从文件到查询

```text
content/open/ ──── corpus.ts ──┐
             └── resources.ts ─┤
content/earth.json ────┐        │
content/society.json ──┼───────┴─→ seed ──────┐
content/bridges.json ──┘                      ├─→ applyChanges → Atlas → Index
localStorage 或导入文件 → 校验并重放 → Change[] ┘
```

| 入口 | 职责 |
| --- | --- |
| [model.ts](../src/model.ts) 与 [catalog.ts](../src/catalog.ts) | 定义节点、关系、来源和领域。每个领域的 `root` 指向一个现有节点。 |
| [atlas.ts](../src/atlas.ts) | 合并原始点子与[开放数据](civilization-atlas.md)，建立 ID、来源和双向邻接索引。 |
| [resources.ts](../src/resources.ts) 与 [constellation.ts](../src/constellation.ts) | 将研究资源连到学科和问题，按目标或资源类型生成[未来星图](frontier.md)。 |
| [contributions.ts](../src/contributions.ts) | 用 Zod 校验本地输入和交换文件，按顺序重放记录，检查版本与冲突，生成 GitHub 提案。 |
| [workspace.ts](../src/workspace.ts) | 读取、保存、导入和导出本地历史。保存成功后释放旧索引，用新图谱重建索引。 |

`Index.byId` 按稳定的节点 ID 查找当前内容。`sources(id)` 查找将该节点列入 `targets` 的全部资料。`links(id)` 返回这个节点的入边和出边，保留原始方向和关联理由。

**检索时**，`find` 对查询做 NFKC 归一化、转小写并去掉首尾空格。连续汉字拆成相邻双字，例如“公共协商”得到“公共”“共协”“协商”。原有点子与本地贡献使用 MiniSearch，收录标题、标签、说明、问题、验证步骤、领域与类型名称、年份、来源标题和网址。标题、标签和来源有额外权重，完整标题或 ID 命中另加高分。开放记录使用预先规范化的标题、别名、分组与来源文本匹配，包含英文多词查询和中文检索词。数据量扩大后先测扫描耗时，再决定是否建立更大的倒排索引。已有 14 条中英查询用于回归检查，其中一些表述就是标签。要评估新检索器，请另备未参与编写标签的查询和反例。

**寻路时**，`path(a, b)` 复用已建好的双向邻接表，用广度优先搜索寻找边数最少的连接，未知端点或不可达时返回空数组。查询允许逆向经过关系。例如从“公平食品供应”经“农光共用”找到“传粉昆虫计数”，可以提出农田光伏设施与传粉活动有何联系的问题。判断依赖、衍生或因果时仍须逐条核对关系方向、理由和原始资料。

## 图谱与资料库怎样定位到同一个点子

[sky.ts](../src/sky.ts) 为十二个领域分配三维坐标，按领域组织节点，用旋转和透视投影计算屏幕位置。[map.ts](../src/map.ts) 在 Canvas 上绘制关系轨迹和光点，用可聚焦的按钮承载实际节点。轨迹上的细小粒子只作装饰。总览每个领域展示 7 个入口，领域视图展示至多 23 个条目。选中后按每页 22 个直接邻居展示，可按页浏览。点子库与时间线每页 50 条，选择器保留已选项并展示最多 80 项。几何距离不代表证据强度。

[点子库](../src/database.ts)、时间线和项目资料共用同一份索引与[详情面板](../src/panels.ts)。[页面路由](../src/main.ts) 把视图、筛选、节点 ID 和详情页签写入 URL 片段。浏览器回退可以从节点图谱回到先前的筛选结果。仅保存在本机的点子还需要交换贡献记录，链接本身不包含这些数据。

## 给基础图谱添加一条可验证的方案

自然生态、能源材料、地球与太空的节点放在 [earth.json](../content/earth.json)，社会协作、知识共享、教育文化的节点放在 [society.json](../content/society.json)。跨这两份文件的关系放在 [bridges.json](../content/bridges.json)，该文件最外层是关系数组。

下面给“会说话的图表”增加一个可单独验证的子目标。把三个数组中的对象分别追加到 `society.json` 的同名数组，保留原有内容。这个片段用于编辑仓库数据，浏览器导入功能只接收贡献历史文件。

```json
{
  "nodes": [
    {
      "id": "table-headers",
      "title": "让每个数字带上表头",
      "domain": "learning",
      "kind": "method",
      "summary": "把图表转成数据表时，为每个数值标明它所属的地区和年份。",
      "question": "读者跳到表格中间时，还能说出当前数字的含义吗？",
      "test": "用读屏工具打开三张自制数据表，随机定位十个单元格，记录正确读出地区、年份和数值的次数。",
      "tags": ["读屏", "表格", "table headers"]
    }
  ],
  "edges": [
    {
      "from": "table-headers",
      "to": "diagram-text",
      "type": "subgoal_of",
      "reason": "为图表提供可读数值表时，需要让读者知道每个数值对应的行与列。"
    }
  ],
  "evidence": [
    {
      "id": "ref-wai-tables",
      "targets": ["table-headers", "diagram-text"],
      "kind": "reference",
      "title": "W3C WAI · Tables Tutorial",
      "url": "https://www.w3.org/WAI/tutorials/tables/",
      "note": "可参考表头与数据单元格的关联方法。上面的十次定位测试仍待执行。"
    }
  ]
}
```

提交前检查以下约定。

- 节点和来源共用一套唯一 ID。使用小写英文字母、数字和单个连字符，保留既有 ID。只有 `milestone` 填整数 `year`。原创点子要有来源、非空标签、明确问题和验证方法，并能沿关系接入整张图。开放条目保留上游来源，不预填验证问题和实验方法。
- `subgoal_of` 从子目标指向上层目标，`depends_on` 指向依赖项，`derived_from` 指向原方案。允许多个父节点。`alternative_to` 和 `related_to` 双向适用，只写一次。
- 同一份资料服务于多个节点时，直接扩充 `targets`。如上例，[W3C 的表格教程](https://www.w3.org/WAI/tutorials/tables/) 可以说明方法，不能替代实际测试。项目实现用 `implementation`，参考资料用 `reference`。实测记录可以标为支持、反例、暂无定论或失败，任何一类都不会自动把上层目标标成已解决。
- [图谱测试](../tests/atlas.test.ts) 检查基础数据的唯一性、类型、来源链接、关系、连通性与检索。JSON 在组装时经过 TypeScript 类型断言，未逐条调用本地贡献的 Zod 模式。只运行类型检查会漏掉数据错误。

## 本地历史和可信边界

1. 编辑器交给 `commit` 一份 `Draft`。`append` 分配记录 ID、时间，按引用顺序记下来源版本。分叉可以保留多个父节点，修订会沿用原点子的 ID。内置的[光伏实验](experiment.md)也通过这条路径保存一条关联多个节点的记录。
2. `applyChanges` 从基础图谱重放记录。`importHistory` 跳过完全相同的记录，拒绝缺失引用、同 ID 异内容、同一旧版的并行修订等冲突。整个导入通过检查后才可确认保存。分叉和证据可继续指向历史版本。具体字段见[本地贡献协议](contributions.md)。
3. 浏览器将 `idea-world/history@1` 格式的历史写入 `localStorage`，键为 `idea-world:contributions:v1`。上限为 1,000 条、UTF-8 编码后 4 MiB，浏览器实际可用空间还可能更小。读失败会暂停写入。写前检查其他标签页是否改过原值，这项检查无法保证两个同时写入的标签页互斥。
4. 导出的 JSON 包含全部本地历史和旧版内容，基础图谱与外部附件不在其中。换浏览器、改访问地址、移动离线文件或清理站点数据前，先导出备份。接收方应使用同版基础图谱。原始点子标记为 `atlas-0.2`，开放条目标记为 `open-2026-12`，无法识别沿用同一标记却改变了含义的节点。此类改动需要提供版本迁移方案。

基础资料使用不含登录凭据的 HTTPS 地址。本地证据接受不含登录凭据的 HTTP 或 HTTPS 地址。Zod 能检查结构和字段，无法确认网站内容、实验结论、署名、时间或许可。渲染外部文本时用 `textContent` 或 [esc](../src/ui.ts)，链接标签也要转义。导出前检查旧记录和地址参数中是否包含隐私信息。**打开预填的 GitHub Issue 链接就会将参数发给 GitHub**，正式发表还需另行提交。

## 开发、测试和离线构建

在仓库根目录使用 Node.js 22.12 或更高版本。

```sh
npm ci
npm run dev
```

`npm run dev` 启动开发服务器。停止它后可执行下面的检查。

```sh
npm test
npm run build
npx playwright test
```

`npm test` 运行 Vitest。`npm run build` 先执行 TypeScript 检查，再由 [Vite 配置](../vite.config.ts) 中的 `vite-plugin-singlefile` 内联脚本与样式。数据随模块一起打包，图标、许可正文及第三方声明也随应用加载。用浏览器打开 `dist/index.html` 可离线搜索、寻路、试验及保存本地贡献。外部来源和 GitHub 仍需联网。更新运行依赖时运行 `node tools/notices.mjs`，检查 [THIRD-PARTY.txt](../THIRD-PARTY.txt) 后再构建。

[Playwright](../playwright.config.ts) 使用独立的本机服务验证交互，首次运行若缺浏览器可用 `npx playwright install chromium`。另外应在断网环境打开产物，完成一次搜索、分叉、导出和重新载入，检查是否引入了必须在线下载的资源。

## 数据增加后先测什么

- 扩大样本时先测**建索引时间、内存和查询延迟**。当前已预建来源表和邻接表。进一步扩大时应复测检索、首次寻路和重建全图的成本，评估后台线程或增量索引。
- 接近容量上限时测**保存和恢复的耗时**，分别记录重放整段历史、序列化、同步写入和重建索引所需的时间。若明显影响编辑，可评估 IndexedDB 事务和可重建的阶段快照，并保留旧 JSON 的导入测试。
- 引入**远程同步**前，先定义基础图谱版本、身份、授权和冲突处理。任何自动合并都要保留来源版本、不同方案和失败记录，继续让贡献者选择是否上传。
