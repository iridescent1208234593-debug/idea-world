# 上游项目部署预检 / Upstream deployment evaluation

2026-12-07。三个候选均未成功部署。当前执行环境的 Node.js 为 v22.16.0，Python 为 3.13.5；没有 Docker。对三个仓库分别执行 git ls-remote，均因无法解析 github.com 失败；未获得完整源码或安装依赖。

| 项目 | 官方安装路径 | 验收目标 |
|---|---|---|
| [IdeaMiner](https://github.com/dykuang/idea-manager) | Python 3.11+、Node LTS、SQLite；pip requirements、npm ci、python launcher.py；本地核心功能无需 API key。Apache-2.0。 | API /api/health、网页 HTTP 响应、后续创意 CRUD、关系、导入导出 |
| [Humanet](https://github.com/TheFakeCreator/Humanet) | pnpm、Node、Next.js、Express、MongoDB；独立随机 JWT 密钥；默认前端 3000、后端 5000。README 声明 MIT，具体许可文件及依赖待核验。 | 注册、创建创意、分叉、谱系查询 |
| [Solve at Home](https://github.com/solveathome/platform) | Docker Compose、Postgres 5434、Node、项目种子与研究镜像；开发服务 8600，本地测试令牌。MIT。 | 项目、任务认领、成果及独立验证；不得接入真实捐赠者或调用付费模型进行初测 |

## 独立测试分支

`lab/upstream-deployment-smoke` 已提交 `.github/workflows/upstream-smoke.yml`，提交 `9d5fdb70a146d6ddab6b71ccec245e8b3fbaa93a`。流程只针对 IdeaMiner，使用临时 Linux runner、容器构建、无仓库令牌权限、不检出私人仓库、不传入 API key，运行阶段隔离网络。限制单次 12 分钟。GitHub 未返回该提交的 push workflow 运行记录时，不可视作构建或健康检查已执行。此流程尚未经运行验收；需确认 Actions 触发与账户配额后再试。

未修改现有线上服务器、仓库可见性或主分支应用源码；没有可访问的自建部署地址。
