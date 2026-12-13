# SideChat Plus feature coverage

[简体中文](acceptance.md) · [Installation](../README.en.md) · [Version 0.2.0 checks](verification-0.2.0.en.md) · [Original test plan in Chinese](acceptance.csv)

We compared 49 behaviors on macOS using DeepSeek Harness Desktop 0.3.0-rc.1. This table records the strongest evidence for each row. It includes both original Harness features and additions from SideChat Plus. Some Codex behaviors still differ or have yet to be verified. The [original Desktop notes](desktop.md) identify the build used for each session.

| Evidence | Count | How to read it |
| --- | ---: | --- |
| Desktop | 21 | We used the installed app with SideChat Plus enabled in the everyday profile. |
| Native | 5 | We verified behavior provided by Harness itself in the same desktop app. |
| Host | 17 | We ran the installed Electron host with isolated settings and a local test model. |
| Component | 0 | No row relies solely on unit tests or an isolated UI component. |
| Partial | 5 | Only some conditions were covered, or a known difference remains. |
| Untested | 1 | The environment required for this check was unavailable. |

## Side chats

| ID | Behavior | Evidence | Observations and limits |
| --- | --- | --- | --- |
| S01 | Start a side conversation beside the main task | Desktop | The main conversation stayed open while multiple side chats opened on the right. Both inputs worked. We did not measure scroll drift in long threads. |
| S02 | Open a blank side chat with `/side` | Native | The official command opened a second side chat. SideChat Plus lets Harness handle this form first. |
| S03 | Open a side chat with a question | Desktop | `/side` with multiline Chinese text, quotes or English typed character by character sent the question only to the new side chat. With attachments, the draft stayed intact and a prompt asked us to open a side chat first. |
| S04 | Ask about selected text | Native | Selected text appeared in an unsent draft and could be removed. Multiline code selections still need more coverage. |
| S05 | Start a side chat with Option + Command + S | Desktop | The native shortcut opened a fourth side chat and focused its input. It created a single tab. |
| S06 | Move focus between the two inputs | Desktop | Control + / switched focus both ways and preserved both drafts. A component test covered shortcut conflicts. We did not test an active Chinese input method candidate list. |
| S07 | Move a queued question to a side chat | Desktop | We checked the message ID. The main session processed it zero times and the new side chat processed it once. In a separate host test, moving the middle of three questions preserved the order of the other two. |
| S08 | Open, switch and close multiple numbered tabs | Desktop | At least three independent tabs remained accessible after returning to the source. We did not compare all three drafts before and after closing the middle tab. |
| S09 | Keep the model and run state independent | Host | Two side chats made requests with different models, reasoning levels and approval policies. Cancelling one left the other and the main task running. |
| S10 | Continue the main task while a side chat runs | Desktop | A side chat answered while the main session waited until its scheduled timeout. In isolation, a pending main approval remained available when a side chat opened. |
| S11 | Reject nested side chats and invalid sources | Host | The host rejected empty source sessions and nesting. Subagents have limited entry points. We did not inspect every message in the daily window. |
| S12 | Use inherited context for follow-up questions | Native | Both sessions saw history from before creation. They could retrieve each other’s new markers through explicit read-only queries. |
| S13 | Treat inherited history as background | Host | Official SideChat cleared inherited tasks and plan state. A prompt requests read-only behavior by default. The sessions share filesystem access. |
| S14 | Limit subagent actions in a side chat | Host | We inspected the actual tools offered to the model and checked which ones resolved. Creating, forking, waiting on or messaging subagents and managing team tasks were unavailable in the side chat. The main chat retained delegation tools. |
| S15 | Display running, waiting and unread states | Desktop | An unread count of one survived opening an unrelated tab. Opening the matching side chat cleared it. The host also handled pending approval in a separate test. |
| S16 | Confirm closing a temporary chat and reopen it | Partial | Cancelling preserved the draft. Confirmation, automatic archiving and restoration worked in Desktop. A component test covered suppressing the prompt. Whether expiration matches Codex remains unverified. |
| S17 | Rediscover a previously used side chat | Desktop | Used chats reopened after restart. An unused archived chat retained its draft when restored in the same process. |
| S18 | Recover from an unavailable source or a failed load | Host | After we moved a source aside and restarted, the host rejected a stale selection. Restoring the original ID restored the link. Component tests covered reconnecting, matching receipts, retaining drafts during retries and reusing branches. Cross-device recovery is untested. |
| S19 | Handle archives and missing parent records | Host | Renaming, archiving and restoring worked. A running chat had to stop before archiving. We simulated missing source records only in an isolated profile and kept user content intact. |
| S20 | Bring selected results back into the main draft | Desktop | Both native quotes and quotes from receipts preserved the draft. We could remove individual quotes. Neither action sent a message automatically. |
| S21 | Check availability across clients and shared environments | Untested | We lacked a cloud session, a floating composer and a shared multi-device setup. We did verify that unauthenticated requests could not read the plugin’s endpoints. |

## Branches and working directories

| ID | Behavior | Evidence | Observations and limits |
| --- | --- | --- | --- |
| B01 | Start a branch from a menu or `/fork` | Desktop | `/fork` offered the current folder and opened a new branch. Harness continues to manage its own menu and shortcuts. |
| B02 | Branch from an earlier answer | Desktop | The folder dialog showed event 149. The new branch retained the elm marker while the later rosewood and spruce markers stayed in the source. The source remained available. |
| B03 | Continue the branch independently | Desktop | The new conversation had its own ID, history divider and sidebar entry. We could rename it and continue chatting. |
| B04 | Trace a branch back to its source | Desktop | After restart, the headers on branches from events 189 and 149 opened the correct original chat. Separate host checks covered two generations branching at the same event. |
| B05 | Distinguish conversation branches from delegated agents | Host | The list identified ordinary chats, side chats and branches by origin. It excluded delegated subagents. Native delegation could still deliver task completion notices. |
| B06 | Continue in the same working directory | Host | We checked both working directories and confirmed that files were shared. The dialog cautions that concurrent edits can affect both sessions. |
| B07 | Open a branch in a separate Git worktree | Host | A real worktree test covered its starting commit, safe reuse on retry, isolated writes and cross-folder delivery. A test repository covered partial staging, binary files, deletions, untracked files and ignored files. |
| B08 | Handle missing Git context or failed setup | Host | Tests covered a non-Git folder, an empty repository, an obstructed destination, an invalid source and retries. If setup had written files, it preserved them and allowed reuse of the session. |
| B09 | Respect completed turns while a task runs | Host | After running `/compact`, we branched at the current point and at turns one and two. Only the current point included the full summary. All three could continue. During an active run, the host retained recorded events and rejected an explicitly selected unfinished turn. |
| B10 | Turn a side chat into an ordinary conversation | Native | Branching from a side chat retained history up to the selected point. We could rename the new conversation and trace its side chat origin after restarting with the plugin enabled. |
| B11 | Handle an archived or missing source | Partial | The isolated host preserved branch history and avoided matching an unrelated chat with the same title. After restoring the source and restarting, the link returned. Simultaneous cleanup across windows is untested. |

## Sharing, delivery and replies

| ID | Behavior | Evidence | Observations and limits |
| --- | --- | --- | --- |
| M01 | Reference another conversation manually | Desktop | An `@` reference retrieved the test marker “冰河-3297”. After dragging in two workspace sessions, the main chat returned “信标-6832”. Isolated checks covered the three-session limit, deduplication, truncation notices and stable snapshots. Dragging a search result remains unverified. |
| M02 | Inherit context when creating a chat | Native | Both chats inherited the initial marker. Each retained its own later updates. Seeing new information from the other chat required an explicit query. |
| M03 | Find sessions by their content | Host | Native full-text search returned known content, handled an empty filter result and restricted results to a specified chat. Search worked after a restart. The test profile built its index on the first search. |
| M04 | Read a specific message from a related chat | Desktop | A real model followed a read-only request for the fifth side chat, returning the last two messages and answer event 267. Separate tests covered two generations at the same branch point and reading an inactive session without waking it. |
| M05 | Ask to send to the second side chat | Desktop | Without an ID, the model resolved the second direct side chat in order of first use and delivered exactly once. Its displayed title ended in “(1)”. Separate cases covered duplicate names, renamed chats and archives. |
| M06 | Deliver in both directions without changing windows | Desktop | The daily window covered the main chat and a side chat in both directions, sibling branches and background delivery. The five original native routes passed. The isolated host covered seven routes. |
| M07 | Deliver to idle, inactive or busy sessions | Partial | Checks covered cold starts, a busy queue and approval waits. An interrupted request stayed stopped when the recipient later answered something else. Harness controls wake-up and queuing. There is no separate silent inbox. |
| M08 | Distinguish delivery, processing, completion and reply | Desktop | Both ends showed matching original and reply IDs. Two senders sharing one response saw individual statuses and a shared-response notice in the host test. A processing receipt cannot establish whether a human read the message. |
| M09 | Keep provenance and authorization separate | Host | An incoming message could not authorize an automatic forward. No new forward appeared in the sender’s records. The tool labels history and quoted text as external data. |
| M10 | Exchange messages across folders and worktrees | Host | We checked a real worktree and another folder. Reading message bodies across folders was blocked by default. The panel could send to an explicitly confirmed destination. |
| M11 | Reject invalid targets and respect delegation boundaries | Host | The host rejected sending to self, archived or unavailable recipients and callers without send permission. A local echo model checked bidirectional messaging within a delegation tree, blocked delivery outside it and verified tool restrictions. Agent messages stayed outside ordinary receipts. |
| M12 | Forward several messages, long text and attachments | Partial | The preview restored chronological order when messages were selected in reverse. Long Chinese text, tables and emoji survived segmented reads. UTF-8 files become text, with a warning above 256 KiB. Images and binary files cannot be forwarded as original attachments. |
| M13 | Page through current, historical and archived conversations | Partial | In Desktop we paged through 24 conversations and filtered to seven related sessions. Other checks covered archives, folders and stable paging. List snapshots last five minutes. Cross-host behavior remains untested. |
| M14 | Inspect metadata and page through turns or individual events | Host | Tests covered metadata alone, turn and event paging, optional tool output, continuation after truncation and inactive sessions. Attachments expose their type only. |
| M15 | Select a model and reasoning level for a single request | Desktop | We chose Flash Low once in the panel and once through a Chinese request. Both runs returned to High afterwards. Isolated tests also covered switching models and restoration after interruption and restart. |
| M16 | Wait for multiple recipients with a cursor and timeout | Desktop | Waiting by delivery ID returned completion. A second wait from the same cursor timed out after 30 seconds without repeating the event. In an isolated two-recipient test, the wait returned first for the recipient needing approval. |
| M17 | Require explicit authorization for each new send | Host | Repeating the same panel request concurrently or after restart produced one message. The model could not resend identical text to the same target in one turn. It could send again in a new turn. An incoming message alone cannot authorize forwarding. The model still interprets the user’s intent. |
