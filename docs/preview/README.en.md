# SideChat Plus · A handoff in four steps

[简体中文](README.md) · [Install](../../README.en.md#install) · [Live Desktop checks](../verification-0.2.0.en.md)

This example follows a CSV export task. The previews render the [0.2.0 components](../../client) in the [test environment](../../test/ui.test.js) using fictional conversations, messages and paths. The layout is adapted for print. Theme and window size can change the appearance in Harness.

## 1. Find the side chat checking dates

Enter `/sideplus` in the main conversation. Check the relationship and session ID to distinguish conversations with the same title.

![Two side chats appear in the list. The date check has unread messages and the translation review is running.](en-list.png)

## 2. Confirm the recipient

Choose **Handoff** next to **Check date formats**. Check the folder and ID. You can quote a message from that conversation into your own draft or write a question and choose **Confirm and send**. Sending can wake the recipient.

![The handoff panel contains a question about date formats and a message from the recipient's history.](en-send.png)

## 3. Check for a reply

In **Messages**, find the outgoing message `7a0737bc`. Here the recipient completed a turn and also sent a direct reply, `814e4b60`. A completed turn alone does not guarantee a reply.

![The sent message and reply point to each other by ID.](en-receipts.png)

## 4. Branch to try a different approach

Choose a branch folder from a completed answer. Stay in the current folder to share files or use a new Git worktree based on the current commit. You can choose whether to include uncommitted changes.

![The branch panel offers the current folder and a new Git worktree.](en-branch.png)
