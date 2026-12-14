# SideChat Plus

[简体中文](README.md)  ·  **English**  ·  [v0.2.0](https://github.com/leliu/dsh-sidechat-plus/releases/tag/v0.2.0)  ·  [MIT](LICENSE)

[Download for macOS](https://github.com/leliu/dsh-sidechat-plus/releases/download/v0.2.0/SideChat-Plus-0.2.0-macOS.zip)  ·  [Standalone bundle](https://github.com/leliu/dsh-sidechat-plus/releases/download/v0.2.0/dsh-sidechat-plus-0.2.0.tgz)  ·  [Checksums](https://github.com/leliu/dsh-sidechat-plus/releases/download/v0.2.0/SHA256SUMS)

Open a side conversation to investigate a question while the main conversation keeps working. Quote useful answers back into a draft, send a message to a specific branch, or check whether a recipient finished its turn and sent a reply. Branch into a separate Git worktree when two sessions need to edit the same files independently.

This community plugin extends DeepSeek Harness Desktop using the built-in session, sidebar, theme and command services. Tested on **macOS with DeepSeek Harness Desktop 0.3.0-rc.1**.

[Interface and capabilities](https://github.com/leliu/dsh-sidechat-plus/blob/main/docs/features.en.md) · [Preview a handoff and branch](https://github.com/leliu/dsh-sidechat-plus/blob/main/docs/preview/README.en.md) · [Read the Desktop verification](https://github.com/leliu/dsh-sidechat-plus/blob/main/docs/verification-0.2.0.en.md)

## Language

Open `/sideplus`. The panel follows the Harness language setting, with Chinese and English translations. Other languages fall back to English. Switching languages updates the controls, shortcuts, filters, branch options and receipt labels. Existing titles, messages, drafts, paths and model names stay as written. The slash commands work in either language.

## Install

### Set up all components on macOS

Unzip `SideChat-Plus-0.2.0-macOS.zip` and keep the folder structure intact. English launchers are in `English/`. Chinese launchers are in the top-level folder. If you have the source, build the ZIP as described below.

1. Open Harness Desktop at least once. Run **1-Check.command** to list existing and missing components.
2. When all sessions are idle, quit Desktop normally. Run **2-Install.command**, review the changes and type `y` to proceed. Downloading the official SideChat component requires access to npm if it is missing. The installer uses the runtime that ships with Desktop.
3. Reopen Desktop and select a regular session that has had at least one turn. Click **Conversations and handoff** next to the input or enter `/sideplus`. Expand **Harness components** to check the four capabilities.
4. Try `/side Explain the first paragraph of the previous answer.` The answer should appear in a separate conversation in the right sidebar.

The automatic installer writes only to Desktop 0.3.0-rc.1. It expects `/Applications/DeepSeek Harness.app` and `~/.dsh/profiles/desktop`. When using a different location, set `DSH_APP` to the application and `DSH_HOME` to the folder containing `profiles`. Run the check first.

| Component | What the installer does |
| --- | --- |
| `@deepseek-ai/dsh-client-ui-sidechat` | Reuses an active installation or installs the matching official version through the Harness plugin manager. |
| `@deepseek-ai/dsh-tool-session-query` | Uses the Harness search tools and existing index settings. If necessary, enables search on first use and keeps the configured index path. |
| `@deepseek-ai/dsh-tool-session-control` | Enables the built-in `session_send_message` tool used by the panel and authorized agents. |
| `dsh-sidechat-plus` | Adds branch history, filters, handoff, receipts and worktree choices from the bundled tarball. |

The installer checks the merged profile first. It stops on duplicate providers, disabled parent groups or a configuration it cannot safely update. Enabling message delivery lets agents with that tool send messages to sessions in other folders. The panel asks for separate confirmation before a cross-folder delivery.

### Install only the bundle from a market or a local file

A market install adds SideChat Plus alone. If you already installed the ZIP, keep that installation. The plugin reuses existing providers. Check `/sideplus` after installation for any missing capabilities.

If you manage the official components yourself, add the absolute path to `dsh-sidechat-plus-0.2.0.tgz` in the Desktop plugin manager. To install from the command line, quit Desktop normally and use the CLI that ships with it. Replace the sample path with the actual file. A separately installed `dsh` may have a different version or lack access to the Desktop profile.

```sh
"/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh" plugin --profile desktop add /absolute/path/dsh-sidechat-plus-0.2.0.tgz
```

You can also quit Desktop and install the pinned release directly.

```sh
"/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh" plugin --profile desktop add https://github.com/leliu/dsh-sidechat-plus/releases/download/v0.2.0/dsh-sidechat-plus-0.2.0.tgz
```

### Install from the plugin index

Under **Plugins → Experimental plugins**, enable **Custom plugin indexes**. Choose **Discover → Add index source** and paste this URL. Check the source and version before installing.

```text
https://raw.githubusercontent.com/leliu/dsh-sidechat-plus/main/index.json
```

If the HTTPS index is unavailable, Desktop 0.3.0-rc.1 also accepts the Git index below. Add just one source. Under **Sessions**, search for “side chat”, “branch navigation” or “reply tracking”. Loading plugin details still requires access to the guide files on GitHub.

```text
git+https://github.com/leliu/dsh-sidechat-plus.git
```

The index pins the prebuilt client to a public Git commit. Choose one installation method. The manifest uses `engines.dsh` for compatibility. The tested release is `dshTarget 0.3.0-rc.1`. Other versions have not been verified. The installer only modifies profiles on the tested version.

## Everyday use

| Task | Action |
| --- | --- |
| Ask a side question | Use the official `/side` command, ⌥⌘S or a selection. `/side question` sends the question to a new side conversation. Open the side input first to attach files. |
| Switch inputs | Press **Control + /** on macOS. If another shortcut owns the key, bind **Switch between main and side conversation inputs** in Harness. |
| Move a queued question | Expand **Move a queued question to a side chat**, then choose **Move to side chat**. Refresh if the item changed or started running. |
| Reference another session | Use the native `@` picker or drag a session from the workspace. The default limit is three distinct sessions per message. Snapshots are taken when you send. Long previews may be abbreviated. |
| Quote selected text | In **Conversations and handoff**, choose **Handoff** and select messages from history. **Quote selection** adds a removable quote to the original draft. |
| Send a message | Use **Forward to a session** under a reply or **Handoff** in the list. You can add UTF-8 text files or choose a one-time model. Check the title, ID and folder before **Confirm and send**. |
| Check progress or reply | In **Messages**, review processing, open the answer or quote it. **Reply** links the reply to the incoming message. |
| Create a branch | Use `/fork` from the current point, or **Choose branch folder** below a completed answer. Choose the current folder or a new worktree. The native branching action stays available. |
| Return to the source | Click **Back to source** in the branch header. Hover for the event number. Use **Related** for parents, branches and siblings. |
| Recover a side conversation | Reopen it from its parent. Closing an unused temporary conversation archives it. Restore it from **Archived**. You can turn close confirmation back on in **Harness components**. |

### Ask in plain language

- “Read the last two answers in my second direct side conversation. Tell me which version it confirmed. Do not send anything.”
- “Send ‘The test configuration is ready. Check login.’ to the sibling branch named Login checks. Stop if there is more than one match. Give me the delivery ID.”
- “Wait up to 30 seconds for this request to finish. Tell me if the recipient needs approval.”
- “Reply to the latest message from the main conversation with ‘Verified’. Ask the recipient to use Flash Low for this message only.”

Direct side conversations are numbered in first-use order, skipping archived ones. A suffix such as `(1)` only distinguishes duplicate titles. The current model interprets natural-language requests. Check the recipient and preview in the panel for important handoffs.

## Sharing and branching

- Side conversations inherit context at creation and keep independent history afterwards. Reading, quoting into a draft, sending and replying are separate actions. Sending may wake the recipient. Harness schedules delivery if the recipient is busy.
- A receipt matches a message ID and turn. **Turn completed** means the model finished processing that turn. Several incoming messages may share one answer. Direct replies have separate IDs. Receipts do not measure whether a person read the message.
- The list defaults to the current folder. **All folders** lets you select a recipient elsewhere. History access in the panel stays within a folder. Worktrees count as different folders. Native Harness search and references keep their own rules.
- A one-time model or reasoning effort requires an idle recipient and provider support. The previous selection is restored afterwards. If delivery is unconfirmed, check **Messages** before retrying.
- Branches inherit history through the selected point. Active tasks stay in the original session. Queued questions do not run again. The plugin will not guess the parent of an older branch when reliable metadata is missing.
- A shared folder exposes both sessions to the same file changes. A new worktree starts from the current Git commit, even for an earlier conversation event. Optionally copy staged, unstaged and untracked files, excluding Git-ignored files. The limits are 32 MiB and 2,000 untracked files. Follow the on-screen guidance for links or submodules.
- When available, the plugin uses the official worktree service. Its fallback creates branches with a `codex/sidechat-` prefix under `~/.dsh/worktrees`. Closing, archiving and uninstalling leave worktrees on disk.

## Update or uninstall

Quit Desktop normally and run **3-Update.command** from the newer ZIP or **4-Uninstall.command**. Reopen Desktop. These commands manage only installations made by this installer. Manage other installations through their original source.

The installer records its changes in `~/.dsh/sidechat-plus/desktop/managed.json` and saves backups in the adjacent `backups/` folder. Removal only undoes the components and settings it added. If you change that block manually, the installer stops to protect your edits. Keep the managed archives and records in place.

Harness stores conversation content. The plugin keeps source and branch IDs, event numbers, worktree metadata, delivery IDs, fingerprints and model recovery data in the host’s `sidechat_plus` storage. This data and your chats survive uninstallation.

## Permissions and data

No separate API key or relay service is required. The UI uses a host route limited to the owner to access sessions and history. Quoted or delivered content may be processed by the recipient’s configured model provider. Cross-folder delivery requires confirmation in the panel. Worktree operations run local Git and can write project files. Package downloads and cloud models require network access.

## Limits

- Official session delivery supports text. The panel accepts up to 256 KiB, including UTF-8 file content. Add images, audio and binary files in the target session.
- Subagents stay in the Harness delegation tree. Side conversations cannot start subagents. A side conversation has its own permissions and can still edit files shared with the main session.
- Archiving and restoration use Harness. Temporary session expiry, simultaneous cleanup across windows, cloud sessions, floating windows, cross-device and cross-host behavior have not been verified for parity with Codex.

## Development and testing

Read the [0.2.0 verification report](https://github.com/leliu/dsh-sidechat-plus/blob/main/docs/verification-0.2.0.en.md) for language switching, installer checks and published checksums.

Use Node.js 22.19 or later, Git, zip and unzip. The desktop tests also need macOS and the matching Desktop app.

```sh
npm ci
npm run format:check
npm test
npm run bundle
```

The ZIP, tarball and `SHA256SUMS` are written to `release/`. From there, run `shasum -a 256 -c SHA256SUMS`. For a read-only component check, use `npm run profile -- check`. Set `DSH_PLUS_LANG=en` or `DSH_PLUS_LANG=zh` to choose the command-line language.

```sh
npm run test:desktop
npm run test:setup
npm run test:locale
```

The first command uses the installed runtime with isolated profiles, a local echo model and loopback requests. It uses installed SideChat or a matching extracted package at `DSH_SIDECHAT_DIR`. Setting `DSH_TEST_WORKTREE_POOL` opts into persistent test worktrees there.

The second command exercises the plugin manager in temporary profiles, including cancellation, first install, reinstall, upgrade, removal and preinstalled components. It fetches official SideChat from npm unless `DSH_SIDECHAT_TGZ` points to a matching local tarball. Set `DSH_SETUP_ZIP` to test a trusted existing ZIP.

The third command runs the component tests with the installed Desktop locale service and simulated sessions. It checks switching, draft retention and cleanup in a separate process without changing personal preferences.

Also check both languages in the actual Desktop window. Recheck branch navigation, close prompts and model restoration when updating Harness. This release uses reversible compatibility wrappers around `sessionController.fork` and `sidebarRight.closeIn`.

## License and listing

[View marketplace submissions and review status](https://github.com/leliu/dsh-sidechat-plus/blob/main/docs/markets/submissions.md)

This project is available under the [MIT License](LICENSE). Keep the copyright and license notice with copies of the software.

We authorize [DSH Plugin](https://dsh-plugin.org/) to list this repository and display its plugin information.
