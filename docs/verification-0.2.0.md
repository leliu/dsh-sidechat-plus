# SideChat Plus 0.2.0 双语验收

[English](verification-0.2.0.en.md) · [49 项功能对照](acceptance.md) · [正式下载与校验](#正式下载与校验)

2026 年 12 月 13 日，macOS，DeepSeek Harness Desktop 0.3.0-rc.1。日常窗口测试先用本地候选版 [4a97a27](https://github.com/leliu/dsh-sidechat-plus/commit/4a97a274196c8ee79c10d8a81bf79bf1785164f9)。[中文说明](../README.md)和[英文说明](../README.en.md)随安装包提供。

## 日常桌面窗口

用现有资料目录从 0.1.0 升级，保持插件运行。整个验证过程没有用浏览器代替桌面窗口，没有另发模型请求。对真实对话的收发验证沿用 [0.1.0 双向测试](verification-0.1.0.md) 的结果，本轮核对已有记录和语言切换。

| 操作 | 实际结果 |
| --- | --- |
| 正常退出，运行更新器并重开 | 旧安装升级到 0.2.0。安装的 28 份文件与当时的候选版 tgz 逐个一致。官方 SideChat 和增强包各注册一次。原有九项依赖和本地链接均保留。 |
| 从中文切到英文 | 会话列表、范围筛选、收发记录、历史引用、文本附件、单次模型、转发与分支目录选择均显示英文，未确认发送或创建分支。 |
| 比较切换前后结果 | 当前文件夹的 12 个会话编号及顺序一致，7 条收发记录的编号及顺序一致。保留原中文标题和正文、选中的侧聊、未发送的引用草稿。 |
| 检查官方组件 | 两种语言下，官方侧边对话、会话查询、消息投递和原生分支均已启用。 |
| 英文冷启动和详情页切换 | 插件详情显示 v0.2.0 和英文指南。切回中文后，同一页显示中文指南。UI 中已经插入的引文使用宿主创建时的移除按钮标签，重开后读到相应语言。 |
| 恢复偏好再启动 | 此前采用自动语言。核对测试前后只有语言项和宿主重排的排版差异，备份测试后配置并恢复原始文件。配置、工作区设置与原始补丁逐字节一致。重新打开后中文面板、七条记录、侧聊和草稿均在。 |

## 可复现的检查

| 验证 | 结果 |
| --- | --- |
| 从去掉内部文档和历史的源码副本构建 | `npm ci --offline --ignore-scripts`、格式检查、57 个测试全部通过，没有跳过。构建后的客户端与已提交的副本一致，ZIP 和 tgz 可逐字节复现。 |
| `npm run test:locale` | 将上述测试中的 11 项组件用例再接入安装版语言服务，全部通过。涵盖切换语言时保留输入、出错提示更新和避免重复投递。 |
| `npm run test:desktop` | 用 Desktop 内置宿主、隔离配置和本地回声模型验证，记录 33 项通过。覆盖未装官方组件、已装官方组件、重启、冷会话、来源暂时不可见和恢复。 |
| 测试交付的 ZIP | 检查校验和、可执行权限、tgz 文件范围，验证中英文入口、中文和空格路径、取消、安装、重装、更新、撤销、重用已有组件和语言偏好变动。两套临时配置均成功启动、回放宿主用例。 |
| 宿主保存语言时重排了配置 | 修复对管理段逐字节匹配的限制。识别原有 JSON 行的换行与空格，保留新增语言项。修改值、重复键、缺少标记或归属不明时仍拒绝覆盖。使用触发问题的日常配置只读演算，卸载动作仅在临时配置执行。 |
| 市场安装验证 | Desktop 命令行使用临时 `DSH_HOME`，分别安装本地 tgz、固定到完整提交号的本地 Git 源，核对预编译客户端、英文文件和注册次数后移除。官方解析器接受 HTTP 和 Git 两类索引地址。详情解析器正确选择中文、英文和不支持语言时的英文说明。 |

## 正式下载与校验

[v0.2.0 正式版](https://github.com/leliu/dsh-sidechat-plus/releases/tag/v0.2.0) 对应 [e048d6e](https://github.com/leliu/dsh-sidechat-plus/commit/e048d6e756c03510e975e6178688c2708cf0bd5d)。从 GitHub 重新下载两个附件与 [SHA256SUMS](https://github.com/leliu/dsh-sidechat-plus/releases/download/v0.2.0/SHA256SUMS)，使用 `shasum -a 256 -c SHA256SUMS` 验证，两份文件与发布前的本地构建逐字节一致。

| 公开附件 | SHA-256 |
| --- | --- |
| [SideChat-Plus-0.2.0-macOS.zip](https://github.com/leliu/dsh-sidechat-plus/releases/download/v0.2.0/SideChat-Plus-0.2.0-macOS.zip) | `7a8ffbf0dcb0fb334ad72b77ffa7a525e904b7e3d92e8bed84dfaea12a115c84` |
| [dsh-sidechat-plus-0.2.0.tgz](https://github.com/leliu/dsh-sidechat-plus/releases/download/v0.2.0/dsh-sidechat-plus-0.2.0.tgz) | `0c393dc1edde2db75ecb0afe721348b0cc723d564ae7eae0e5397a053a78a97a` |

- 正式源码独立构建与 57 项测试通过。正式 tgz 共 29 个文件。与日常候选版逐个比较，运行代码、语言文件、图标和补丁共 25 项字节一致。正式包新增 `LICENSE`，更新两份 README 和 `package.json` 的发布信息。日常安装保留原状。
- 用 Desktop 命令行在独立 `DSH_HOME` 从公开的 tgz 地址及固定到发布提交的 Git 地址分别安装、检查并移除。在两套临时配置中运行下载的 ZIP，覆盖全新安装和复用官方组件。首次联网获取官方组件时，测试进程两次超时。只延长测试程序的超时时间后，在线、离线测试均通过。
- [个人插件索引](https://raw.githubusercontent.com/leliu/dsh-sidechat-plus/main/index.json) 提供中英文描述。索引指向同一提交，已用 Desktop 自带的解析器检查。已能下载并安装，社区是否收录由各目录单独决定。详见[发布与市场投稿](markets/README.md)和[功能验收范围](acceptance.md)。

## 发布后的搜索复测

[索引更新](https://github.com/leliu/dsh-sidechat-plus/commit/363a5bf1801c94e87f9a3d4a95dac70469bd57f8)补齐了“侧聊”“侧边会话”“分支会话”“交接”等同义词。安装包及其固定提交保持不变。增加回归用例后，开发分支的 58 项自动测试全部通过。

使用已安装的 Desktop 市场服务和临时空白插件清单，分别从公开 HTTPS 索引与 `git+https://github.com/leliu/dsh-sidechat-plus.git` 读取。每个地址用 22 个中英文词查询，均只返回 SideChat Plus，版本 0.2.0，与正式提交一致。“主题”分类中均无结果。两种来源的在线中英文说明均与发布提交一致。未向日常配置添加索引。

本机首次直连原始文件域名时连接中断。联网测试进程沿用已有环境代理后可用。索引刚更新时 HTTPS 一度返回旧内容，稍后以相同地址复测通过。Git 来源的索引本身也可以独立读取，但在线详情仍可能访问原始文件域名。

## 社区市场的安装命令

在 macOS 上使用 Desktop 0.3.0-rc.1 自带的 CLI 和临时 `DSH_HOME`。每个地址都在 `web` 和 `desktop` 两套配置里分别安装、检查并卸载一次。四次检查均读到 0.2.0 和一条增强包注册记录。宿主入口、预编译客户端、补丁、中英文语言包和许可证与发布源码一致。移除后，原有组合包列表恢复。

| 市场 | 检查的安装来源 |
| --- | --- |
| [DeepSeek Harness Hub](https://dpharness.com/plugin/leliu/dsh-sidechat-plus) | `leliu/dsh-sidechat-plus` |
| [DSH Plugin Market](https://dsh-plugin.market/plugin/leliu/dsh-sidechat-plus) | `github:leliu/dsh-sidechat-plus#4fd66c01ae10a717913065d236471f91d3af34a2` |

第一次从 Hub 的地址直连 GitHub，`web` 配置等待下载超时。测试进程沿用已有网络代理后通过。Hub 报告的 `node_version` 在本机未复现，无法从公开信息判断原因。这几项只检查包的安装和移除。桌面用户请按[安装说明](../README.md#安装)配置官方组件。
