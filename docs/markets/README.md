# SideChat Plus 发布与市场投稿

[English](README.en.md) · [查看各目录的公开投稿回执](submissions.md) · [安装说明](../../README.md#安装) · [Desktop 验证记录](../verification-0.2.0.md)

核对时间为 2026-12-13，目标版本为 0.2.0，实测环境为 macOS 上的 DeepSeek Harness Desktop 0.3.0-rc.1。本文记录本项目的发布流程，不随插件安装。源码和历史提交按 MIT 许可开放。

## 要发布什么

- **组合包（Bundle）** 是安装单元。项目的 `package.json` 通过 `dsh.bundle.patch` 声明 `cordis.patch.yml`，加载宿主和前端。`.tgz` 只装增强包。macOS ZIP 的安装器另行检查和补齐官方能力。已用 ZIP 安装的人不需要重复安装。
- **插件索引（Plugin index）** 是供“发现”页读取的目录。根据 [Harness 插件索引文档](https://deepseek-harness.github.io/deepseek-harness/guide/plugin-market)，宿主默认不预设索引源。发布自己的 `index.json` 后可以给出直接订阅地址。它和第三方市场审核分别跟踪。
- **社区市场** 的目录由各自的维护者收录。一个来源可被多个客户端和站点使用。优先处理日常 Desktop 使用的 [DSH Market](https://github.com/dsh-market/dsh-market/blob/main/README.zh.md)，该客户端与 dshmarket.com 共同使用 awesome-dsh-plugin 的列表。

## 发布前检查

1. 发布仓为 [leliu/dsh-sidechat-plus](https://github.com/leliu/dsh-sidechat-plus)，使用原始提交历史。核对 `repository.url` 与实际 GitHub 地址一致。日常会话、个人设置、缓存和凭据不得混入源码、示例或发布附件。
2. 选择真实的发布仓和版本。核查 `private`、`license`、根目录 LICENSE、`engines.dsh`、`dsh.bundle.patch`、`dsh.catalog`、`locale/{zh,en}.json` 中的 `meta.detail`。加入实际可执行的安装命令和测试版本。DSH Plugin 的授权行已写进中文 README。没有选定许可时，`NOASSERTION` 只用于本地草稿。
3. 在干净目录执行 `npm ci --ignore-scripts`、`npm run format:check`、`npm test`、`npm run test:locale`、`npm run test:desktop` 和 `npm run bundle`。给 `DSH_SETUP_ZIP` 传刚生成的 ZIP 后执行 `npm run test:setup`。发布仓需跟踪 `dist/client.js`，确保不运行安装脚本也能启动。构建前后应无版本或产物漂移。
4. 提交可独立安装的发布源码，固定完整 40 位提交号。主题用 `dsh-plugin`、`deepseek-harness`、`dsh-bundle` 和平台相关标签。检查是否已有同名包、同仓库条目或待审投稿。每次写 GitHub 前先用 `gh api user --jq .login` 复核账号。
5. 在发布仓根目录运行 `npm run market:index -- "$SHA" index.json`。若已有索引，先输出为新文件并审核差异。用 `npm run market:check -- index.json "$SHA"` 让 Desktop 自带解析器核查两种来源地址、固定版本和中英文详情，还可以传入解压的 tgz 包目录作为第三个参数。单独提交索引，避免提交号自引用。GitHub 原始文件订阅地址指向默认分支的 `index.json`。
6. 发布标签与源码提交对应的 GitHub Release，附上 `SideChat-Plus-0.2.0-macOS.zip`、`dsh-sidechat-plus-0.2.0.tgz` 和 `SHA256SUMS`。从公开地址重新获取并核对校验值。用临时 `DSH_HOME` 验证实际公开安装路径，验证后才在稿件中标记成功。不要把本地预演的提交号、内部链接或临时文件路径当作公开可安装地址。
7. 若发布 npm，先验证身份和命名归属，核对 `npm pack` 的文件清单及哈希。用确切版本复测公开 registry 的包。除非验证成功，所有稿件保留 npm 未发布状态。首次发布或更新时注意用户包管理器对新版本的时间限制。

## 复查两种发现入口

仓库根目录的 `index.json` 固定到 v0.2.0 的发布提交。使用 macOS 上安装好的 Desktop 0.3.0-rc.1 测试发布版本时运行以下命令。

```sh
SHA=$(git rev-parse 'v0.2.0^{commit}')
npm run market:check -- index.json "$SHA"
DSH_CHECK_PUBLIC_INDEX=1 npm run market:check -- index.json "$SHA"
```

第一条检查命令使用本地索引，第二条从 HTTPS 和 Git 两个公开地址读取。两者都在临时环境里调用 Desktop 的搜索服务，用空白插件列表模拟首次发现，核查中英文关键词、筛选和推荐安装版本。联网测试还会把详情页返回的两份说明与发布提交上的原件比较。仅在网络需要沿用已有环境代理时，给联网命令加 `NODE_USE_ENV_PROXY=1`。刚更新索引时如遇缓存，先比较远端与本地内容，稍后重试。测试不会添加日常索引或安装新插件。

## 生成待审材料

DSH Market 的卡片使用 [180 像素 PNG](icon-180.png)。在仓库根目录用 `rsvg-convert -w 180 -h 180 -o docs/markets/icon-180.png icon.svg` 从插件原图导出。先把文件发布到 GitHub，再给该市场的 YAML 加上 `icon` 字段，指向已核验的原始图片地址。其他目录单独核对支持的字段。

```sh
node docs/markets/drafts.mjs "$PUBLIC_CHECKOUT" "$SHA" YYYY-MM-DD "$NEW_OUTPUT_DIRECTORY"
```

日期填实测日期。命令读取指定提交并写入新目录，不连接外网，不创建 Issue 或 PR。对本地私有预演快照加 `--preview`，输出仅用于格式检查。所有勾选项默认留空。目录规则更新后，以各站实际模板和验证脚本为准。

| 目录 | 提交入口及要求 | 本地预检 |
| --- | --- | --- |
| [DSH Market](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/contributing.md) | 仓库创建满 24 小时并有 `dsh-plugin` 主题。PR 只新增 `data/plugins/owner__repo.yml`。 | 核对 owner、地址、session 分类、双语单行简介和 Release 文件名 |
| [开放插件市场](https://github.com/polang233/dsh-plugin-index/blob/main/.github/CONTRIBUTING.md) | 插件收录 Issue。给出完整 SHA、版本、原生清单和补丁。Git 模式需在仓库内含预构建前端。 | 对照双语 Issue 模板和固定链接 |
| [DSH Plugin](https://dsh-plugin.org/zh/submit) | README 中按站点要求放收录声明，添加主题，在 [插件仓库](https://github.com/dshplugin/dsh-plugin-hub/issues) 提交 Issue。GitHub 版可列在网站，内置一键安装要求已核验的 npm 包。 | 检查分类、安装命令、许可和自查项 |
| [DSHPlugin.net](https://github.com/coolbat/awesome-dsh-plugins) | 提交候选 Issue，提供同一提交的清单、补丁、仓库和包许可、安装脚本及权限说明。 | 对照要求检查固定来源和能力说明 |
| [AllDSH](https://github.com/alldsh/submissions) | 主题供自动索引。精选层另提一次 Issue，安装命令和 dshTarget 需在公开说明中出现。 | 核对 160 字符以内的英文简介和表单 |
| [losebird 插件市场](https://github.com/losebird/dsh-plugin-market/blob/main/docs/SUBMIT.md) | PR 单独增加 `registry/curated/dsh-sidechat-plus.json`。需要 SPDX 许可和 npm 包名或公开 tgz。 | 使用上游 validate 脚本和屏蔽列表验证候选条目 |
| [DSH Works](https://github.com/dshworks/awesome-dsh-plugins/blob/main/CONTRIBUTING.md) | 在 `data/plugins.json` 追加条目，核对验证日期和测试版本，再按上游脚本生成配套文件。 | 在上游数据副本执行 validate、render 和 render --check |
| [DeepSeek Harness Plugins](https://github.com/cccakeee/awesome-dsh-plugins/blob/main/docs/CONTRIBUTING.zh-CN.md) | 按指南核对 CSV 和 README，附风险及安装证据。 | 校验 13 列、分类、仓库去重和 README 表格 |
| [beancookie 目录](https://github.com/beancookie/awesome-dsh-plugin) | 中英文 README 同步增加会话与消息条目。 | 两个分区及仓库去重 |
| [DSH Go](https://github.com/ccch1mneyyy/dsh-go-market) | 需要 OSI 开源许可和精确的公开 npm 版本。一次 PR 只交一个清单。 | 对照上游 JSON Schema 验证。未发布 npm 时不能完成远端包检查 |

## 其他入口与去重

- [DSH Plugin Registry](https://dshplugin.app/zh/submit) 只需公开项目网址。[DeepSeek Harness Hub](https://dpharness.com/submit) 可填 GitHub 地址和公开昵称。两者联系邮箱可选，不需要提交个人资料、日常会话或设置。
- [DSH Marketplace](https://dshmarketplace.dev/zh/submit) 同步公开主题和上游索引。[推荐列表](https://github.com/DshMarketPlace/awesome-dsh-plugin/blob/main/CONTRIBUTING.md) 另有提交数量和资格说明。按真实提交历史申报，避免重复投稿。
- [DSH Plugin Shop](https://github.com/LivXue/dsh-plugin-shop/blob/main/CONTRIBUTING.md)、[DSH Market Pro](https://github.com/bruc3van/awesome-dsh-plugin-pro)、[Plugin Radar](https://github.com/AdamPlatin123/dsh-plugin-radar)、[DSH Plugins Marketplace](https://github.com/bradeGithub/DSH-Plugins-Marketplace)、[2BingLing 市场](https://github.com/2BingLing/dsh-market) 等按主题或聚合目录扫描。记录公开主题及实际检索结果，自动发现的资格与实际收录分开登记。
- [Plugin DSH](https://www.plugin-dsh.com/zh/submit)、[DSH Plugins](https://dshplugins.ai/submit) 和 [dshpacks](https://www.dshpacks.com/submit/) 有邮件或联系表单流程。涉及联系信息时使用用户指定的公开地址，不从 Git 提交、账号或日常配置推断。
- 提交后保存受理链接和返回状态。分别记录已提交、待审核、已合并、网站已检索到、Desktop 可安装等阶段。预检通过不能证明已收录。
