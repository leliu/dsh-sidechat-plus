# SideChat Plus · 会话增强

**简体中文**  ·  [English](README.en.md)  ·  [v0.2.0](https://github.com/leliu/dsh-sidechat-plus/releases/tag/v0.2.0)  ·  [MIT](LICENSE)

[下载 macOS 安装包](https://github.com/leliu/dsh-sidechat-plus/releases/download/v0.2.0/SideChat-Plus-0.2.0-macOS.zip)  ·  [下载独立组合包](https://github.com/leliu/dsh-sidechat-plus/releases/download/v0.2.0/dsh-sidechat-plus-0.2.0.tgz)  ·  [校验文件](https://github.com/leliu/dsh-sidechat-plus/releases/download/v0.2.0/SHA256SUMS)

为 DeepSeek Harness Desktop 增加侧聊快捷操作、分支来源和会话间交接。沿用 Harness 的会话、右栏、命令系统、主题和官方消息投递工具。当前验证环境为 macOS 上的 **DeepSeek Harness Desktop 0.3.0-rc.1**。

例如，主聊正在查线上问题，你可以在右边追问一段日志，选两条有用的回答放回主聊草稿。需要另一个会话接手时，可以指定收件人、发送内容，再查哪一轮处理了这封信。如果要同时改两套代码，分支时可以选择独立 Git 工作树。

[界面与能力说明](https://github.com/leliu/dsh-sidechat-plus/blob/main/docs/features.md) · [图解会话交接和分支](https://github.com/leliu/dsh-sidechat-plus/blob/main/docs/preview/README.md) · [Desktop 验证记录](https://github.com/leliu/dsh-sidechat-plus/blob/main/docs/verification-0.2.0.md)

## 语言

输入 `/sideplus` 打开面板。它跟随 Harness 的语言设置，支持简体中文和英文。切换语言会更新按钮、快捷键说明、筛选、分支、回执和帮助文字，保留原来的消息、标题、路径、模型名和草稿。其他语言默认显示英文。命令名保持不变。

## 安装

### 在 macOS 一次配好

使用完整的 `SideChat-Plus-0.2.0-macOS.zip`。如果拿到的是源码，先按下文的构建步骤生成 ZIP。中文入口在解压后的主目录，英文入口在 `English/`。请保留目录结构。

1. 至少启动过一次 DeepSeek Harness Desktop。解压 ZIP，双击 **1-检查组件.command**。检查会读取当前配置并列出可复用和缺少的组件。
2. 等会话空闲，正常退出 Desktop。双击 **2-安装.command**，看清将要启用的能力后输入 `y` 并回车。缺少官方 SideChat 时需要连接 npm，自动安装器使用 Desktop 自带的运行时。
3. 重开 Desktop，进入一个有过对话的普通会话。点击输入框旁的 **会话关系与交接**，或输入 `/sideplus`。展开 **官方组件状态**，核对侧边对话、会话查询、消息投递、原生会话分叉。
4. 用 `/side 只解释上一条回答的第一段` 做一次短测试。主聊应保持不动，右栏新侧聊独立回答。

安装器只对 `0.3.0-rc.1` 开放自动写入。默认应用路径是 `/Applications/DeepSeek Harness.app`，配置目录是 `~/.dsh/profiles/desktop`。自定义环境可设置 `DSH_APP` 指向应用，`DSH_HOME` 指向包含 `profiles` 的目录。先运行检查确认选择正确。

| 组件 | 复用方式 |
| --- | --- |
| `@deepseek-ai/dsh-client-ui-sidechat` | 已启用时复用。缺少时用官方插件管理器安装与 Desktop 同版本的官方包。 |
| `@deepseek-ai/dsh-tool-session-query` | 使用官方查询工具和现有索引设置。缺少时启用宿主组件，按需首次搜索时打开索引，保留已配置的索引路径。 |
| `@deepseek-ai/dsh-tool-session-control` | 启用内置的 `session_send_message`，面板和模型共用。 |
| `dsh-sidechat-plus` | 安装 ZIP 中的本地增强包，提供来源、筛选、回执、分支目录等功能。 |

已有组件不会额外安装一份。安装器先合成配置，遇到多个活动实例、停用的上级组或无法安全追加的配置格式会提示检查。启用官方投递后，有权使用该工具的普通会话和侧聊可能向其他目录的会话发消息。增强面板要求单独确认跨目录投递。

### 从市场或本地组合包安装

市场提供增强包本身。请在安装后打开 `/sideplus` 检查官方组件。若你已经用 ZIP 安装，无须再次从市场安装。已有官方组件会直接复用。

如果已自行配置好官方组件，可以只通过 Desktop 插件管理器添加本地 `dsh-sidechat-plus-0.2.0.tgz` 的绝对路径。单独添加 tgz 不代管三个官方组件。组件缺失时，面板会标出状态，对应操作受限。

请先正常退出 Desktop，再使用它自带的命令行，通过本地包的绝对路径安装。请把示例路径换成下载的文件位置。单独安装在终端的 `dsh` 可能版本不同，也可能不允许管理 Desktop 配置。

```sh
"/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh" plugin --profile desktop add /absolute/path/dsh-sidechat-plus-0.2.0.tgz
```

也可以在退出 Desktop 后直接安装指定版本。

```sh
"/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh" plugin --profile desktop add https://github.com/leliu/dsh-sidechat-plus/releases/download/v0.2.0/dsh-sidechat-plus-0.2.0.tgz
```

### 用插件索引安装

在“插件 → 实验性插件”中启用“自定义插件索引”。打开“发现 → 添加索引源”，粘贴下面的地址，核对仓库和版本后安装。

```text
https://raw.githubusercontent.com/leliu/dsh-sidechat-plus/main/index.json
```

在 Desktop 0.3.0-rc.1 中，如果上面的地址连接失败，可以改用下面的 Git 索引地址。两个地址选一个即可。加载后在“会话”分类搜索“侧边会话”“分支会话”或“交接”。插件详情仍需访问 GitHub 上的说明文件。

```text
git+https://github.com/leliu/dsh-sidechat-plus.git
```

索引将安装来源固定在公开的 Git 提交，前端已构建。只选一种安装方式即可。宿主兼容性由 `engines.dsh` 声明，实测目标为 `dshTarget 0.3.0-rc.1`。其他版本尚未完成验证，自动安装器只向这个实测版本写入配置。

## 日常操作

| 想做的事 | 操作 |
| --- | --- |
| 开侧聊 | 直接使用官方 `/side`、⌥⌘S 或划词追问。`/side 问题` 会把问题发到新侧聊。带附件时先打开侧聊，在该输入框发送。 |
| 切换主侧输入框 | 按 **Control + /**。已有快捷键冲突时，可在 Harness 快捷键设置中绑定“切换主聊与侧聊输入框”。 |
| 转走排队问题 | 在主聊的“将排队的问题移到侧聊”里选中一条，点击“移到侧聊”。若已开始处理或内容已改变，先刷新核对。 |
| 引用另一会话 | 用原生 `@` 或从工作区列表拖进输入框。默认每条消息最多 3 个不同会话，内容取自发送时的快照。超长预览可能省略。 |
| 只取几条内容 | 在“会话关系与交接”打开目标的“交接”，查看历史。选择消息后点“引用所选”。原草稿保留，新增的引用可以移除。 |
| 直接发给对方 | 从回答下点“转发到会话”，或在面板点“交接”。可以加 UTF-8 文本文件、改内容和选择本次模型。核对标题、编号和目录，再点“确认发送”。 |
| 跟进或回信 | 在“收发记录”中查看处理进度、展开回答、引用到草稿。收件方点“回复来信”可把回信和原信对应起来。 |
| 新建普通分支 | 用 `/fork` 从当前进度继续，或在一条已完成的回答下点“选择分支目录”。可选当前目录或新工作树。官方“在新对话中分支”也保留。 |
| 回到来源 | 新分支页头点“返回来源”，悬停可看切点。侧聊、分支、同级会话可通过“关联会话”筛选。 |
| 关闭或找回侧聊 | 已用侧聊可从所属会话重开，未发过消息的临时侧聊关闭后由官方归档。通过“已归档”恢复。可在“官方组件状态”重新开启关闭确认。 |

### 直接用中文交代

- “只读第二个直属侧聊的最近两条回答。告诉我它最后确认的版本，不要发消息。”
- “把‘已切到测试配置，请核对登录’发给名为‘登录验证’的同级分支。如果不唯一先停下。发完告诉我投递编号。”
- “等这条消息的收件会话处理完成，最多等 30 秒。如果需要我批准，也告诉我。”
- “回复上一封来自主聊的来信，内容是‘已核对通过’。仅这次请对方用 Flash Low。”

直属侧聊的序号按官方记录的首次使用顺序计算，跳过已归档项。标题中的 `(1)` 只是重名后缀。涉及重要内容时，面板可直接核对收件人和预览。自然语言指令仍由当前模型理解。

## 共享和分支规则

- 侧聊继承创建时的背景，之后主聊与侧聊各自记录。主动读取、加入未发草稿、正式投递、回复来信是四个不同的动作。正式投递可能唤醒目标。接收方处于忙碌状态时，由 Harness 安排处理时机。
- 回执按目标的消息编号和轮次核对。“该轮已完成”表明模型处理完了这一轮。多条来信可能共用一个回答。主动回复会有单独的回信编号。系统不判断人是否已读。
- 增强列表和历史工具默认限同目录。面板的“所有目录”允许明确选择其他目录投递，历史正文仍限同目录。工作树也按不同目录处理。增强包不改变官方原生引用和查询工具各自的边界。
- 选择单次模型或思考强度需要对方空闲，并且对方的模型服务支持该选项。处理结束后恢复原选择。若结果未确认，先看收发记录，再决定是否重试。
- 普通分支从选定轮次继承历史。来源仍在执行的任务留在原会话，待执行的问题不会在新分支重复执行。启用增强包之前产生的旧分支，若没有可靠来源记录，不会靠同名或相似内容猜测。
- 当前目录模式共享文件。新工作树从当前 Git 提交开始，历史会话切点不能还原当时的磁盘内容。可选带上暂存、未暂存和未跟踪文件，排除 Git 忽略项。复制上限为 32 MiB 和 2,000 个未跟踪文件。遇到不支持的链接、子模块等情况请按提示处理。
- 工作树优先使用适用的官方服务。自行创建时默认放在 `~/.dsh/worktrees`，分支名以 `codex/sidechat-` 开头。关闭会话、归档和撤销安装均不会自动删除 Git 工作树。

## 更新和撤销

正常退出 Desktop 后，运行新版 ZIP 的 **3-更新.command**，或运行 **4-撤销安装.command**。再次启动生效。更新只适用于这套安装器管理的增强包。通过插件管理器自行安装的包请从原入口管理。

安装器把变更记录保存在 `~/.dsh/sidechat-plus/desktop/managed.json`，配置备份在同目录的 `backups/`。撤销时只移除它添加的组件和配置块。若这些内容随后被手动修改，安装器会停下来避免覆盖。请保留安装器管理目录中的本地包与记录。

聊天正文由 Harness 管理。增强包在宿主的 `sidechat_plus` 存储中记录来源、切点、工作树信息、投递编号、摘要指纹和模型恢复信息等元数据。撤销安装保留聊天与这些记录，可供后续重新启用。

## 权限和数据

增强包无需另填 API Key，也不使用第三方中转服务。界面通过宿主的所有者接口访问会话和历史。读取的内容会显示在本机，引用和投递的文字会进入对话上下文，可能由目标会话配置的模型服务处理。跨目录发送会显示确认框。选择工作树时会调用本机 Git，可在磁盘写入项目文件。首次获取官方组件、通过网络地址安装或使用云端模型需要网络。

## 当前边界

- 正式投递使用官方文本消息。增强面板单次最多 256 KiB，UTF-8 文本文件读入正文。图片、音频和二进制文件需要在目标会话单独添加。没有额外的静默邮箱。
- 子智能体沿用 Harness 的委派树。侧聊不能新建子智能体。侧聊使用自己的权限设置，与主聊共享目录时仍可能修改相同文件。
- 关闭与恢复沿用宿主的归档机制。Codex 临时侧聊过期、多窗口同时清理、云端、浮动窗口、跨设备和跨主机行为尚未完成等价验证。

## 开发与验证

查看 [0.2.0 验收记录](https://github.com/leliu/dsh-sidechat-plus/blob/main/docs/verification-0.2.0.md)，其中包括中英文切换、安装测试和正式附件校验值。

需要 Node.js 22.19 或更高版本，以及 macOS 的 Git、zip、unzip。源码仓库使用 npm 锁文件。

```sh
npm ci
npm run format:check
npm test
npm run bundle
```

产物在 `release/`，包括 ZIP、tgz 和 `SHA256SUMS`。可在该目录执行 `shasum -a 256 -c SHA256SUMS`。`npm run profile -- check` 只检查当前 Desktop 组件。命令行可以用 `DSH_PLUS_LANG=zh` 或 `DSH_PLUS_LANG=en` 指定语言。

```sh
npm run test:desktop
npm run test:setup
npm run test:locale
```

第一条在隔离目录中启动安装版宿主，使用本地回声模型和回环接口。默认读已安装的官方 SideChat，也可用 `DSH_SIDECHAT_DIR` 指向同版本已解压的官方包。可选的 `DSH_TEST_WORKTREE_POOL` 用于在指定目录创建真实工作树，该测试会保留工作树。

第二条在临时配置验证分发包和官方插件管理器，覆盖取消、首次安装、重装、更新、卸载和已有官方组件。默认从 npm 获取官方 SideChat。可指定 `DSH_SIDECHAT_TGZ` 使用匹配的本地官方包，或用 `DSH_SETUP_ZIP` 指定本仓库已构建的可信 ZIP。

第三条在独立进程加载已安装 Desktop 自带的语言模块，使用模拟会话和界面容器检查面板切换语言、保留草稿和清理订阅，不会修改个人偏好。

最后请在真实 Desktop 窗口检查两种语言下的面板和快捷键。宿主升级时尤其要检查普通分支来源、关闭确认以及单轮模型恢复，当前版本在 `sessionController.fork` 和 `sidebarRight.closeIn` 上安装了可撤销的兼容处理。

## 许可和收录

[查看各市场的投稿和审核进度](https://github.com/leliu/dsh-sidechat-plus/blob/main/docs/markets/submissions.md)

本项目采用 [MIT 许可](LICENSE)。使用或分发时请保留版权与许可声明。

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。
