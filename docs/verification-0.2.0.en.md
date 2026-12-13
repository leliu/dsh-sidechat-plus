# SideChat Plus 0.2.0 verification

[简体中文](verification-0.2.0.md) · [Installation and usage](../README.en.md) · [GitHub Release](https://github.com/leliu/dsh-sidechat-plus/releases/tag/v0.2.0)

Tested on 13 December 2026 with DeepSeek Harness Desktop 0.3.0-rc.1 on macOS.

## Desktop upgrade and language switching

The existing Desktop profile was upgraded from 0.1.0 to [the local 0.2.0 candidate](https://github.com/leliu/dsh-sidechat-plus/commit/4a97a274196c8ee79c10d8a81bf79bf1785164f9). The live window checks reused existing messages. They made no new model requests. Earlier [two-way delivery tests](verification-0.1.0.md) used the running Desktop app.

| Check | Observed result |
| --- | --- |
| Upgrade and restart | SideChat and SideChat Plus each registered once. The nine existing dependencies and local links remained intact. |
| Chinese to English | The session list, scope filters, history, handoff, text attachments, model options, receipts and branch directory picker switched languages. No message or fork was submitted. |
| Compare before and after | The same 12 session IDs and 7 receipt IDs appeared in the same order. Titles, message text, the selected side chat and an unsent quote were preserved. |
| Host features | Side chat, session query, session delivery and native forking were enabled in both languages. |
| Cold start in English and live switch to Chinese | The plugin details showed the matching guide. The host kept the original remove-button label on an existing quote until the view was reopened. |
| Restore the original language preference | Restored automatic language selection and verified the saved profile, workspace settings and patch against their original bytes. The reopened Desktop showed the Chinese UI, receipts, side chat and draft. |

## Published artifacts

The release tag points to [e048d6e](https://github.com/leliu/dsh-sidechat-plus/commit/e048d6e756c03510e975e6178688c2708cf0bd5d). The downloaded archives matched the clean build byte for byte. Download both files and [SHA256SUMS](https://github.com/leliu/dsh-sidechat-plus/releases/download/v0.2.0/SHA256SUMS) into the same folder. Run `shasum -a 256 -c SHA256SUMS` there.

| Download | SHA-256 |
| --- | --- |
| [SideChat-Plus-0.2.0-macOS.zip](https://github.com/leliu/dsh-sidechat-plus/releases/download/v0.2.0/SideChat-Plus-0.2.0-macOS.zip) | `7a8ffbf0dcb0fb334ad72b77ffa7a525e904b7e3d92e8bed84dfaea12a115c84` |
| [dsh-sidechat-plus-0.2.0.tgz](https://github.com/leliu/dsh-sidechat-plus/releases/download/v0.2.0/dsh-sidechat-plus-0.2.0.tgz) | `0c393dc1edde2db75ecb0afe721348b0cc723d564ae7eae0e5397a053a78a97a` |

The installed candidate contained 28 files. The release tarball contains 29. The 25 files covering the runtime, translations, icon and patch matched exactly. The public package includes a new MIT license file, updated READMEs and revised package metadata.

## Reproducible checks

- **Build and unit tests** — A clean source export produced the committed client and passed all 57 tests with no skips.
- **Locale service** — Repeated 11 component checks with the installed language service. Drafts survived switching, visible errors were translated and actions were not sent twice.
- **Host integration** — 33 checks passed with isolated profiles and a local echo model. Cases covered missing and existing providers, restarts, cold sessions and temporarily unavailable source conversations.
- **Downloaded installer** — Exercised Chinese and English launchers, spaces and Chinese characters in paths, cancellation, fresh install, reuse, upgrade, removal and preferences reformatted by the host. Two online attempts timed out while fetching an official component. The online and offline suites passed after increasing only the test timeout.
- **Public installation** — Used the bundled Desktop CLI with isolated `DSH_HOME` directories to install, inspect and remove the public tarball and the Git source pinned to the release commit. The installed parser accepted the [bilingual plugin index](https://raw.githubusercontent.com/leliu/dsh-sidechat-plus/main/index.json). Directory review is separate from download availability.

See the [feature coverage table](acceptance.en.md) for the limits of the Codex comparison. Other operating systems, cloud sessions and multi-device behavior remain unverified.

## Post-release discovery checks

The [index update](https://github.com/leliu/dsh-sidechat-plus/commit/363a5bf1801c94e87f9a3d4a95dac70469bd57f8) added missing search terms such as “侧边会话”, “交接” and “branch navigation”. The archives and pinned release commit stayed the same. All 58 development tests passed with the new regression case.

The installed Desktop market service used a temporary, empty bundle inventory to read the HTTPS index and `git+https://github.com/leliu/dsh-sidechat-plus.git`. All 22 Chinese and English queries on each source returned just SideChat Plus 0.2.0. The theme category returned zero matches. Both remote language guides matched the pinned commit. These tests added no permanent index to the Desktop profile.

Direct access to the raw file host initially failed on the test network. Using the existing proxy in the test process worked. HTTPS briefly served an older index after publication, then passed a repeat of the same checks. Reading the Git index works independently, but loading details can still require access to GitHub's raw file host.

## Installation sources shown by community directories

We tested the CLI bundled with Desktop 0.3.0-rc.1 on macOS in temporary `DSH_HOME` directories. Each source installed and uninstalled in both the `web` and `desktop` profiles. All four installations registered SideChat Plus 0.2.0 once. The host entry point, compiled client, patch, two locale files and license matched the release source. Each removal restored the original bundle list.

| Directory | Source tested |
| --- | --- |
| [DeepSeek Harness Hub](https://dpharness.com/plugin/leliu/dsh-sidechat-plus) | `leliu/dsh-sidechat-plus` |
| [DSH Plugin Market](https://dsh-plugin.market/plugin/leliu/dsh-sidechat-plus) | `github:leliu/dsh-sidechat-plus#4fd66c01ae10a717913065d236471f91d3af34a2` |

The first direct connection to GitHub for the Hub source timed out in the `web` profile. Retrying with the existing network proxy in the test process worked. We could not reproduce the Hub's `node_version` result or determine its cause from the public report. These checks cover package installation and removal. For Desktop, [follow the setup guide](../README.en.md#install) to configure the official components.
