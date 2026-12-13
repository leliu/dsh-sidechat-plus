# Publishing SideChat Plus

[简体中文](README.md) · [Public submissions](submissions.md) · [Install](../../README.en.md#install) · [Desktop verification](../verification-0.2.0.en.md)

This guide covers version 0.2.0 on macOS with DeepSeek Harness Desktop 0.3.0-rc.1. The project ships through GitHub under the MIT license.

## What gets published

| Item | Purpose |
| --- | --- |
| [Bundle](https://deepseek-harness.github.io/deepseek-harness/develop/basic/publish.html) | `package.json` declares `dsh.bundle.patch`. The patch loads the host and prebuilt client. A market installs this bundle alone. |
| [macOS installer](https://github.com/leliu/dsh-sidechat-plus/releases/tag/v0.2.0) | The ZIP also checks the active Desktop profile and offers to configure missing official components. Use one installation method. |
| [Plugin index](https://deepseek-harness.github.io/deepseek-harness/guide/plugin-market) | Discover reads a format-1 index from HTTPS or Git. The [project index](../../index.json) pins the release commit. Users choose their sources. |
| Community directories | Each directory has its own review process. The [DSH Market client](https://github.com/dsh-market/dsh-market) and dshmarket.com share the same upstream directory. Check for existing entries before submitting. |

## Prepare and verify a release

1. Check the repository URL, the root license, author, `engines.dsh`, bundle patch, supported profile and permissions. Check that `locale/zh.json` and `locale/en.json` point to the correct guides. Keep credentials, private sessions, caches and machine settings out of Git and release assets.
2. In a clean checkout run `npm ci --ignore-scripts`, `npm run format:check`, `npm test`, `npm run test:locale`, `npm run test:desktop` and `npm run bundle`. Run `npm run test:setup` with `DSH_SETUP_ZIP` set to the newly built ZIP. Check that the committed `dist/client.js` matches the build and installs without lifecycle hooks.
3. Test a normal upgrade in Desktop. Switch languages with a draft open. Compare the session list, branch origins, receipt IDs and unfinished text before and after. Restore the original language preference.
4. Publish a tag at the tested commit. Attach the ZIP, the standalone `.tgz` and `SHA256SUMS`. Download them again and run `shasum -a 256 -c SHA256SUMS` in that folder. Verify both remote installs in isolated Desktop profiles using a temporary `DSH_HOME`.
5. Use the complete 40-character commit ID to generate the index in a new file. Compare it with the existing index, review the changes and commit the updated index separately. This keeps the release independent of the commit that advertises it.

## Reproduce discovery checks

Run these commands from a checkout with the release tag. The last check needs access to the public sources.

```sh
SHA=$(git rev-parse 'v0.2.0^{commit}')
PREVIEW=$(mktemp -d)
npm run market:index -- "$SHA" "$PREVIEW/index.json"
diff -u index.json "$PREVIEW/index.json"
npm run market:check -- index.json "$SHA"
DSH_CHECK_PUBLIC_INDEX=1 npm run market:check -- index.json "$SHA"
```

The tests use the installed Desktop search service and an empty inventory. They check bilingual queries, category filters and the recommended version. The online checks also compare both language guides with the pinned files. No personal index or plugin is added. If your network uses an existing environment proxy, set `NODE_USE_ENV_PROXY=1` for the online check. A newly published index can take a few minutes to reach the raw file host.

## Prepare submissions

DSH Market accepts a [180 px PNG](icon-180.png) for its storefront. Run `rsvg-convert -w 180 -h 180 -o docs/markets/icon-180.png icon.svg` from the project root to export the existing icon. Publish it first and verify the raw GitHub file before adding its URL to the `icon` field of the DSH Market YAML. Check other directories for field support.

The following command generates local files under a fresh directory. Replace the date with the actual verification date. Use `--preview` for a private rehearsal. The script never sends a submission.

```sh
node docs/markets/drafts.mjs "$PWD" "$SHA" 2026-12-13 "$PREVIEW/drafts"
```

- Verify that the public repository has a description, install instructions, a visible license and the `dsh-plugin` and `deepseek-harness` topics. Verify all install links against the public release. Leave checks unanswered until they have passed.
- For [DSH Market](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/contributing.md), check the repository age and submit one bilingual YAML entry under `data/plugins/`. Each directory has its own rules for generated files. Follow the current template and run its validator.
- For ticket-based directories, link the pinned source, package manifest, patch, language guides and test evidence. Explain which session data may reach a model and when the installer or Git writes local files.
- For topic crawlers, check the published catalog and rejection report after the next build. Routes requiring a public npm version do not apply to this GitHub release.
- Keep contact details out of public drafts. Use the [receipt list](submissions.md) to follow reviews. A submitted ticket, an accepted listing and a successful Desktop installation are separate results.
