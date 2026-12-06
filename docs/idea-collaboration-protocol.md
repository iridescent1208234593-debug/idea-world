# 创意协作协议 / Idea Collaboration Protocol v0.1

Treat ideas like code, not as centrally assigned tasks. 点子是可贡献、版本化、分叉、组合及复用的资源。

| Git/GitHub | 点子世界 |
|---|---|
| Repository | 可独立维护的创意集合 |
| Issue | 新点子、未解问题或改进建议 |
| Commit | 一次带署名、时间、理由的创意修订 |
| Branch / Fork | 独立尝试另一条实现路径，保留共同祖先 |
| Pull request | 提议合入新点子、证据或关系，供维护者及社区审查 |
| Merge | 经审查整合互补内容，保留历史与贡献来源 |
| Release | 可复现的成果快照；不等同于宏观目标已解决 |

## 最小贡献流程

1. 搜索已有点子；相似不是相同，不自动删除、合并或限制独立探索。
2. 贡献者自行提出构想，记录目标、来源、作者与许可；公开前检查隐私。
3. 选择补充已有节点、关联相似节点、分叉为新方案，或创建独立节点。
4. 将具体论文、代码、原型、测试或失败证据关联到节点；状态与证据分别记录。
5. 通过 PR 审查，保留版本历史及署名。维护者只审查结构、证据与授权，不垄断创意方向。允许不同维护者管理不同领域。

## 最小数据协议

节点字段：id、title、description、status、contributors、sources、license、revision、derived_from。关系独立记录 source_id、target_id、type、evidence、confidence。关系类型：similar_to（相似）、subgoal_of（子目标）、depends_on（依赖）、alternative_to（替代）、derived_from（衍生）、implemented_by（实现）、supported_by（证据支持）。允许多父节点和跨领域关系。

贡献状态：提出、讨论、候选验证、部分实现、已验证、失败/被反驳。一个技术模块完成并不代表上层目标完成。AI 可建议匹配及拆分，人类或授权维护者确认；独立验证与竞争方案应当保留。

## 当前最小实现

现有 GitHub 仓库本身即是第一版协作后端：Issue 提案、分支或 Fork 独立探索、PR 合并、Git 历史溯源。仓库暂为私人，因此只有获得访问权限的贡献者能够参与。尚未实现开放注册、多人实时协作或自动语义检索。未来是否公开与采用何种许可，由维护者决定。
