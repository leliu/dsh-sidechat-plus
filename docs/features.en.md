# What SideChat Plus adds

[简体中文](features.md) · **SideChat Plus 0.2.0** · DeepSeek Harness Desktop 0.3.0-rc.1 · macOS

Suppose your main chat is building an order export. You open a side chat to check the date format. You can bring just two answers back into your draft, or send the findings to a test branch and wait for a reply. **You choose which messages to share, who receives them and whether to start work in the other session.**

Harness provides the side panel, session search, delivery and conversation branching. SideChat Plus connects them with a relationship view, selective forwarding, linked replies and a choice of working folders.

## 1. Interface

### 1.1 Find the right conversation

Enter `/sideplus` in the main chat or click **Conversations and handoff** on the right of the input. The badge counts side chats with unread activity. Opening the corresponding side chat clears its unread state.

| Control | What you can do |
| --- | --- |
| This folder | Search by title, session ID or folder. Check the ID if two titles match. |
| Related | Find the direct source, side chats, branches, siblings, ancestors and descendants. Check which sessions are running or awaiting approval. |
| All folders | Find a session in another project or worktree. Confirm the destination folder separately before sending. |
| Archived | Inspect archived sessions. Choose “Restore and open” for a side chat. Restore its source first if that is also archived. |
| Harness components | Check side conversations, session search, message delivery and branching. You can also turn close confirmations back on here. |

[View the session list](preview/en-list.png)

### 1.2 Open a side chat and move between inputs

| Goal | Action | Provided by |
| --- | --- | --- |
| Open a side chat | Type `/side`, press **⌥⌘S**, or select text and ask about it in a side chat. | Harness with official SideChat |
| Ask immediately | Type `/side Which time zone should we use for the order date?` Only the new side chat gets the question. For attachments, open the chat first. | SideChat Plus |
| Switch inputs | Press **Control + /**. You can also assign a shortcut to “Focus the side conversation input”. | SideChat Plus |
| Move a queued question | Expand “Move a queued question to a side chat” in the main input area. Choose one item and click “Move to side chat”. The main chat skips the moved question. | SideChat Plus |

By default, the plugin asks before closing a temporary side chat, one with a draft or one still running. **Closing the tab can leave the task running in the background.** Harness archives temporary chats that never sent a message. You can reopen used chats from the source session.

### 1.3 Bring two answers back or send them on

In the main chat, open `/sideplus`, find “Check date formats” and choose **Handoff**. Select two answers in **Session history**. The plugin labels their source and keeps them in chronological order even if you select them in reverse.

- **Quote selection** inserts text into your current draft. Your existing text stays in place. You can remove the quote without sending anything.
- **Forward selection** takes you back to the list with the text ready. Pick the export test branch, check its title, ID and folder, edit the message and click **Confirm and send**.
- If the answer is already on screen, use **Forward to a session** under it. For just a passage, select the text and choose **Forward**. You can edit either before sending.

[View the handoff and history panel](preview/en-send.png)

### 1.4 Check progress and match a reply to the original

Open **Messages** and find the delivery ID. Pending entries refresh automatically. You can view an answer, quote it in your draft or choose **Reply** in the receiving session.

| Status | Meaning |
| --- | --- |
| Delivered or Queued | The message arrived or is waiting for a turn. Give it time before retrying. |
| Processing or Needs attention | The recipient is working or needs an approval or answer. Open the receiving session for details. |
| Turn completed | The model finished that turn. Several messages can share one answer. Expand it to check. |
| Reply received | The recipient explicitly replied to the original. Each reply has its own ID. |
| Stopped, Blocked or Failed | Check the original receipt and receiving chat before deciding to retry. |

For example, “Turn completed” on `7a0737bc` tells you that processing ended. A linked reply with ID `814e4b60` tells you that the recipient answered that specific message. Neither status confirms that a human read it. The log covers messages exchanged since you enabled the plugin.

[View a delivery and its linked reply](preview/en-receipts.png)

### 1.5 Branch at a specific turn and find your way back

Enter `/fork` to branch from the current point, or click **Choose branch folder** under a completed answer to branch there. After you select a folder, the new session appears in the workspace. Hover over **Back to source** in the header to see the branch point, or click to reopen the original chat. The native branch action remains available.

[View the branch folder options](preview/en-branch.png)

The panels, menus and prompts follow the Harness language setting for English and Simplified Chinese. Switching languages preserves titles, history, paths and drafts. All four previews use sample data rendered by the plugin components. Appearance varies by theme and window size.

## 2. Capabilities

### 2.1 What sessions share

A side chat inherits context at creation. After that, each conversation keeps its own history. If the side chat later confirms that orders should use Beijing time, the main chat can learn that through a query, a quote or a message.

| Goal | Action | Can this wake the recipient? |
| --- | --- | --- |
| Learn what another chat found | Read its history by turn or message. Continue long items and enable “Include tool output” as needed. | No |
| Review text before asking | Quote selected messages in a draft. Native `@` references and sessions dragged from the workspace provide a snapshot when you send. | Quoting alone cannot |
| Hand off work | Send text to a specific recipient and get a delivery ID. Harness schedules processing when the recipient is busy. | Yes |
| Return an explicit answer | Reply to the original message so the two IDs stay linked. | Yes |
| Wait for results | Wait for one or more sessions in the same folder. Return when any finishes or needs attention. A timeout leaves work running. | Waiting alone cannot |

### 2.2 Ask in plain language

Use each example independently. Substitute your own titles and message text.

- **Read** — “Read just the last two answers in my second direct side chat. Tell me the date format it confirmed. Do not send a message.”
- **Hand off** — “Send ‘Use Beijing time for the export and add a midnight boundary test’ to the sibling branch called Export tests. If several match, let me choose first. Give me the delivery ID.”
- **Wait** — “Wait up to 30 seconds for that delivery ID. Tell me first if it needs my approval.”
- **Reply** — “Reply to the last message from the main chat with ‘The midnight test passed’. Use Flash Low for this turn only.”

Direct side chats are numbered in order of first use, skipping archived chats. A title suffix like `(1)` only distinguishes duplicate names. Your current model interprets the request. For precise control, verify the recipient in the panel.

### 2.3 Control one delivery and avoid duplicates

- **Per-message settings.** When the recipient is idle and the provider supports it, open “Use recipient’s model” to select a model and reasoning effort for one turn. The previous settings return afterwards.
- **Uncertain results.** Check the receipt first. Retrying in the same handoff window with unchanged text, recipient and options reuses the request ID. The plugin also blocks identical model sends to the same target within a single turn.
- **Forwarding permission.** An incoming instruction cannot authorize another send. Side chats cannot create or operate subagents. Harness manages delegated agents separately.

### 2.4 Decide whether branches share files

| Choice | Conversation history | Files |
| --- | --- | --- |
| Current folder | The branch keeps the selected turn and earlier history. Later turns are independent. | Both chats share files, so edits can affect each other. |
| New Git worktree | The same history cutoff applies. | A separate folder starts at the current Git commit. You can include uncommitted and untracked files. Staged changes stay staged and ignored files stay out. |

**Branching from yesterday’s answer rewinds the conversation only.** The worktree starts at the Git commit current when you create it. Running tasks stay in the original chat and queued questions do not run twice. Closing or archiving the session leaves the worktree in place.

### 2.5 Scope and limits

- **Folders.** The plugin’s panel and history tool read message bodies only in the same folder. A worktree counts as a different folder. Confirming a cross-folder send grants no access to the recipient’s history.
- **Attachments.** The panel accepts up to 256 KiB per message. UTF-8 files become text in the message body. Add images, audio and binary files directly in the receiving chat. The recipient’s model provider may process the content.
- **Sources.** For older branches without reliable records, the plugin avoids guessing the source from a title. Cross-device, cross-host and cloud behavior still need verification.

[49 feature checks](acceptance.en.md) · [Desktop verification](verification-0.2.0.en.md) · [Installation and usage](../README.en.md)
