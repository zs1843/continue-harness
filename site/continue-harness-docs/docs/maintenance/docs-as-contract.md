# 文档维护规则

本页列出需要同步更新文档的改动类型，以及文档站的构建检查命令。

## 必须更新

- CLI 命令、参数、输出或默认帮助变化。
- `create` 或 `init` 生成内容变化。
- `.continue-harness/project.yaml` schema 或配置语义变化。
- Profile、Platform、Stack 能力变化。
- Agent Skill 读取顺序或工作流变化。
- Doctor 检查、verify mode、报告格式变化。
- OpenAPI、UI System、Design Token 等专项能力变化。
- 当前状态、限制或 roadmap 变化。

## 无需更新

- 纯内部重构，没有行为变化。
- 测试实现方式调整，用户可见结果不变。
- 拼写、格式化和局部代码风格修复。

## 变更习惯

提交 Harness 行为改动时，把相关文档改动放在同一个 PR 或同一组提交里，使文档改动和代码改动一起进入验收。

## 事实核对

描述当前行为前，先查实现和对应回归测试，再核对 CLI 帮助。计划、目录名称、配置示例和历史成功记录都不能单独证明能力已经实现。将来要做的内容只写入路线图，不写成当前能力。中英文同路径页面应同步修订相同事实与限制。

| 文档主题 | 仓库中的核对依据 |
| --- | --- |
| 命令、参数、默认行为和写入范围 | `packages/cli/bin/fe-harness.mjs`、CLI 帮助、`tests/cli-help.test.mjs`、`tests/init.test.mjs`、`tests/project.test.mjs` |
| 配置类型和模式执行规则 | `schemas/project.schema.json`、`packages/core/src/config.mjs`、`tests/config.test.mjs` |
| 验收范围、缺失证据和报告失效 | `packages/core/src/acceptance.mjs`、`packages/core/src/verification-context.mjs`、`tests/verify-scope.test.mjs`、`tests/generic-closure.test.mjs`、`tests/resume.test.mjs` |
| Doctor 与示例诊断 | `packages/core/src/doctor.mjs`、`examples/uni-app-h5-minimal/` 的实际 Doctor 输出 |
| 分发包检查 | `packages/core/package.json`、`packages/cli/package.json`、`scripts/check-pack.mjs` |
| 缓存与归档证据 | `scripts/check-safety.mjs`、`scripts/check-evidence.mjs`、`.continue-harness/evidence/archives.json` |
| 自动化检查入口 | 根 `package.json`、`.github/workflows/ci.yml`；配置了步骤不代表某次 CI 已执行成功 |
| 真实项目结果 | [Pilot 记录](../showcase/real-project-pilot.md)、公开 JSON 摘要及仓库本地证据包 |

构建通过只证明页面可构建，不能保证能力描述、翻译或示例都正确。回归测试通过也只覆盖已有用例；真实项目结论必须标注运行日期、源码版本、配置及未验证项，不能把仓库修复自动算作 Pilot 复验。

## 检查范围

在仓库根运行：

```bash
pnpm test
node packages/cli/bin/continue-harness.mjs version
pnpm check:schema
pnpm check:safety
pnpm check:evidence
pnpm pack:check
pnpm docs:build
```

`pack:check` 先生成 Core 和 CLI tarball，再在仓库外、关闭 hoist 的临时项目中分别进行离线生产依赖安装。它复用当前已安装的 `yaml` 内容打成本地包，检查 Core 导入、CLI 版本、默认项目创建（跳过项目依赖安装）及 Intake 读取。这是隔离打包 smoke，不是从 registry 全新安装、发布或所有 CLI 路径的验证。

涉及最小示例时，在 `examples/uni-app-h5-minimal/` 运行 `node ../../packages/cli/bin/continue-harness.mjs doctor --json`。Doctor 的整体 `passed` 可以同时包含未配置项或待确认的样式候选，应保留这些结果；它不代表示例已完成 Intake、任务验收或视觉验收。

## 缓存与历史证据

VitePress 的 `cache/`、`.temp/` 和 `dist/` 是生成内容，不作为源码或运行证据跟踪；`check:safety` 检查这些受限路径。真实 Pilot 的历史报告和源码副本保留在 `.continue-harness/evidence/`。其中两个大型 `commands.ndjson` 已以同路径加 `.gz` 的形式归档，原始与压缩文件的字节数和 SHA-256 记录在 `archives.json`，`check:evidence` 同时核对压缩文件及解压后的内容。归档改变存储形式，不改变原始报告或 Pilot 结果。

## 构建检查

```bash
cd site/continue-harness-docs
pnpm docs:build
```

本地没有安装文档依赖时，在上述文档目录运行 `pnpm install --ignore-workspace --frozen-lockfile`；工作区测试 `pnpm test` 在仓库根目录执行。
