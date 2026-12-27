# 开源科研软件

2026-12-27 的精选快照收录 74 个 GitHub 项目，覆盖 12 个学科。136 条关联指向 92 个已有图谱节点，便于从问题走向一项能复核的小试验。每条关联都表示「可用于研究这个问题」，不表示上游作者认可该设想，也不表示存在技术依赖。

例如，从「电网级电池」打开 [PyBaMM](https://github.com/pybamm-team/PyBaMM)，按卡片中的试验比较两种负载下的可用时长。提交证据时附上模型版本、初始条件、两次放电曲线和未覆盖的工况。单体结果外推至整组前，还需核对温差和电芯一致性等因素。

## 来源与选择

- 从科学计算、材料、能源、天文、生态、教育和人文等方向选取项目，实际查询 [PyPI JSON API](https://docs.pypi.org/api/json/) 指定版本的 `info.project_urls`、`home_page` 和许可字段。示例见 [PyBaMM 发行元数据](https://pypi.org/pypi/pybamm/26.12.1.0/json) 与 [OSMnx 项目页](https://pypi.org/project/osmnx/2.2.0/)。
- 逐项访问 GitHub 仓库，记录公开路径、重定向与当次默认分支的提交号。`tools/software-projects.json` 的 `revision` 用于定位核查时的仓库内容，可能和 PyPI 发行版的源码提交不同。`previous` 记录发行页所列的旧仓库路径。`by` 使用仓库所属组织或账户和贡献者作来源标识。
- 许可采用发行元数据中的 SPDX 表达式、项目许可字段或仓库许可信息。对不明确的记录另查原文，如 [pandapower](https://github.com/e2nIEE/pandapower/blob/9860f086ccfa9b3a578b5a7c5c6a536e832fa183/LICENSE)、[WNTR](https://github.com/USEPA/WNTR/blob/dac1a15797a163105b936163a6d159a85ac59898/LICENSE.md) 和 [Open3D](https://github.com/isl-org/Open3D/blob/d40a92d1f0631093bb624a79da2f56242b1be72b/LICENSE)。卡片只标示主要软件许可。第三方组件、数据、模型和服务各自有条件，使用时需另查相应版本的授权。
- 仓库只收录来源标识、版本、链接、许可标记和独立编写的中文说明、试验建议与关联理由。未引入项目代码、原文摘要、商标图像、数据文件或模型。试验是供读者验证的提案，未在此批量运行这些软件。
- 选取范围限于可从 PyPI 追溯的公开项目，偏向 Python 生态。没有覆盖所有科研软件，也没有按热度排名。

## 复现与更新

在仓库根目录用 Python 3.9 或更新版本执行。仅最后一条命令需要联网。

```sh
python tools/import-software.py
python tools/import-software.py --check
python tools/import-software.py --check --verify-upstream
```

第一步从固定的版本、仓库路径和人工编写的条目生成 `content/open/software.json`。第二步离线检查字段、仓库去重、关联目标和文件一致性。第三步再向 PyPI 查询指定版本、仓库链接及可用的 SPDX 表达式。仓库迁移、默认分支提交及非结构化许可需人工核查。

更新时保留原包名以稳定节点 ID，逐项核实新版本涉及的仓库、许可和适用边界，修改来源清单与核查日期后重新生成。若替换项目或扩展主题，先检查图谱节点是否已被归并。
