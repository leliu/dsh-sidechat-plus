window.__ModuleLoader__.load({id:"dsh-sidechat-plus",factory(require){const module={exports:{}};const exports=module.exports;
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key2 of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key2) && key2 !== except)
        __defProp(to, key2, { get: () => from[key2], enumerable: !(desc = __getOwnPropDesc(from, key2)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// client/index.jsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);

// client/feedback.js
var import_react = require("react");
var LocalError = class extends Error {
  constructor(read) {
    super(read());
    this.read = read;
  }
};
var problem = (t, key2) => new LocalError(() => t(key2));
var explain = (error) => error instanceof LocalError ? error.read() : error?.message ?? String(error ?? "");
function useFeedback() {
  const [error, setError] = (0, import_react.useState)(null);
  return [explain(error), setError];
}

// client/index.jsx
var import_react12 = __toESM(require("react"), 1);

// client/i18n.js
var import_react2 = require("react");

// lib/language.js
function language(tag) {
  return !tag || /^zh(?:[-_]|$)/i.test(tag) ? "zh" : "en";
}
function format(template, values) {
  return template.replace(
    /\{(\w+)\}/g,
    (token, key2) => Object.hasOwn(values ?? {}, key2) ? String(values[key2]) : token
  );
}

// client/locales/zh.json
var zh_default = {
  "panel.title": "\u4F1A\u8BDD\u589E\u5F3A",
  "panel.open": "\u4F1A\u8BDD\u5173\u7CFB\u4E0E\u4EA4\u63A5",
  "panel.unread.one": "\u4F1A\u8BDD\u5173\u7CFB\u4E0E\u4EA4\u63A5 \xB7 {count} \u4E2A\u4FA7\u804A\u672A\u8BFB",
  "panel.unread.other": "\u4F1A\u8BDD\u5173\u7CFB\u4E0E\u4EA4\u63A5 \xB7 {count} \u4E2A\u4FA7\u804A\u672A\u8BFB",
  "panel.description": "\u67E5\u770B\u5B98\u65B9\u4FA7\u804A\u3001\u5206\u652F\u548C\u6536\u53D1\u80FD\u529B",
  "common.close": "\u5173\u95ED",
  "common.cancel": "\u53D6\u6D88",
  "common.reconnect": "\u91CD\u65B0\u8FDE\u63A5",
  "common.retry": "\u91CD\u8BD5",
  "common.refresh": "\u5237\u65B0",
  "common.next": "\u4E0B\u4E00\u9875",
  "common.previous": "\u4E0A\u4E00\u9875",
  "common.reading": "\u6B63\u5728\u8BFB\u53D6\u2026",
  "common.open": "\u6253\u5F00",
  "common.quote": "\u5F15\u7528\u5230\u5F53\u524D\u8349\u7A3F",
  "deps.side": "\u5B98\u65B9\u4FA7\u8FB9\u5BF9\u8BDD",
  "deps.query": "\u5B98\u65B9\u4F1A\u8BDD\u67E5\u8BE2",
  "deps.send": "\u5B98\u65B9\u6D88\u606F\u6295\u9012",
  "deps.fork": "\u539F\u751F\u4F1A\u8BDD\u5206\u53C9",
  "deps.enabled": "\u5DF2\u542F\u7528",
  "deps.disabled": "\u672A\u542F\u7528",
  "deps.status": "\u5B98\u65B9\u7EC4\u4EF6\u72B6\u6001",
  "deps.checking": "\u6B63\u5728\u68C0\u67E5\u5B98\u65B9\u7EC4\u4EF6\u2026",
  "deps.enableSide": "\u5728\u63D2\u4EF6\u7BA1\u7406\u5668\u5B89\u88C5\u5E76\u542F\u7528\u4E0E\u684C\u9762\u7248\u672C\u5BF9\u5E94\u7684 @deepseek-ai/dsh-client-ui-sidechat\u3002",
  "deps.enableQuery": "\u542F\u7528 tool-session-query \u548C\u4F1A\u8BDD\u641C\u7D22\u7D22\u5F15\u540E\uFF0C\u53EF\u6309\u76EE\u5F55\u67E5\u8BE2\u5386\u53F2\u3002",
  "deps.enableSend": "\u6295\u9012\u9700\u8981\u542F\u7528 tool-session-control\u3002\u542F\u7528\u540E\uFF0C\u62E5\u6709\u8BE5\u5DE5\u5177\u7684\u667A\u80FD\u4F53\u4E5F\u53EF\u4EE5\u5411\u5176\u4ED6\u76EE\u5F55\u7684\u4F1A\u8BDD\u53D1\u6D88\u606F\u3002",
  "close.preference": "\u5173\u95ED\u4E34\u65F6\u3001\u6709\u8349\u7A3F\u6216\u6B63\u5728\u8FD0\u884C\u7684\u4FA7\u804A\u524D\u8BE2\u95EE",
  "close.label": "\u5173\u95ED\u4FA7\u8FB9\u5BF9\u8BDD",
  "close.confirm": "\u5173\u95ED\u201C{title}\u201D\uFF1F",
  "close.running": "\u5173\u95ED\u6807\u7B7E\u540E\u4ECD\u4F1A\u5728\u540E\u53F0\u8FD0\u884C\uFF0C\u53EF\u4ECE\u4F1A\u8BDD\u9762\u677F\u91CD\u65B0\u6253\u5F00\u3002",
  "close.temporary": "\u6CA1\u6709\u53D1\u8FC7\u6D88\u606F\u7684\u4E34\u65F6\u4FA7\u804A\u4F1A\u81EA\u52A8\u5F52\u6863\u3002\u53EF\u5728\u201C\u5DF2\u5F52\u6863\u201D\u4E2D\u6062\u590D\u3002",
  "close.later": "\u4E4B\u540E\u53EF\u4EE5\u4ECE\u6765\u6E90\u4F1A\u8BDD\u91CD\u65B0\u6253\u5F00\u3002",
  "close.draft": "\u8FD8\u6709\u672A\u53D1\u9001\u7684\u8349\u7A3F\u3002\u5173\u95ED\u53EF\u80FD\u4E22\u5931\u8349\u7A3F\u6216\u9644\u4EF6\u3002",
  "close.skip": "\u4E0D\u518D\u8BE2\u95EE",
  "close.action": "\u5173\u95ED\u4FA7\u804A",
  "side.disabled": "\u8BF7\u5148\u542F\u7528\u5B98\u65B9\u4FA7\u8FB9\u5BF9\u8BDD\u3002\u539F\u6587\u5DF2\u4FDD\u7559\u3002",
  "side.attachment": "\u5E26\u9644\u4EF6\u65F6\u8BF7\u5148\u5355\u72EC\u6253\u5F00\u4FA7\u804A\uFF0C\u5728\u4FA7\u804A\u8F93\u5165\u6846\u53D1\u9001\u3002\u9644\u4EF6\u548C\u8349\u7A3F\u5DF2\u4FDD\u7559\u3002",
  "side.source": "\u8BF7\u4ECE\u666E\u901A\u4F1A\u8BDD\u53D1\u8D77\u4FA7\u804A\u3002",
  "side.title": "\u4FA7\u8FB9\u5BF9\u8BDD",
  "side.first": "\u8BF7\u5148\u5F00\u59CB\u4E00\u6B21\u4E3B\u5BF9\u8BDD\u3002",
  "side.failed": "\u65E0\u6CD5\u65B0\u5EFA\u4FA7\u804A\uFF0C\u95EE\u9898\u4ECD\u5728\u539F\u8F93\u5165\u6846\u3002",
  "side.switched": "\u4F60\u5DF2\u5207\u6362\u4F1A\u8BDD\uFF0C\u5DF2\u53D6\u6D88\u63D0\u95EE\u3002",
  "side.changed": "\u539F\u95EE\u9898\u5DF2\u53D8\u5316\uFF0C\u672A\u53D1\u9001\u3002",
  "side.unknown": "\u6295\u9012\u672A\u786E\u8BA4",
  "side.check": "\u6295\u9012\u7ED3\u679C\u672A\u786E\u8BA4\uFF0C\u8BF7\u68C0\u67E5\u4FA7\u804A\u540E\u518D\u8BD5\u3002",
  "side.checkMain": "\u4FA7\u804A\u5DF2\u5EFA\u597D\uFF0C\u6295\u9012\u7ED3\u679C\u672A\u786E\u8BA4\u3002\u8BF7\u67E5\u770B\u4FA7\u804A\uFF0C\u907F\u514D\u91CD\u590D\u53D1\u9001\u3002",
  "shortcut.focus": "\u805A\u7126\u4FA7\u8FB9\u5BF9\u8BDD\u8F93\u5165\u6846",
  "shortcut.toggle": "\u5207\u6362\u4E3B\u804A\u4E0E\u4FA7\u804A\u8F93\u5165\u6846",
  "fork.title": "\u521B\u5EFA\u5206\u652F",
  "fork.description": "\u4ECE\u4F1A\u8BDD\u5DF2\u5B8C\u6210\u7684\u8F6E\u6B21\u7EE7\u7EED",
  "nav.timeout": "\u7B49\u5F85\u4F1A\u8BDD\u5C31\u7EEA\u8D85\u65F6\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002",
  "nav.restore": "\u8BF7\u5148\u5728\u5F52\u6863\u9875\u6062\u590D\u6B64\u4F1A\u8BDD\u3002",
  "nav.missing": "\u6765\u6E90\u4F1A\u8BDD\u4E0D\u5728\u5F53\u524D\u5217\u8868\u4E2D\u6216\u5DF2\u5F52\u6863\u3002",
  "nav.enable": "\u8BF7\u542F\u7528\u5B98\u65B9\u4FA7\u8FB9\u5BF9\u8BDD\u63D2\u4EF6\u3002",
  "relation.parent": "\u76F4\u63A5\u6765\u6E90",
  "relation.branch": "\u5206\u652F",
  "relation.side": "\u4FA7\u804A",
  "relation.sibling": "\u540C\u7EA7",
  "relation.ancestor": "\u4E0A\u6E38",
  "relation.descendant": "\u4E0B\u6E38",
  "relation.other": "\u5176\u4ED6",
  "list.folder": "\u672C\u76EE\u5F55",
  "list.related": "\u5173\u8054\u4F1A\u8BDD",
  "list.all": "\u6240\u6709\u76EE\u5F55",
  "list.archived": "\u5DF2\u5F52\u6863",
  "list.new": "\u65B0\u5BF9\u8BDD",
  "list.untitled": "\u672A\u547D\u540D\u4F1A\u8BDD",
  "list.restoreSource": "\u8BF7\u5148\u6062\u590D\u6765\u6E90\u4F1A\u8BDD\u3002",
  "list.current": "\u5F53\u524D",
  "list.event": "\u4ECE\u4E8B\u4EF6 {event} \u5206\u652F",
  "list.mail": "\u6536\u53D1\u8BB0\u5F55",
  "list.search": "\u67E5\u627E\u4F1A\u8BDD",
  "list.placeholder": "\u6309\u6807\u9898\u3001\u4F1A\u8BDD\u7F16\u53F7\u6216\u76EE\u5F55\u67E5\u627E",
  "list.scope": "\u53EF\u6253\u5F00\u5176\u4ED6\u76EE\u5F55\u7684\u4F1A\u8BDD\u3002\u67E5\u8BE2\u5386\u53F2\u53EA\u9650\u540C\u4E00\u76EE\u5F55\u3002",
  "list.loading": "\u6B63\u5728\u67E5\u627E\u4F1A\u8BDD\u2026",
  "list.index": "\u7B2C {number} \u4E2A",
  "list.view": "\u67E5\u770B",
  "list.handoff": "\u4EA4\u63A5",
  "list.restore": "\u6062\u590D\u5E76\u6253\u5F00",
  "list.empty": "\u5F53\u524D\u8303\u56F4\u6CA1\u6709\u5176\u4ED6\u5339\u914D\u7684\u4F1A\u8BDD\u3002",
  "list.zero": "0 \u9879",
  "status.approval": "\u7B49\u5F85\u5BA1\u6279",
  "status.answer": "\u7B49\u5F85\u56DE\u7B54",
  "status.plan": "\u7B49\u5F85\u5BA1\u6838",
  "status.wait": "\u7B49\u5F85\u5904\u7406",
  "status.running": "\u8FD0\u884C\u4E2D",
  "status.error": "\u5904\u7406\u5931\u8D25",
  "status.unread": "\u672A\u8BFB",
  "source.unavailable": "\u6765\u6E90\u4E0D\u53EF\u7528",
  "source.archived": "\u6765\u6E90\u5DF2\u5F52\u6863",
  "source.back": "\u8FD4\u56DE\u6765\u6E90",
  "source.missing": "\u4F1A\u8BDD\u5DF2\u4E0D\u53EF\u7528",
  "source.hint": "{name} \xB7 \u4E8B\u4EF6 {event}",
  "queue.moved": "\u6D88\u606F\u5DF2\u79FB\u5230\u4FA7\u804A\u3002\u8BF7\u4ECE\u4F1A\u8BDD\u9762\u677F\u6253\u5F00\u3002",
  "queue.busy": "\u6B63\u5728\u79FB\u5230\u4FA7\u804A\u2026",
  "queue.title": "\u5C06\u6392\u961F\u7684\u95EE\u9898\u79FB\u5230\u4FA7\u804A",
  "queue.attachment": "\u9644\u4EF6",
  "queue.action": "\u79FB\u5230\u4FA7\u804A",
  "fork.busy": "\u6B63\u5728\u521B\u5EFA\u5206\u652F\u2026",
  "fork.worktreeBusy": "\u6B63\u5728\u51C6\u5907\u72EC\u7ACB\u5DE5\u4F5C\u6811\u2026",
  "fork.folderBusy": "\u6B63\u5728\u786E\u8BA4\u5DE5\u4F5C\u76EE\u5F55\u2026",
  "fork.empty": "\u6765\u6E90\u6CA1\u6709\u53EF\u5206\u652F\u7684\u5BF9\u8BDD\u3002",
  "fork.notAttached": "\u5DE5\u4F5C\u533A\u672A\u80FD\u6536\u5F55\u8BE5\u4F1A\u8BDD\u3002",
  "fork.exists": "\u5206\u652F\u4F1A\u8BDD\u5DF2\u521B\u5EFA\uFF0C\u91CD\u8BD5\u4E0D\u4F1A\u91CD\u590D\u521B\u5EFA\u3002",
  "fork.failed": "\u521B\u5EFA\u5206\u652F\u672A\u5B8C\u6210\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002",
  "fork.loading": "\u6B63\u5728\u68C0\u67E5\u5206\u652F\u4F4D\u7F6E\u2026",
  "fork.running": "\u4FDD\u7559\u4E3B\u804A\u5DF2\u8BB0\u5F55\u7684\u8FDB\u5C55\uFF0C\u8FDB\u884C\u4E2D\u7684\u4EFB\u52A1\u4ECD\u7559\u5728\u539F\u4F1A\u8BDD\u3002",
  "fork.history": "\u4FDD\u7559\u8FD9\u8F6E\u53CA\u4E4B\u524D\u7684\u5BF9\u8BDD\u3002",
  "fork.event": "\u65B0\u4F1A\u8BDD\u4ECE\u4E8B\u4EF6 #{event} \u4E4B\u540E\u72EC\u7ACB\u8BB0\u5F55\u3002",
  "fork.here": "\u5F53\u524D\u76EE\u5F55",
  "fork.shared": "\u4E24\u4E2A\u4F1A\u8BDD\u5171\u4EAB\u6587\u4EF6\uFF0C\u5BF9\u540C\u4E00\u6587\u4EF6\u7684\u4FEE\u6539\u4F1A\u76F8\u4E92\u5F71\u54CD\u3002",
  "fork.worktree": "\u65B0 Git \u5DE5\u4F5C\u6811",
  "fork.from": "\u4ECE\u5F53\u524D\u63D0\u4EA4 ",
  "fork.independent": " \u521B\u5EFA\uFF0C\u540E\u7EED\u4FEE\u6539\u4E92\u76F8\u72EC\u7ACB\u3002",
  "fork.copy": "\u5E26\u4E0A\u672A\u63D0\u4EA4\u7684\u4FEE\u6539\u548C\u672A\u8DDF\u8E2A\u6587\u4EF6",
  "fork.staged": "\u4FDD\u7559\u6682\u5B58\u72B6\u6001\uFF0C\u8DF3\u8FC7 Git \u5FFD\u7565\u7684\u6587\u4EF6\u3002",
  "fork.dirty": "\u5F53\u524D\u9879\u76EE\u8FD8\u6709\u672A\u63D0\u4EA4\u7684\u4FEE\u6539\uFF0C\u9ED8\u8BA4\u53EA\u5E26\u4E0A\u5DF2\u63D0\u4EA4\u7684\u7248\u672C\u3002",
  "fork.reuse": "\u6539\u7528\u5F53\u524D\u76EE\u5F55\u4F1A\u590D\u7528\u8FD9\u4E2A\u5206\u652F\u3002\u82E5 Git \u5DF2\u521B\u5EFA\u5DE5\u4F5C\u6811\uFF0C\u4F1A\u4FDD\u7559\u5DF2\u6709\u6587\u4EF6\u3002",
  "fork.view": "\u67E5\u770B\u5DF2\u5EFA\u5206\u652F",
  "fork.useHere": "\u6539\u7528\u5F53\u524D\u76EE\u5F55",
  "fork.createHere": "\u5728\u5F53\u524D\u76EE\u5F55\u5206\u652F",
  "fork.retry": "\u91CD\u8BD5\u72EC\u7ACB\u5DE5\u4F5C\u6811",
  "fork.createTree": "\u5728\u65B0\u5DE5\u4F5C\u6811\u5206\u652F",
  "fork.choose": "\u9009\u62E9\u5206\u652F\u76EE\u5F55",
  "role.user": "\u7528\u6237",
  "role.assistant": "\u52A9\u624B",
  "role.relay": "\u4F1A\u8BDD\u6765\u4FE1",
  "role.tool": "\u5DE5\u5177\u7ED3\u679C",
  "handoff.forwardTo": "\u8F6C\u53D1\u5230\u4F1A\u8BDD",
  "handoff.forward": "\u8F6C\u53D1",
  "history.changed": "\u6D88\u606F\u5DF2\u53D8\u5316\uFF0C\u8BF7\u5237\u65B0\u3002",
  "history.title": "\u5BF9\u65B9\u7684\u5386\u53F2\u6D88\u606F",
  "history.tools": "\u5305\u542B\u5DE5\u5177\u7ED3\u679C",
  "history.older": "\u66F4\u65E9",
  "history.newer": "\u66F4\u65B0",
  "history.selected": "\u5DF2\u9009 {count} \u6761\u6587\u5B57",
  "history.clear": "\u6E05\u7A7A",
  "history.quote": "\u5F15\u7528\u6240\u9009",
  "history.forward": "\u8F6C\u53D1\u6240\u9009",
  "history.empty": "\u8FD8\u6CA1\u6709\u53EF\u5F15\u7528\u7684\u6D88\u606F\u3002",
  "history.select": "\u9009\u62E9\u6D88\u606F {number}",
  "history.inherited": "\u7EE7\u627F",
  "history.interrupted": "\u5DF2\u4E2D\u65AD",
  "history.readMore": "\u7EE7\u7EED\u8BFB\u53D6",
  "history.attachments.one": "\u542B {count} \u4E2A\u9644\u4EF6\uFF0C\u53EA\u80FD\u5F15\u7528\u6216\u8F6C\u53D1\u6587\u5B57\u3002",
  "history.attachments.other": "\u542B {count} \u4E2A\u9644\u4EF6\uFF0C\u53EA\u80FD\u5F15\u7528\u6216\u8F6C\u53D1\u6587\u5B57\u3002",
  "handoff.unavailable": "\u8F93\u5165\u6846\u6682\u4E0D\u53EF\u7528\uFF0C\u8BF7\u56DE\u5230\u6765\u6E90\u4F1A\u8BDD\u540E\u91CD\u8BD5\u3002",
  "handoff.choose": "\u9009\u62E9\u6536\u4EF6\u4F1A\u8BDD\uFF0C\u786E\u8BA4\u540E\u518D\u53D1\u9001",
  "handoff.back": "\u2039 \u8FD4\u56DE\u5217\u8868",
  "handoff.open": "\u6253\u5F00\u4F1A\u8BDD \u2197",
  "handoff.noFolder": "\u65E0\u5DE5\u4F5C\u76EE\u5F55",
  "handoff.check": "\u6838\u5BF9\u6536\u53D1\u8BB0\u5F55",
  "mail.delivered": "\u5DF2\u6295\u9012",
  "handoff.progress": "\u6536\u4EF6\u65B9\u7684\u5904\u7406\u72B6\u6001\u8BF7\u67E5\u770B\u56DE\u6267\u3002",
  "handoff.receipt": "\u67E5\u770B\u56DE\u6267",
  "handoff.another": "\u518D\u53D1\u4E00\u6761",
  "handoff.reply": "\u56DE\u590D\u6765\u4FE1 #{id}",
  "handoff.message": "\u53D1\u9001\u5185\u5BB9",
  "handoff.placeholder": "\u53D1\u9001\u7ED9\u8FD9\u4E2A\u4F1A\u8BDD\uFF0C\u6216\u4ECE\u5386\u53F2\u8BB0\u5F55\u5F15\u7528\u5230\u5F53\u524D\u8349\u7A3F\u2026",
  "handoff.add": "\u52A0\u5165\u6587\u672C\u6587\u4EF6",
  "handoff.long": "\u8FC7\u957F\uFF0C\u8BF7\u5206\u6BB5",
  "handoff.confirmFolder": "\u786E\u8BA4\u53D1\u5F80\u4E0A\u9762\u663E\u793A\u7684\u5176\u4ED6\u76EE\u5F55",
  "handoff.wake": "\u4EE5\u4F1A\u8BDD\u6765\u4FE1\u9001\u8FBE \xB7 \u53EF\u80FD\u5524\u9192\u5BF9\u65B9",
  "handoff.sending": "\u6295\u9012\u4E2D\u2026",
  "handoff.send": "\u786E\u8BA4\u53D1\u9001",
  "handoff.disabled": "\u5B98\u65B9\u6295\u9012\u5C1A\u672A\u542F\u7528\u3002",
  "handoff.scope": "\u5386\u53F2\u8BFB\u53D6\u9650\u540C\u76EE\u5F55\uFF0C\u6253\u5F00\u5BF9\u65B9\u4F1A\u8BDD\u53EF\u67E5\u770B\u8BE6\u60C5\u3002",
  "compose.large": "\u5185\u5BB9\u8D85\u8FC7 256 KiB\uFF0C\u8BF7\u5206\u6BB5\u53D1\u9001\u3002\u6CA1\u6709\u622A\u65AD\u6216\u53D1\u9001\u6587\u5B57\u3002",
  "compose.binary": "\u5B98\u65B9\u4F1A\u8BDD\u6765\u4FE1\u53EA\u652F\u6301\u6587\u5B57\u3002\u53EF\u4EE5\u586B\u5199\u6536\u4EF6\u65B9\u80FD\u8BBF\u95EE\u7684\u6587\u4EF6\u8DEF\u5F84\uFF0C\u6216\u5728\u76EE\u6807\u4F1A\u8BDD\u4E0A\u4F20\u9644\u4EF6\u3002",
  "compose.incomplete": "\u8BF7\u5148\u8BFB\u5B8C\u6574\u6761\u6D88\u606F\u3002",
  "compose.file": "\u3014\u6587\u672C\u6587\u4EF6 {name}\u3015",
  "compose.quote": "\u3014{source} \xB7 {role} #{number}\u3015",
  "model.busy": "\u5BF9\u65B9\u6B63\u5728\u8FD0\u884C\uFF0C\u8BF7\u5148\u4F7F\u7528\u5176\u5F53\u524D\u8BBE\u7F6E\u3002",
  "model.tooltip": "\u4E3A\u8FD9\u6B21\u6D88\u606F\u5355\u72EC\u6307\u5B9A\u6A21\u578B\u548C\u601D\u8003\u5F3A\u5EA6",
  "model.trigger": "\u6CBF\u7528\u6536\u4EF6\u65B9\u6A21\u578B \u25BE",
  "model.loading": "\u6B63\u5728\u8BFB\u53D6\u53EF\u7528\u6A21\u578B\u2026",
  "model.label": "\u672C\u8F6E\u6A21\u578B",
  "model.keep": "\u6CBF\u7528\u6536\u4EF6\u65B9\u8BBE\u7F6E",
  "model.effort": "\u601D\u8003\u5F3A\u5EA6",
  "model.default": "\u6A21\u578B\u9ED8\u8BA4",
  "mail.queued": "\u6392\u961F\u4E2D",
  "mail.processing": "\u6B63\u5728\u5904\u7406",
  "mail.attention": "\u9700\u8981\u5904\u7406",
  "mail.completed": "\u8BE5\u8F6E\u5DF2\u5B8C\u6210",
  "mail.stopped": "\u5DF2\u505C\u6B62",
  "mail.blocked": "\u53D7\u963B",
  "mail.unavailable": "\u4F1A\u8BDD\u4E0D\u53EF\u7528",
  "mail.removed": "\u672A\u6D88\u8D39\uFF0C\u5DF2\u79BB\u961F",
  "mail.limit": "\u8FBE\u5230\u957F\u5EA6\u9650\u5236",
  "mail.answer": "\u7B49\u4F60\u56DE\u7B54",
  "mail.action": "\u7B49\u5F85\u64CD\u4F5C",
  "mail.back": "\u2039 \u8FD4\u56DE\u672A\u786E\u8BA4\u7684\u6295\u9012",
  "mail.list": "\u2039 \u4F1A\u8BDD\u5217\u8868",
  "mail.help": "\u4EC5\u8BB0\u5F55\u542F\u7528\u589E\u5F3A\u540E\u6536\u53D1\u7684\u6D88\u606F\u3002\u5904\u7406\u5B8C\u6210\u548C\u4E3B\u52A8\u56DE\u4FE1\u5206\u522B\u6807\u660E\u3002",
  "mail.check": "\u6B63\u5728\u67E5\u6536\u2026",
  "mail.empty": "\u8FD8\u6CA1\u6709\u6536\u53D1\u8BB0\u5F55\u3002",
  "mail.from": "\u6765\u81EA",
  "mail.to": "\u53D1\u7ED9",
  "mail.missing": "\u5DF2\u4E0D\u53EF\u7528",
  "mail.view": "\u67E5\u770B\u8BE5\u8F6E\u56DE\u7B54",
  "mail.shared": "\u67E5\u770B\u8BE5\u8F6E\u56DE\u7B54\uFF08\u8FD9\u4E00\u8F6E\u542B\u591A\u6761\u6765\u4FE1\uFF09",
  "mail.full": "\u8BF7\u5728\u6536\u4EF6\u4F1A\u8BDD\u67E5\u770B\u5B8C\u6574\u56DE\u7B54\u3002",
  "mail.sentReply": "\u5DF2\u56DE\u4FE1 #{id}",
  "mail.receivedReply": "\u5DF2\u6536\u5230\u56DE\u4FE1 #{id}",
  "mail.inReply": "\u56DE\u590D #{id}",
  "mail.reply": "\u56DE\u590D\u6765\u4FE1",
  "api.send": "\u672A\u80FD\u786E\u8BA4\u6295\u9012\u7ED3\u679C\u3002\u8BF7\u68C0\u67E5\u6536\u53D1\u8BB0\u5F55\uFF0C\u4FDD\u7559\u539F\u6587\u548C\u6536\u4EF6\u65B9\u91CD\u8BD5\u4F1A\u6CBF\u7528\u76F8\u540C\u7F16\u53F7\u3002",
  "api.move": "\u79FB\u4EA4\u7ED3\u679C\u672A\u786E\u8BA4\u3002\u8BF7\u5148\u6838\u5BF9\u6392\u961F\u6D88\u606F\u548C\u4F1A\u8BDD\u9762\u677F\uFF0C\u518D\u51B3\u5B9A\u662F\u5426\u91CD\u8BD5\u3002",
  "api.locate": "\u76EE\u5F55\u5207\u6362\u7ED3\u679C\u672A\u786E\u8BA4\u3002\u91CD\u8BD5\u5C06\u590D\u7528\u5DF2\u521B\u5EFA\u7684\u5206\u652F\u3002",
  "api.connect": "\u6682\u65F6\u65E0\u6CD5\u8FDE\u63A5\u4F1A\u8BDD\u589E\u5F3A\u670D\u52A1\uFF0C\u8BF7\u68C0\u67E5\u8FDE\u63A5\u540E\u91CD\u8BD5\u3002"
};

// client/locales/en.json
var en_default = {
  "panel.title": "SideChat Plus",
  "panel.open": "Conversations and handoff",
  "panel.unread.one": "Conversations and handoff \xB7 {count} unread side conversation",
  "panel.unread.other": "Conversations and handoff \xB7 {count} unread side conversations",
  "panel.description": "Browse side conversations, branches and messages",
  "common.close": "Close",
  "common.cancel": "Cancel",
  "common.reconnect": "Reconnect",
  "common.retry": "Retry",
  "common.refresh": "Refresh",
  "common.next": "Next",
  "common.previous": "Previous",
  "common.reading": "Reading\u2026",
  "common.open": "Open",
  "common.quote": "Quote in current draft",
  "deps.side": "Side conversations",
  "deps.query": "Session search",
  "deps.send": "Message delivery",
  "deps.fork": "Session branching",
  "deps.enabled": "Enabled",
  "deps.disabled": "Disabled",
  "deps.status": "Harness components",
  "deps.checking": "Checking Harness components\u2026",
  "deps.enableSide": "Install and enable the version of @deepseek-ai/dsh-client-ui-sidechat that matches your Desktop version.",
  "deps.enableQuery": "Enable tool-session-query and the session search index to read history in this folder.",
  "deps.enableSend": "Enable tool-session-control to send messages. Agents with this tool can also message sessions in other folders.",
  "close.preference": "Ask before closing a temporary or running side conversation, or one with a draft",
  "close.label": "Close side conversation",
  "close.confirm": "Close \u201C{title}\u201D?",
  "close.running": "Work will continue in the background. You can reopen this tab from the session panel.",
  "close.temporary": "A side conversation with no messages is archived automatically. You can restore it from Archived.",
  "close.later": "You can reopen it from the original conversation.",
  "close.draft": "You have an unsent draft. Closing may discard the draft or its attachments.",
  "close.skip": "Don\u2019t ask again",
  "close.action": "Close side conversation",
  "side.disabled": "Enable the Harness side conversation plugin first. Your draft is intact.",
  "side.attachment": "Open the side conversation first and send attachments from there. Your draft and attachments are intact.",
  "side.source": "Start a side conversation from a regular session.",
  "side.title": "Side conversation",
  "side.first": "Start the main conversation first.",
  "side.failed": "Couldn\u2019t open a side conversation. Your question is still in the original input.",
  "side.switched": "You switched sessions. Your question was not sent.",
  "side.changed": "Your question changed. Nothing was sent.",
  "side.unknown": "Delivery unconfirmed",
  "side.check": "Delivery is unconfirmed. Check the side conversation before retrying.",
  "side.checkMain": "The side conversation is open. Check it before resending because delivery is unconfirmed.",
  "shortcut.focus": "Focus the side conversation input",
  "shortcut.toggle": "Switch between main and side conversation inputs",
  "fork.title": "Branch conversation",
  "fork.description": "Continue from a completed turn",
  "nav.timeout": "The session took too long to open. Refresh and try again.",
  "nav.restore": "Restore this session from Archived first.",
  "nav.missing": "The source session is missing or archived.",
  "nav.enable": "Enable the Harness side conversation plugin.",
  "relation.parent": "Parent",
  "relation.branch": "Branch",
  "relation.side": "Side chat",
  "relation.sibling": "Sibling",
  "relation.ancestor": "Ancestor",
  "relation.descendant": "Descendant",
  "relation.other": "Other",
  "list.folder": "This folder",
  "list.related": "Related",
  "list.all": "All folders",
  "list.archived": "Archived",
  "list.new": "New conversation",
  "list.untitled": "Untitled session",
  "list.restoreSource": "Restore the original session first.",
  "list.current": "Current",
  "list.event": "Branched at event {event}",
  "list.mail": "Messages",
  "list.search": "Find sessions",
  "list.placeholder": "Search by title, session ID or folder",
  "list.scope": "You can open sessions in other folders. History is available only in this folder.",
  "list.loading": "Finding sessions\u2026",
  "list.index": "No. {number}",
  "list.view": "View",
  "list.handoff": "Handoff",
  "list.restore": "Restore and open",
  "list.empty": "No other sessions match these filters.",
  "list.zero": "0 results",
  "status.approval": "Awaiting approval",
  "status.answer": "Awaiting answer",
  "status.plan": "Awaiting review",
  "status.wait": "Action needed",
  "status.running": "Running",
  "status.error": "Failed",
  "status.unread": "Unread",
  "source.unavailable": "Source unavailable",
  "source.archived": "Source archived",
  "source.back": "Back to source",
  "source.missing": "Session unavailable",
  "source.hint": "{name} \xB7 Event {event}",
  "queue.moved": "Message moved. Open the side conversation from the session panel.",
  "queue.busy": "Moving to a side chat\u2026",
  "queue.title": "Move a queued question to a side chat",
  "queue.attachment": "Attachment",
  "queue.action": "Move to side chat",
  "fork.busy": "Creating branch\u2026",
  "fork.worktreeBusy": "Preparing a separate worktree\u2026",
  "fork.folderBusy": "Checking the working folder\u2026",
  "fork.empty": "There are no turns to branch from.",
  "fork.notAttached": "Couldn\u2019t add the session to the workspace.",
  "fork.exists": "The branch exists. Retrying will reuse it. ",
  "fork.failed": "Couldn\u2019t finish creating the branch. Refresh and try again.",
  "fork.loading": "Checking where to branch\u2026",
  "fork.running": "The branch includes progress so far. Active tasks stay in the original session. ",
  "fork.history": "The branch includes this turn and all earlier turns. ",
  "fork.event": "The new session has its own history after event #{event}.",
  "fork.here": "Current folder",
  "fork.shared": "Both sessions share files. Changes to a file affect both sessions.",
  "fork.worktree": "New Git worktree",
  "fork.from": "From commit ",
  "fork.independent": ". File changes will be independent.",
  "fork.copy": "Include uncommitted changes and untracked files",
  "fork.staged": "Keeps staged changes staged and skips files ignored by Git.",
  "fork.dirty": "You have uncommitted changes. Only committed files are included by default.",
  "fork.reuse": "Using the current folder reuses this branch. Any files in a new worktree will be kept.",
  "fork.view": "Open existing branch",
  "fork.useHere": "Use current folder",
  "fork.createHere": "Branch here",
  "fork.retry": "Retry new worktree",
  "fork.createTree": "Branch in new worktree",
  "fork.choose": "Choose branch folder",
  "role.user": "User",
  "role.assistant": "Assistant",
  "role.relay": "Incoming message",
  "role.tool": "Tool output",
  "handoff.forwardTo": "Forward to a session",
  "handoff.forward": "Forward",
  "history.changed": "The message changed. Please refresh.",
  "history.title": "Session history",
  "history.tools": "Include tool output",
  "history.older": "Older",
  "history.newer": "Newer",
  "history.selected": "{count} selected",
  "history.clear": "Clear",
  "history.quote": "Quote selection",
  "history.forward": "Forward selection",
  "history.empty": "No messages to quote yet.",
  "history.select": "Select message {number}",
  "history.inherited": "Inherited",
  "history.interrupted": "Interrupted",
  "history.readMore": "Read more",
  "history.attachments.one": "{count} attachment. Only text can be quoted or forwarded.",
  "history.attachments.other": "{count} attachments. Only text can be quoted or forwarded.",
  "handoff.unavailable": "The input is unavailable. Go back to the source session and try again.",
  "handoff.choose": "Choose a recipient, then confirm to send",
  "handoff.back": "\u2039 Back to list",
  "handoff.open": "Open session \u2197",
  "handoff.noFolder": "No working folder",
  "handoff.check": "Check messages",
  "mail.delivered": "Delivered",
  "handoff.progress": "Check the receipt for progress.",
  "handoff.receipt": "View receipt",
  "handoff.another": "Send another",
  "handoff.reply": "Reply to message #{id}",
  "handoff.message": "Message",
  "handoff.placeholder": "Write a message or quote text from this session\u2019s history\u2026",
  "handoff.add": "Add text files",
  "handoff.long": "Too long. Split the message",
  "handoff.confirmFolder": "Send to the other folder shown above",
  "handoff.wake": "An incoming message may wake the recipient",
  "handoff.sending": "Sending\u2026",
  "handoff.send": "Confirm and send",
  "handoff.disabled": "Harness message delivery is disabled.",
  "handoff.scope": "History is limited to this folder. Open the other session to see its history.",
  "compose.large": "This exceeds 256 KiB. Split the message. No text was truncated or sent.",
  "compose.binary": "Session messages support text only. Share an accessible file path or upload the attachment in the target session.",
  "compose.incomplete": "Load the full message first.",
  "compose.file": "[Text file {name}]",
  "compose.quote": "[{source} \xB7 {role} #{number}]",
  "model.busy": "The recipient is busy. Use its current settings.",
  "model.tooltip": "Choose a model and reasoning effort for this message only",
  "model.trigger": "Use recipient\u2019s model \u25BE",
  "model.loading": "Loading models\u2026",
  "model.label": "Model for this turn",
  "model.keep": "Use recipient\u2019s settings",
  "model.effort": "Reasoning effort",
  "model.default": "Model default",
  "mail.queued": "Queued",
  "mail.processing": "Processing",
  "mail.attention": "Needs attention",
  "mail.completed": "Turn completed",
  "mail.stopped": "Stopped",
  "mail.blocked": "Blocked",
  "mail.unavailable": "Session unavailable",
  "mail.removed": "Left queue unread",
  "mail.limit": "Length limit reached",
  "mail.answer": "Awaiting your answer",
  "mail.action": "Waiting for action",
  "mail.back": "\u2039 Back to unconfirmed delivery",
  "mail.list": "\u2039 Session list",
  "mail.help": "Shows messages sent or received since SideChat Plus was enabled. A completed turn and a direct reply are shown separately.",
  "mail.check": "Checking messages\u2026",
  "mail.empty": "No messages yet.",
  "mail.from": "From",
  "mail.to": "To",
  "mail.missing": "Unavailable",
  "mail.view": "View answer",
  "mail.shared": "View answer (multiple messages in this turn)",
  "mail.full": "Open the receiving session to see the full answer.",
  "mail.sentReply": "Replied #{id}",
  "mail.receivedReply": "Reply received #{id}",
  "mail.inReply": "In reply to #{id}",
  "mail.reply": "Reply",
  "api.send": "Delivery is unconfirmed. Check Messages. Retrying with the same text and recipient reuses the delivery ID.",
  "api.move": "Move unconfirmed. Check the queue and session panel before retrying.",
  "api.locate": "Folder change unconfirmed. Retrying will reuse the existing branch.",
  "api.connect": "Couldn\u2019t connect to SideChat Plus. Check the connection and try again."
};

// client/i18n.js
var namespace = "sidechat-plus";
var dictionaries = { zh: zh_default, en: en_default };
function localeOf(ctx) {
  return language(ctx?.locale?.getSnapshot().active);
}
function translator(ctx) {
  return ctx?.locale?.bind?.(namespace) ?? ((key2, values) => format(dictionaries[localeOf(ctx)][key2] ?? key2, values));
}
function useText(ctx) {
  const service = ctx.locale;
  (0, import_react2.useSyncExternalStore)(
    (cb) => service.subscribe(cb),
    () => service.getSnapshot()
  );
  return translator(ctx);
}

// client/api.js
function connectionError(ctx, op) {
  const t = translator(ctx);
  if (op === "send") return problem(t, "api.send");
  if (op === "move") return problem(t, "api.move");
  if (op === "locate") return problem(t, "api.locate");
  return problem(t, "api.connect");
}
async function api(ctx, op, data = {}, signal) {
  const timeout = AbortSignal.timeout(["send", "move", "locate", "wait", "cut"].includes(op) ? 3e5 : 3e4);
  let res, result;
  try {
    res = await fetch("/api/sidechat-plus", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "content-type": "application/json",
        "x-sidechat-plus": "1",
        "x-sidechat-plus-language": localeOf(ctx)
      },
      body: JSON.stringify({ ...data, op }),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout
    });
    result = await res.json();
  } catch (error) {
    if (signal?.aborted) throw error;
    throw connectionError(ctx, op);
  }
  if (!res.ok || !result?.ok) {
    if (typeof result?.error === "string") {
      const { translations, error } = result;
      if (typeof translations?.zh === "string" && typeof translations?.en === "string")
        throw new LocalError(() => translations[localeOf(ctx)]);
      throw new Error(error);
    }
    throw connectionError(ctx, op);
  }
  return result.value;
}

// client/source.jsx
var import_react3 = __toESM(require("react"), 1);

// client/navigation.js
var sidePrefix = "dsh-resource://sidechat/session/";
var sideAddress = (id) => sidePrefix + encodeURIComponent(id);
function sideId(address) {
  if (typeof address !== "string" || !address.startsWith(sidePrefix)) return;
  try {
    return decodeURIComponent(address.slice(sidePrefix.length)) || void 0;
  } catch {
    return void 0;
  }
}
function ready(ctx, store, pick, timeout = 6e3) {
  const t = translator(ctx);
  if (pick(store.getSnapshot())) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const finish = (error) => {
      clearTimeout(timer);
      stop();
      error ? reject(error) : resolve();
    };
    const timer = setTimeout(() => finish(problem(t, "nav.timeout")), timeout);
    const stop = store.subscribe(() => {
      if (pick(store.getSnapshot())) finish();
    });
    if (pick(store.getSnapshot())) finish();
  });
}
async function openConversation(ctx, row) {
  const t = translator(ctx);
  if (row.archived) throw problem(t, "nav.restore");
  const home = row.kind === "side" ? row.parent : row.id;
  if (!home || !ctx.sessions.list.getSnapshot().byId[home] || ctx.workspaces.list.getSnapshot().archivedSessionIds.includes(home)) {
    throw problem(t, "nav.missing");
  }
  if (row.kind === "side" && !ctx.get("remote.sidechat")) throw problem(t, "nav.enable");
  if (ctx.sidebarRight.isFullscreen()) ctx.sidebarRight.exitFullscreen();
  if (ctx.sidebarRight.mounted.getSnapshot() !== home) ctx.uiWorkspace.openSession(home);
  if (row.kind === "side") {
    await ready(ctx, ctx.sidebarRight.mounted, (id) => id === home);
    ctx.sidebarRight.openResourceIn(home, sideAddress(row.id), { kind: "sidechat" });
  }
}

// client/source.jsx
function installSource(ctx, show) {
  function Source({ sessionId, useSessions, useWorkspaces }) {
    const t = useText(ctx);
    const [source, setSource] = (0, import_react3.useState)(null);
    const parent = useSessions((s) => source?.sessionId === sessionId ? s.byId[source.parent] : void 0);
    const archived = useWorkspaces((s) => s.archivedSessionIds);
    (0, import_react3.useEffect)(() => {
      if (!sessionId) return;
      const ctrl = new AbortController();
      api(ctx, "source", { sessionId }, ctrl.signal).then((info) => {
        if (!ctrl.signal.aborted) setSource(info ? { ...info, sessionId } : null);
      }).catch(() => {
      });
      return () => ctrl.abort();
    }, [sessionId]);
    if (!source || sessionId !== source.sessionId) return null;
    const unavailable = !parent || archived.includes(parent.id);
    const label = !parent ? t("source.unavailable") : unavailable ? t("source.archived") : t("source.back");
    const open = () => {
      if (unavailable) {
        show({ sessionId });
        return;
      }
      openConversation(ctx, {
        id: parent.id,
        parent: parent.parentId,
        kind: parent.origin === "side" ? "side" : "chat"
      }).catch(() => show({ sessionId }));
    };
    return /* @__PURE__ */ import_react3.default.createElement(
      "button",
      {
        className: "scp-origin",
        title: t("source.hint", { name: parent?.displayTitle ?? t("source.missing"), event: source.cut }),
        onClick: open
      },
      /* @__PURE__ */ import_react3.default.createElement(
        "svg",
        {
          width: "15",
          height: "15",
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: "1.8",
          strokeLinecap: "round",
          strokeLinejoin: "round"
        },
        /* @__PURE__ */ import_react3.default.createElement("path", { d: "m9 5-6 6 6 6M3 11h11c4 0 6 2 6 6v2" })
      ),
      label
    );
  }
  ctx.effect(
    () => ctx.slots.inject(
      "conversation.session.header.actions",
      () => ctx.slots.register(
        {
          name: "conversation.session.header.actions",
          id: "sidechat-plus.origin",
          order: 35
        },
        Source
      )
    ),
    "sidechat-plus: branch source"
  );
}

// client/close-dialog.jsx
var import_react4 = __toESM(require("react"), 1);

// client/close.js
var key = "sidechat-plus.confirm-close-v1";
function asksBeforeClose() {
  try {
    return localStorage.getItem(key) !== "off";
  } catch {
    return true;
  }
}
function askBeforeClose(enabled) {
  try {
    enabled ? localStorage.removeItem(key) : localStorage.setItem(key, "off");
  } catch {
  }
}
function protectTabs(ctx, ask, enabled = asksBeforeClose) {
  const sidebar = ctx.sidebarRight;
  const close = sidebar.closeIn;
  if (typeof close !== "function" || typeof sidebar.tabsIn !== "function" || !Object.isExtensible(sidebar))
    return () => {
    };
  const previous = Object.getOwnPropertyDescriptor(sidebar, "closeIn");
  if (previous && !previous.configurable) return () => {
  };
  let active = true;
  function guarded(owner, tabId) {
    if (!active || !enabled()) return close.call(this, owner, tabId);
    const tabs = sidebar.tabsIn(owner);
    const tab = tabs.find((t) => t.id === tabId);
    const address = tab?.contentId;
    const id = sideId(address);
    if (!id || tab.kind !== "sidechat" || tabs.some((t) => t.id !== tabId && t.contentId === tab.contentId) || ctx.workspaces.list.getSnapshot().archivedSessionIds.includes(id))
      return close.call(this, owner, tabId);
    const list = ctx.sessions.list.getSnapshot();
    const row = list.byId[id];
    if (!row || row.parentId !== owner) return close.call(this, owner, tabId);
    const scope = ctx.sessions.scope(id);
    const snapshot = scope && ctx.conversation.input.for(scope).state.getSnapshot();
    const draft = !!(snapshot?.draft || snapshot?.attachmentIds?.length);
    const temporary = !list.projectionsBySession[owner]?.values?.sideConversations?.includes(id);
    if (!temporary && !draft && !row.running) return close.call(this, owner, tabId);
    ask({
      sessionId: owner,
      tabId,
      title: row.displayTitle,
      draft,
      temporary,
      running: row.running,
      finish: () => {
        if (active && sidebar.tabsIn(owner).some((t) => t.id === tabId && t.contentId === address))
          close.call(this, owner, tabId);
      }
    });
  }
  Object.defineProperty(sidebar, "closeIn", { configurable: true, value: guarded, writable: true });
  return () => {
    active = false;
    if (sidebar.closeIn !== guarded) return;
    if (previous) Object.defineProperty(sidebar, "closeIn", previous);
    else delete sidebar.closeIn;
  };
}

// client/close-dialog.jsx
function ClosePreference({ ctx }) {
  const t = useText(ctx);
  const [enabled, set] = (0, import_react4.useState)(asksBeforeClose);
  return /* @__PURE__ */ import_react4.default.createElement("label", null, /* @__PURE__ */ import_react4.default.createElement(
    "input",
    {
      type: "checkbox",
      checked: enabled,
      onChange: (e) => {
        set(e.target.checked);
        askBeforeClose(e.target.checked);
      }
    }
  ), " ", t("close.preference"));
}
function CloseDialog({ ctx, target, close }) {
  const t = useText(ctx);
  const ref = (0, import_react4.useRef)(null);
  const [skip, setSkip] = (0, import_react4.useState)(false);
  (0, import_react4.useEffect)(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return /* @__PURE__ */ import_react4.default.createElement("dialog", { ref, className: "scp-modal scp-small", "aria-label": t("close.label"), onCancel: close }, /* @__PURE__ */ import_react4.default.createElement("header", null, /* @__PURE__ */ import_react4.default.createElement("strong", null, t("close.confirm", { title: target.title }))), /* @__PURE__ */ import_react4.default.createElement("div", { className: "scp-body" }, target.running ? /* @__PURE__ */ import_react4.default.createElement("p", null, t("close.running")) : target.temporary ? /* @__PURE__ */ import_react4.default.createElement("p", null, t("close.temporary")) : /* @__PURE__ */ import_react4.default.createElement("p", null, t("close.later")), target.draft && /* @__PURE__ */ import_react4.default.createElement("p", { className: "scp-error" }, t("close.draft")), /* @__PURE__ */ import_react4.default.createElement("label", null, /* @__PURE__ */ import_react4.default.createElement("input", { type: "checkbox", checked: skip, onChange: (e) => setSkip(e.target.checked) }), " ", t("close.skip")), /* @__PURE__ */ import_react4.default.createElement("div", { className: "scp-foot" }, /* @__PURE__ */ import_react4.default.createElement("button", { onClick: close }, t("common.cancel")), /* @__PURE__ */ import_react4.default.createElement(
    "button",
    {
      className: "scp-primary",
      onClick: () => {
        if (skip) askBeforeClose(false);
        target.finish();
        close();
      }
    },
    t("close.action")
  ))));
}

// client/status.js
var import_react5 = require("react");
var empty = /* @__PURE__ */ new Map();
var noop = () => () => {
};
function useStatuses(ctx) {
  const service = ctx.get("uiSession.sessionStatus");
  return (0, import_react5.useSyncExternalStore)(
    service ? (cb) => service.subscribe(cb) : noop,
    service ? () => service.getSnapshot() : () => empty
  );
}
function describeStatus(status, row, t) {
  const pending = status?.pendingInteraction?.kind;
  if (pending)
    return {
      approval: t("status.approval"),
      question: t("status.answer"),
      questions: t("status.answer"),
      plan: t("status.plan")
    }[pending] ?? t("status.wait");
  if (status?.running ?? row.running) return t("status.running");
  if (status?.completionFailed) return t("status.error");
  if (status?.completionUnread) return t("status.unread");
  return "";
}
function useReadVisible(ctx, ref, id, unread) {
  (0, import_react5.useEffect)(() => {
    const node = ref.current, service = ctx.get("uiSession.sessionStatus");
    if (!node || !service || !unread) return;
    let visible = false, done = false;
    const read = () => {
      if (done || !visible || !document.hasFocus() || document.visibilityState !== "visible" || !node.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) || document.querySelector("dialog[open]"))
        return;
      done = true;
      service.mark(id, false).catch(() => {
        done = false;
      });
    };
    const observer = new IntersectionObserver((entries) => {
      visible = entries.at(-1).isIntersecting;
      read();
    });
    observer.observe(node);
    window.addEventListener("focus", read);
    document.addEventListener("focusin", read);
    document.addEventListener("visibilitychange", read);
    return () => {
      observer.disconnect();
      window.removeEventListener("focus", read);
      document.removeEventListener("focusin", read);
      document.removeEventListener("visibilitychange", read);
    };
  }, [ctx, ref, id, unread]);
}

// client/queue.jsx
var import_react6 = __toESM(require("react"), 1);
function installQueueDock(ctx) {
  function QueueSide({ sessionId, useProjection, useSessions }) {
    const t = useText(ctx);
    const inbox = useProjection("inbox");
    const origin = useSessions((s) => s.byId[sessionId]?.origin);
    const [busy, setBusy] = (0, import_react6.useState)(false);
    const rows = inbox?.["next-turn"]?.filter((m) => m.source?.kind === "user") ?? [];
    if (!rows.length || ["side", "subagent"].includes(origin) || !ctx.get("remote.sidechat")) return null;
    const move = async (item) => {
      setBusy(true);
      const input2 = ctx.conversation.input.for(ctx.sessions.scope(sessionId));
      let moved = false;
      try {
        const { id } = await api(ctx, "move", { sessionId, itemId: item.id, expected: text(item) });
        moved = true;
        await ready(ctx, ctx.sessions.list, (s) => !!s.byId[id]);
        if (ctx.sidebarRight.mounted.getSnapshot() === sessionId)
          await openConversation(ctx, { id, kind: "side", parent: sessionId });
      } catch (e) {
        input2.notify("error", moved ? t("queue.moved") : e.message);
      } finally {
        setBusy(false);
      }
    };
    const text = (m) => m.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    return /* @__PURE__ */ import_react6.default.createElement("details", { className: "scp-move" }, /* @__PURE__ */ import_react6.default.createElement("summary", null, busy ? t("queue.busy") : t("queue.title")), rows.map((m, index) => /* @__PURE__ */ import_react6.default.createElement("div", { key: m.id, className: "scp-current" }, /* @__PURE__ */ import_react6.default.createElement("strong", { title: text(m) }, index + 1, ". ", text(m) || t("queue.attachment")), /* @__PURE__ */ import_react6.default.createElement("button", { disabled: busy, type: "button", onClick: () => move(m) }, t("queue.action")))));
  }
  ctx.effect(
    () => ctx.slots.inject(
      "conversation.input.dock",
      () => ctx.slots.register(
        {
          name: "conversation.input.dock",
          id: "sidechat-plus.move",
          order: 21
        },
        QueueSide
      )
    ),
    "sidechat-plus: move queue item"
  );
}

// client/commands.js
function parseSide(line) {
  const match = /^\/side(?:\s+([\s\S]*))?$/.exec(line.trim());
  return match ? (match[1] ?? "").trim() : void 0;
}
function input(ctx, id) {
  const scope = ctx.sessions.scope(id);
  if (scope) return ctx.conversation.input.for(scope);
}
async function routeSide(ctx, sessionId, line, signal, { attachments = 0 } = {}) {
  const t = translator(ctx);
  const question = parseSide(line);
  if (question === void 0) return;
  const side = ctx.get("remote.sidechat");
  if (!side) throw new Error(t("side.disabled"));
  if (!question) return;
  if (attachments) throw new Error(t("side.attachment"));
  const main = ctx.sessions.scope(sessionId);
  const source = ctx.sessions.list.getSnapshot().byId[sessionId];
  if (!main || !source || source.origin === "side" || source.origin === "subagent")
    throw new Error(t("side.source"));
  signal.throwIfAborted();
  const result = await side.fork({ sessionId, titlePrefix: t("side.title") });
  const id = result.ok ? result.value.sessionId : result.error.code === "session/workspace-attach-failed" ? result.error.details.sessionId : void 0;
  if (!id)
    throw new Error(result.error.code === "session/fork-unavailable" ? t("side.first") : t("side.failed"));
  const cleanup = async () => {
    try {
      await side.archiveUnused({ sessionId: id });
    } catch {
    }
  };
  try {
    await ready(
      ctx,
      ctx.sessions.list,
      (s) => s.byId[id]?.origin === "side" && s.byId[id]?.parentId === sessionId
    );
    signal.throwIfAborted();
    if (ctx.sidebarRight.mounted.getSnapshot() !== sessionId) throw new Error(t("side.switched"));
    ctx.sidebarRight.openResourceIn(sessionId, sideAddress(id), { kind: "sidechat" });
    if (!main.bail(main, "slash/input-consume-token", { guard: { kind: "bare-token", token: line.trim() } }))
      throw new Error(t("side.changed"));
  } catch (e) {
    await cleanup();
    throw e;
  }
  try {
    const answer = await ctx.get("remote.session").prompt({
      requestId: crypto.randomUUID(),
      sessionId: id,
      mode: "queue",
      content: [{ type: "text", text: question }],
      clientTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
    });
    if (!answer.ok) throw new Error(t("side.unknown"));
  } catch {
    const binding = ctx.sessions.binding(id);
    if (binding)
      ctx.conversation.input.requestDraftInitialization(binding, {
        prompt: question,
        whenDraftExists: "keep"
      });
    input(ctx, id)?.notify("error", t("side.check"));
    input(ctx, sessionId)?.notify("error", t("side.checkMain"));
  }
  return "handled";
}
function focusChoice(sidebar, target, force = false) {
  const main = sidebar.mounted.getSnapshot();
  if (!main) return;
  const tabs = sidebar.tabsIn(main).filter((t) => t.kind === "sidechat" && sideId(t.contentId));
  const focused = sidebar.focusedTarget(target);
  if (!force && focused?.tabId && tabs.some((t) => t.id === focused.tabId)) return { id: main };
  const tab = tabs.find((t) => t.id === sidebar.active()?.id) ?? tabs.at(-1);
  if (tab) return { id: sideId(tab.contentId), tab: tab.id };
}
function installShortcut(ctx, force) {
  const t = translator(ctx);
  const binding = { code: "Slash", modifiers: ["control"] };
  const command = {
    id: force ? "sidechat-plus.focus-side" : "sidechat-plus.toggle-input",
    label: () => force ? t("shortcut.focus") : t("shortcut.toggle"),
    aliases: force ? ["focus side chat"] : ["switch conversation", "\u4E3B\u4FA7\u5207\u6362"],
    regions: ["page", "editable"],
    modals: [],
    defaults: force ? {} : { "desktop:macos": binding },
    resolve: ({ target, modal }) => {
      if (modal || target?.closest("dialog[open]")) return { status: "pass" };
      const next = focusChoice(ctx.sidebarRight, target, force);
      if (!next) return { status: "pass" };
      return {
        status: "handled",
        run: () => {
          if (next.tab) ctx.sidebarRight.focus(next.tab);
          else if (ctx.sidebarRight.isFullscreen()) ctx.sidebarRight.exitFullscreen();
          requestAnimationFrame(() => input(ctx, next.id)?.focus());
        }
      };
    }
  };
  ctx.effect(() => {
    if (ctx.shortcuts.catalog.getSnapshot().some((entry) => entry.id === command.id)) return () => {
    };
    try {
      return ctx.shortcuts.register(command);
    } catch (error) {
      ctx.logger.warn("sidechat-plus: shortcut default unavailable", error?.message);
      return ctx.shortcuts.register({ ...command, defaults: {} });
    }
  }, "sidechat-plus: input focus");
}
function installCommands(ctx, show) {
  const t = translator(ctx);
  ctx.effect(
    () => ctx.inputTriggers.registerSource({
      trigger: "/",
      name: "sidechat-plus-question",
      showGroupTitle: false,
      candidates: async () => [],
      onPick: () => void 0,
      matchEnter: (session, line, signal, envelope) => routeSide(ctx, session.sessionId, line, signal, envelope)
    }),
    "sidechat-plus: trailing question"
  );
  try {
    ctx.effect(
      () => ctx.commandUi.register({
        name: "fork",
        label: () => t("fork.title"),
        description: () => t("fork.description"),
        available: () => true,
        ui: { kind: "action", run: ({ sessionId }) => show({ sessionId, mode: "fork" }) }
      }),
      "sidechat-plus: fork"
    );
  } catch (error) {
    ctx.logger.warn("sidechat-plus: /fork already provided", error?.name);
  }
  installShortcut(ctx, false);
  installShortcut(ctx, true);
}

// client/fork.jsx
var import_react7 = __toESM(require("react"), 1);
function Fork({ ctx, target, close, lock }) {
  const t = useText(ctx);
  const [error, setError] = useFeedback();
  const [busy, setBusy] = (0, import_react7.useState)("");
  const [info, setInfo] = (0, import_react7.useState)();
  const [copy, setCopy] = (0, import_react7.useState)(false);
  const [load, retry] = (0, import_react7.useState)(0);
  const created = (0, import_react7.useRef)();
  const sessionId = target.sessionId;
  const child = created.current;
  (0, import_react7.useEffect)(() => {
    const abort = new AbortController();
    setError("");
    setInfo();
    setCopy(false);
    api(ctx, "cut", { sessionId, atSeq: target.seq }, abort.signal).then((res) => {
      if (!abort.signal.aborted) setInfo(res);
    }).catch((e) => {
      if (!abort.signal.aborted) setError(e);
    });
    return () => abort.abort();
  }, [sessionId, target.seq, load]);
  const open = () => {
    ctx.uiWorkspace.openSession(created.current);
    lock.current = false;
    close();
  };
  async function create(isolated) {
    if (lock.current || !info) return;
    lock.current = true;
    setBusy("fork.busy");
    setError("");
    try {
      if (!created.current) {
        const made = (id) => {
          created.current = id;
        };
        created.current = await ctx.uiWorkspace.forkSession(sessionId, made, {
          atSeq: info.seq,
          allowMigration: false
        });
      }
      if (info.cwd && !info.remote) {
        setBusy(isolated ? "fork.worktreeBusy" : "fork.folderBusy");
        await api(ctx, "locate", {
          sessionId,
          childId: created.current,
          cwd: info.cwd,
          ...isolated ? { head: info.git.head, copy } : {}
        });
      }
      open();
    } catch (e) {
      const createdAlready = !!created.current;
      setError(
        new LocalError(() => {
          const reason = e.rpcError?.code === "session/fork-unavailable" ? t("fork.empty") : e.rpcError?.code === "session/workspace-attach-failed" ? t("fork.notAttached") : explain(e);
          return (createdAlready ? t("fork.exists") : "") + (reason || t("fork.failed"));
        })
      );
    } finally {
      lock.current = false;
      setBusy("");
    }
  }
  return /* @__PURE__ */ import_react7.default.createElement("section", { className: "scp-fork" }, /* @__PURE__ */ import_react7.default.createElement("h3", { className: "scp-title" }, t("fork.title")), !info && !error && /* @__PURE__ */ import_react7.default.createElement("p", null, t("fork.loading")), info && /* @__PURE__ */ import_react7.default.createElement(import_react7.default.Fragment, null, /* @__PURE__ */ import_react7.default.createElement("p", null, info.running ? t("fork.running") : t("fork.history"), t("fork.event", { event: info.seq })), /* @__PURE__ */ import_react7.default.createElement("div", { className: "scp-project" }, /* @__PURE__ */ import_react7.default.createElement("strong", null, t("fork.here")), info.cwd && /* @__PURE__ */ import_react7.default.createElement("span", null, info.cwd), /* @__PURE__ */ import_react7.default.createElement("small", null, t("fork.shared"))), /* @__PURE__ */ import_react7.default.createElement("div", { className: "scp-project" }, /* @__PURE__ */ import_react7.default.createElement("strong", null, t("fork.worktree")), info.git.available ? /* @__PURE__ */ import_react7.default.createElement(import_react7.default.Fragment, null, /* @__PURE__ */ import_react7.default.createElement("span", null, t("fork.from"), /* @__PURE__ */ import_react7.default.createElement("code", null, info.git.head.slice(0, 10)), t("fork.independent")), info.git.dirty && /* @__PURE__ */ import_react7.default.createElement("label", null, /* @__PURE__ */ import_react7.default.createElement(
    "input",
    {
      type: "checkbox",
      disabled: !!busy,
      checked: copy,
      onChange: (e) => setCopy(e.target.checked)
    }
  ), " ", t("fork.copy")), info.git.dirty && /* @__PURE__ */ import_react7.default.createElement("small", null, copy ? t("fork.staged") : t("fork.dirty"))) : /* @__PURE__ */ import_react7.default.createElement("small", null, info.git.reasons?.[localeOf(ctx)] ?? info.git.reason))), error && /* @__PURE__ */ import_react7.default.createElement("p", { role: "alert", className: "scp-error" }, error, !child && /* @__PURE__ */ import_react7.default.createElement("button", { onClick: () => retry(load + 1) }, t("common.refresh"))), child && error && info?.git.available && /* @__PURE__ */ import_react7.default.createElement("p", { className: "scp-muted" }, t("fork.reuse")), busy && /* @__PURE__ */ import_react7.default.createElement("p", { role: "status" }, t(busy)), /* @__PURE__ */ import_react7.default.createElement("div", { className: "scp-foot" }, /* @__PURE__ */ import_react7.default.createElement("button", { disabled: !!busy, onClick: close }, child ? t("common.close") : t("common.cancel")), child && !busy && /* @__PURE__ */ import_react7.default.createElement("button", { onClick: open }, t("fork.view")), /* @__PURE__ */ import_react7.default.createElement("button", { disabled: !!busy || !info, className: "scp-primary", onClick: () => create(false) }, child ? t("fork.useHere") : t("fork.createHere")), info?.git.available && /* @__PURE__ */ import_react7.default.createElement("button", { disabled: !!busy, className: "scp-isolate", onClick: () => create(true) }, child ? t("fork.retry") : t("fork.createTree"))));
}
function installForkAction(ctx, show) {
  function Choose({ sessionId, messageId, useChat, useSessions }) {
    const t = useText(ctx);
    const allowed = useSessions((s) => s.byId[sessionId]?.origin !== "subagent");
    const seq = useChat((s) => {
      for (const node of s.nodes.values()) {
        if (node.kind === "turn-tail" && node.data.closing?.finalNode?.messageId === messageId)
          return node.data.seq;
      }
    });
    if (!allowed || !Number.isSafeInteger(seq)) return null;
    return /* @__PURE__ */ import_react7.default.createElement(
      "button",
      {
        type: "button",
        className: "scp-link scp-forward",
        "aria-label": t("fork.choose"),
        title: t("fork.choose"),
        onClick: () => show({ sessionId, mode: "fork", seq })
      },
      /* @__PURE__ */ import_react7.default.createElement(
        "svg",
        {
          width: "16",
          height: "16",
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: "1.7",
          strokeLinecap: "round",
          strokeLinejoin: "round"
        },
        /* @__PURE__ */ import_react7.default.createElement("path", { d: "M3 8V5a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v3M3 8h12M3 8v10a2 2 0 0 0 2 2h5m6-1a5 5 0 0 0 5-5M16 19v-6" }),
        /* @__PURE__ */ import_react7.default.createElement("circle", { cx: "16", cy: "20", r: "1.5" }),
        /* @__PURE__ */ import_react7.default.createElement("circle", { cx: "16", cy: "12", r: "1.5" }),
        /* @__PURE__ */ import_react7.default.createElement("circle", { cx: "21", cy: "13", r: "1.5" })
      )
    );
  }
  const name = "conversation.chat.assistant-actions";
  ctx.effect(
    () => ctx.slots.inject(
      name,
      () => ctx.slots.register({ name, id: "sidechat-plus.choose-fork", order: 125 }, Choose)
    ),
    "sidechat-plus: historical worktree"
  );
}

// client/handoff.jsx
var import_react11 = __toESM(require("react"), 1);

// client/compose.js
var MAX_BYTES = 256 * 1024;
var sizeOf = (text) => new TextEncoder().encode(text).length;
function combine(first, second) {
  return first ? first + "\n\n" + second : second;
}
function selectedText(items, source, labels, t = translator()) {
  return [...items].sort((a, b) => a.seq - b.seq).map((item) => {
    if (item.nextOffset != null || !item.text) throw problem(t, "compose.incomplete");
    return t("compose.quote", { source, role: labels[item.role], number: item.seq }) + "\n" + item.text;
  }).join("\n\n");
}
async function appendFiles(draft, files, t = translator()) {
  let size = sizeOf(draft);
  let next = draft;
  for (const f of files) {
    if (f.size + size > MAX_BYTES) throw problem(t, "compose.large");
    if (/^(image|audio|video)\//i.test(f.type)) throw problem(t, "compose.binary");
    const bytes = await f.arrayBuffer();
    let text;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      throw problem(t, "compose.binary");
    }
    if (text.includes("\0")) throw problem(t, "compose.binary");
    const name = f.name.replace(/[\n\r\0]/g, " ");
    next = combine(next, t("compose.file", { name }) + "\n" + text);
    size = sizeOf(next);
    if (size > MAX_BYTES) throw problem(t, "compose.large");
  }
  return next;
}

// client/model.jsx
var import_react8 = __toESM(require("react"), 1);
function ModelChoice({ ctx, row, value, change, disabled }) {
  const t = useText(ctx);
  const [load, setLoad] = (0, import_react8.useState)(0);
  const [models, setModels] = (0, import_react8.useState)();
  const [error, setError] = useFeedback();
  (0, import_react8.useEffect)(() => {
    if (!load) return;
    const abort = new AbortController();
    setError("");
    api(ctx, "models", { targetId: row.id }, abort.signal).then((result) => {
      if (!abort.signal.aborted) setModels(result);
    }).catch((e) => {
      if (!abort.signal.aborted) setError(e);
    });
    return () => abort.abort();
  }, [load, row.id]);
  const selected = models?.models.find((item) => item.id === value?.model);
  if (!load)
    return /* @__PURE__ */ import_react8.default.createElement(
      "button",
      {
        type: "button",
        className: "scp-custom",
        disabled: disabled || row.running,
        title: row.running ? t("model.busy") : t("model.tooltip"),
        onClick: () => setLoad(1)
      },
      t("model.trigger")
    );
  if (error)
    return /* @__PURE__ */ import_react8.default.createElement("div", { className: "scp-error" }, error, /* @__PURE__ */ import_react8.default.createElement("button", { onClick: () => setLoad(load + 1) }, t("common.retry")));
  if (!models) return /* @__PURE__ */ import_react8.default.createElement("div", { className: "scp-muted" }, t("model.loading"));
  return /* @__PURE__ */ import_react8.default.createElement("div", { className: "scp-model" }, /* @__PURE__ */ import_react8.default.createElement("label", null, t("model.label"), /* @__PURE__ */ import_react8.default.createElement(
    "select",
    {
      "aria-label": t("model.label"),
      disabled,
      value: value?.model ?? "",
      onChange: (e) => change(e.target.value ? { model: e.target.value, provider: models.provider } : void 0)
    },
    /* @__PURE__ */ import_react8.default.createElement("option", { value: "" }, t("model.keep")),
    models.models.map((m) => /* @__PURE__ */ import_react8.default.createElement("option", { key: m.id, value: m.id }, m.name))
  )), selected?.efforts?.length > 0 && /* @__PURE__ */ import_react8.default.createElement("label", null, t("model.effort"), /* @__PURE__ */ import_react8.default.createElement(
    "select",
    {
      "aria-label": t("model.effort"),
      disabled,
      value: value.reasoningEffort ?? "",
      onChange: (e) => change({ ...value, reasoningEffort: e.target.value || void 0 })
    },
    /* @__PURE__ */ import_react8.default.createElement("option", { value: "" }, t("model.default")),
    selected.efforts.map((e) => /* @__PURE__ */ import_react8.default.createElement("option", { key: e.id, value: e.id }, e.name))
  )));
}

// client/mail.jsx
var import_react10 = __toESM(require("react"), 1);

// client/browser.jsx
var import_react9 = __toESM(require("react"), 1);
function LinkIcon({ size = 17 }) {
  return /* @__PURE__ */ import_react9.default.createElement(
    "svg",
    {
      "aria-hidden": "true",
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.7",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    },
    /* @__PURE__ */ import_react9.default.createElement("circle", { cx: "6", cy: "5", r: "2.5" }),
    /* @__PURE__ */ import_react9.default.createElement("circle", { cx: "6", cy: "19", r: "2.5" }),
    /* @__PURE__ */ import_react9.default.createElement("circle", { cx: "18", cy: "5", r: "2.5" }),
    /* @__PURE__ */ import_react9.default.createElement("path", { d: "M6 8v8m0-3h6a6 6 0 0 0 6-5" })
  );
}
var caption = (row, t) => row.title || (row.blank ? t("list.new") : t("list.untitled"));
var shortId = (id) => id?.slice(-8);
function Browser({ target, ctx, close, choose, mail }) {
  const t = useText(ctx);
  const relation = {
    parent: t("relation.parent"),
    branch: t("relation.branch"),
    side: t("relation.side"),
    sibling: t("relation.sibling"),
    ancestor: t("relation.ancestor"),
    descendant: t("relation.descendant"),
    other: t("relation.other")
  };
  const tabs = [
    ["all", t("list.folder")],
    ["related", t("list.related")],
    ["allFolders", t("list.all")],
    ["archived", t("list.archived")]
  ];
  const statuses = useStatuses(ctx);
  const [filter, setFilter] = (0, import_react9.useState)("all");
  const [query, setQuery] = (0, import_react9.useState)("");
  const [cursor, setCursor] = (0, import_react9.useState)(0);
  const [data, setData] = (0, import_react9.useState)(null);
  const [error, setError] = useFeedback();
  const [revision, refresh] = (0, import_react9.useState)(0);
  (0, import_react9.useEffect)(() => {
    const ctrl = new AbortController();
    setError("");
    setData(null);
    const timer = setTimeout(
      () => {
        api(
          ctx,
          "list",
          {
            sessionId: target.sessionId,
            query,
            cursor,
            limit: 12,
            archived: filter === "archived",
            allFolders: filter === "allFolders",
            relatedOnly: filter === "related"
          },
          ctrl.signal
        ).then((result) => {
          if (!ctrl.signal.aborted) setData(result);
        }).catch((e) => {
          if (!ctrl.signal.aborted) setError(e);
        });
      },
      query ? 150 : 0
    );
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [target, query, cursor, filter, revision]);
  const reset = () => {
    setCursor(0);
    refresh(revision + 1);
  };
  const open = async (row) => {
    try {
      await openConversation(ctx, row);
      close();
    } catch (e) {
      setError(e);
    }
  };
  const restore = async (row) => {
    try {
      if (!row.parent || ctx.workspaces.list.getSnapshot().archivedSessionIds.includes(row.parent))
        throw problem(t, "list.restoreSource");
      await ctx.uiWorkspace.unarchiveSession(row.id);
      await ready(ctx, ctx.workspaces.list, (s) => !s.archivedSessionIds.includes(row.id));
      await openConversation(ctx, { ...row, archived: false });
      close();
    } catch (e) {
      setError(e);
    }
  };
  return /* @__PURE__ */ import_react9.default.createElement(import_react9.default.Fragment, null, data && /* @__PURE__ */ import_react9.default.createElement("div", { className: "scp-current" }, /* @__PURE__ */ import_react9.default.createElement("span", null, t("list.current")), /* @__PURE__ */ import_react9.default.createElement("strong", null, caption(data.current, t)), data.current.cut != null && /* @__PURE__ */ import_react9.default.createElement("span", null, t("list.event", { event: data.current.cut }))), /* @__PURE__ */ import_react9.default.createElement("div", { className: "scp-tabs" }, tabs.map(([key2, label]) => /* @__PURE__ */ import_react9.default.createElement(
    "button",
    {
      key: key2,
      "aria-pressed": filter === key2,
      onClick: () => {
        setCursor(0);
        setFilter(key2);
      }
    },
    label
  )), mail && /* @__PURE__ */ import_react9.default.createElement("button", { style: { marginLeft: "auto" }, onClick: mail }, t("list.mail"))), /* @__PURE__ */ import_react9.default.createElement(
    "input",
    {
      className: "scp-input",
      type: "search",
      value: query,
      "aria-label": t("list.search"),
      placeholder: t("list.placeholder"),
      onChange: (event) => {
        setQuery(event.target.value);
        setCursor(0);
      }
    }
  ), error && /* @__PURE__ */ import_react9.default.createElement("p", { className: "scp-error", role: "alert" }, error, /* @__PURE__ */ import_react9.default.createElement("button", { onClick: reset }, t("common.refresh"))), filter === "allFolders" && /* @__PURE__ */ import_react9.default.createElement("p", { className: "scp-muted" }, t("list.scope")), /* @__PURE__ */ import_react9.default.createElement("div", { className: "scp-rows" }, !data && !error && /* @__PURE__ */ import_react9.default.createElement("div", { className: "scp-muted" }, t("list.loading")), data?.items.map((row) => /* @__PURE__ */ import_react9.default.createElement("div", { key: row.id, className: "scp-row" }, /* @__PURE__ */ import_react9.default.createElement("span", { className: "scp-pill scp-" + row.relation }, relation[row.relation]), /* @__PURE__ */ import_react9.default.createElement(
    "button",
    {
      onClick: () => choose ? choose(row) : open(row),
      className: "scp-item",
      title: row.title + " \xB7 " + row.id,
      disabled: row.archived && !choose
    },
    /* @__PURE__ */ import_react9.default.createElement("strong", null, caption(row, t)),
    /* @__PURE__ */ import_react9.default.createElement("small", null, describeStatus(statuses.get(row.id), row, t) && /* @__PURE__ */ import_react9.default.createElement("b", { className: "scp-status" }, describeStatus(statuses.get(row.id), row, t), " \xB7 "), row.kind === "side" && row.relation !== "side" ? t("relation.side") + " \xB7 " : "", row.sideIndex ? t("list.index", { number: row.sideIndex }) + " \xB7 " : "", shortId(row.id), row.host ? " \xB7 " + row.host : "", row.otherFolder ? " \xB7 " + row.cwd : "")
  ), choose && /* @__PURE__ */ import_react9.default.createElement("button", { onClick: () => choose(row) }, row.archived ? t("list.view") : t("list.handoff")), !row.archived && /* @__PURE__ */ import_react9.default.createElement("button", { onClick: () => open(row) }, t("common.open")), row.archived && row.kind === "side" && /* @__PURE__ */ import_react9.default.createElement("button", { onClick: () => restore(row) }, t("list.restore")))), data && !data.total && /* @__PURE__ */ import_react9.default.createElement("p", { className: "scp-muted" }, t("list.empty"))), data && /* @__PURE__ */ import_react9.default.createElement("div", { className: "scp-foot" }, /* @__PURE__ */ import_react9.default.createElement("span", { className: "scp-muted" }, data.total > 0 ? data.start + 1 + "\u2013" + (data.start + data.items.length) + " / " + data.total : t("list.zero")), /* @__PURE__ */ import_react9.default.createElement("button", { onClick: reset }, t("common.refresh")), /* @__PURE__ */ import_react9.default.createElement("button", { disabled: data.previousCursor == null, onClick: () => setCursor(data.previousCursor) }, t("common.previous")), /* @__PURE__ */ import_react9.default.createElement("button", { disabled: data.nextCursor == null, onClick: () => setCursor(data.nextCursor) }, t("common.next"))));
}

// client/mail.jsx
var waiting = /* @__PURE__ */ new Set(["queued", "delivered", "processing", "attention"]);
function Mail({ sessionId, ctx, close, reply, quote, back, focusId, draftPending }) {
  const t = useText(ctx);
  const labels = {
    queued: t("mail.queued"),
    delivered: t("mail.delivered"),
    processing: t("mail.processing"),
    attention: t("mail.attention"),
    completed: t("mail.completed"),
    aborted: t("mail.stopped"),
    blocked: t("mail.blocked"),
    interrupted: t("history.interrupted"),
    error: t("status.error"),
    archived: t("list.archived"),
    unavailable: t("mail.unavailable"),
    "not-pending": t("mail.removed"),
    "max-tokens": t("mail.limit")
  };
  const prompts = { approval: t("status.approval"), question: t("mail.answer"), other: t("mail.action") };
  const [cursor, setCursor] = (0, import_react10.useState)(0);
  const [revision, update] = (0, import_react10.useState)(0);
  const [data, setData] = (0, import_react10.useState)();
  const [error, setError] = useFeedback();
  (0, import_react10.useEffect)(() => {
    const ctrl = new AbortController();
    let timer;
    async function load() {
      if (ctrl.signal.aborted) return;
      try {
        const result = await api(ctx, "receipts", { sessionId, cursor, limit: 8 }, ctrl.signal);
        if (ctrl.signal.aborted) return;
        setError("");
        setData(result);
        if (result.items.some((i) => waiting.has(i.phase))) timer = setTimeout(load, 1800);
      } catch (e) {
        if (!ctrl.signal.aborted) setError(e);
      }
    }
    load();
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [cursor, revision, sessionId]);
  const open = async (peer) => {
    try {
      await openConversation(ctx, peer);
      close();
    } catch (e) {
      setError(e);
    }
  };
  return /* @__PURE__ */ import_react10.default.createElement("section", null, /* @__PURE__ */ import_react10.default.createElement("div", { className: "scp-foot" }, /* @__PURE__ */ import_react10.default.createElement("button", { onClick: back }, draftPending ? t("mail.back") : t("mail.list")), /* @__PURE__ */ import_react10.default.createElement("span", { style: { flex: 1 } }), /* @__PURE__ */ import_react10.default.createElement("button", { onClick: () => update(revision + 1) }, t("common.refresh")), /* @__PURE__ */ import_react10.default.createElement("button", { disabled: !cursor, onClick: () => setCursor(cursor - 8) }, t("common.previous")), /* @__PURE__ */ import_react10.default.createElement("button", { disabled: data?.nextCursor == null, onClick: () => setCursor(data.nextCursor) }, t("common.next"))), /* @__PURE__ */ import_react10.default.createElement("p", { className: "scp-muted" }, t("mail.help")), error && /* @__PURE__ */ import_react10.default.createElement("p", { className: "scp-error", role: "alert" }, error), !data && !error && /* @__PURE__ */ import_react10.default.createElement("p", null, t("mail.check")), data && !data.items.length && /* @__PURE__ */ import_react10.default.createElement("p", null, t("mail.empty")), /* @__PURE__ */ import_react10.default.createElement("div", { className: "scp-mail" }, data?.items.map((item) => /* @__PURE__ */ import_react10.default.createElement("article", { key: item.id, className: item.id === focusId ? "scp-selected" : "" }, /* @__PURE__ */ import_react10.default.createElement("div", { className: "scp-current" }, /* @__PURE__ */ import_react10.default.createElement("span", null, item.incoming ? t("mail.from") : t("mail.to")), /* @__PURE__ */ import_react10.default.createElement("strong", null, item.peer ? caption(item.peer, t) : t("mail.missing")), /* @__PURE__ */ import_react10.default.createElement("span", { title: item.id }, "#", shortId(item.id)), /* @__PURE__ */ import_react10.default.createElement("span", { style: { marginLeft: "auto" } }, item.pending?.map((k) => prompts[k]).join(" \xB7 ") || labels[item.phase] || item.phase)), item.message && /* @__PURE__ */ import_react10.default.createElement("div", { className: "scp-text" }, item.message, item.messageClipped ? "\u2026" : ""), item.answer && /* @__PURE__ */ import_react10.default.createElement("details", { open: item.id === focusId }, /* @__PURE__ */ import_react10.default.createElement("summary", null, t(item.shared ? "mail.shared" : "mail.view")), /* @__PURE__ */ import_react10.default.createElement("div", { className: "scp-text" }, item.answer, item.truncated ? "\u2026" : ""), item.truncated ? /* @__PURE__ */ import_react10.default.createElement("small", null, t("mail.full")) : !draftPending && /* @__PURE__ */ import_react10.default.createElement("button", { onClick: () => quote(item.answer) }, t("common.quote"))), /* @__PURE__ */ import_react10.default.createElement("div", { className: "scp-foot" }, /* @__PURE__ */ import_react10.default.createElement("span", { className: "scp-muted" }, new Date(item.time).toLocaleString(localeOf(ctx) === "zh" ? "zh-CN" : "en"), item.replyId ? " \xB7 " + t(item.incoming ? "mail.sentReply" : "mail.receivedReply", { id: shortId(item.replyId) }) : "", item.replyTo ? " \xB7 " + t("mail.inReply", { id: shortId(item.replyTo) }) : ""), !draftPending && item.peer && !item.peer.archived && /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement("button", { onClick: () => open(item.peer) }, t("common.open")), item.incoming && /* @__PURE__ */ import_react10.default.createElement("button", { onClick: () => reply(item) }, t("mail.reply"))))))));
}

// client/handoff.jsx
function installForwarding(ctx, show) {
  function Forward({ sessionId, messageId, useChat, useSessions }) {
    const t = useText(ctx);
    const allowed = useSessions((list) => list.byId[sessionId]?.origin !== "subagent");
    const text = useChat((snapshot) => {
      for (const node of snapshot.nodes.values()) {
        const close = node.kind === "turn-tail" && node.data.closing;
        if (close?.finalNode?.messageId === messageId)
          return close.blocks.filter((block) => block.kind === "text").map((block) => block.text).join("");
      }
      return "";
    });
    if (!allowed || !text) return null;
    return /* @__PURE__ */ import_react11.default.createElement(
      "button",
      {
        type: "button",
        className: "scp-link scp-forward",
        "aria-label": t("handoff.forwardTo"),
        title: t("handoff.forwardTo"),
        onClick: () => show({ sessionId, text })
      },
      /* @__PURE__ */ import_react11.default.createElement(
        "svg",
        {
          width: "16",
          height: "16",
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: "1.7",
          strokeLinecap: "round",
          strokeLinejoin: "round"
        },
        /* @__PURE__ */ import_react11.default.createElement("path", { d: "M20 12 12 5v4C5 9 3 14 3 20c2-4 5-5 9-5v4Z" })
      )
    );
  }
  function Selection({ sessionId, readText, clearSelection, dismiss, useSessions }) {
    const t = useText(ctx);
    if (useSessions((list) => list.byId[sessionId]?.origin === "subagent")) return null;
    return /* @__PURE__ */ import_react11.default.createElement(
      "button",
      {
        type: "button",
        className: "scp-select",
        onPointerDown: (e) => e.preventDefault(),
        onClick: () => {
          const text = readText();
          if (text?.trim()) {
            show({ sessionId, text });
            clearSelection();
          }
          dismiss();
        }
      },
      t("handoff.forward")
    );
  }
  for (const [name, id, component] of [
    ["conversation.chat.assistant-actions", "reply", Forward],
    ["conversation.chat.selection-actions", "text", Selection]
  ]) {
    ctx.effect(
      () => ctx.slots.inject(
        name,
        () => ctx.slots.register({ name, id: "sidechat-plus." + id, order: 130 }, component)
      ),
      "sidechat-plus: " + id
    );
  }
}
function History({ ctx, sessionId, row, quote, forward }) {
  const t = useText(ctx);
  const labels = {
    user: t("role.user"),
    assistant: t("role.assistant"),
    relay: t("role.relay"),
    tool: t("role.tool")
  };
  const [page, setPage] = (0, import_react11.useState)({});
  const [data, setData] = (0, import_react11.useState)();
  const [error, setError] = useFeedback();
  const [tools, setTools] = (0, import_react11.useState)(false);
  const [busy, setBusy] = (0, import_react11.useState)(false);
  const [selected, update] = (0, import_react11.useState)(/* @__PURE__ */ new Map());
  const toggle = (item) => {
    const next = new Map(selected);
    if (next.has(item.seq)) next.delete(item.seq);
    else next.set(item.seq, item);
    update(next);
  };
  const block = () => selectedText(selected.values(), caption(row, t), labels, t);
  const ctrl = (0, import_react11.useRef)();
  (0, import_react11.useEffect)(() => {
    const c = ctrl.current = new AbortController();
    setError("");
    setData(null);
    api(ctx, "history", { sessionId, targetId: row.id, limit: 6, includeTools: tools, ...page }, c.signal).then((res) => {
      if (!c.signal.aborted) setData(res);
    }).catch((e) => {
      if (!c.signal.aborted) setError(e);
    });
    return () => c.abort();
  }, [page, tools, row, sessionId]);
  const expand = async (item) => {
    setBusy(true);
    try {
      const next = await api(
        ctx,
        "history",
        {
          sessionId,
          targetId: row.id,
          seq: item.seq,
          includeTools: tools,
          offset: item.nextOffset,
          maxChars: 32e3
        },
        ctrl.current.signal
      );
      const more = next.items[0];
      if (!more || more.id !== item.id) throw problem(t, "history.changed");
      setData({
        ...data,
        items: data.items.map(
          (x) => x === item ? { ...item, text: item.text + more.text, nextOffset: more.nextOffset } : x
        )
      });
    } catch (e) {
      if (e.name !== "AbortError") setError(e);
    } finally {
      setBusy(false);
    }
  };
  return /* @__PURE__ */ import_react11.default.createElement("section", null, /* @__PURE__ */ import_react11.default.createElement("div", { className: "scp-foot" }, /* @__PURE__ */ import_react11.default.createElement("span", null, t("history.title")), /* @__PURE__ */ import_react11.default.createElement("label", null, /* @__PURE__ */ import_react11.default.createElement(
    "input",
    {
      type: "checkbox",
      checked: tools,
      disabled: busy,
      onChange: (e) => {
        setTools(e.target.checked);
        update(/* @__PURE__ */ new Map());
        setPage({});
      }
    }
  ), " ", t("history.tools")), /* @__PURE__ */ import_react11.default.createElement("button", { disabled: busy || data?.before == null, onClick: () => setPage({ before: data.before }) }, t("history.older")), /* @__PURE__ */ import_react11.default.createElement("button", { disabled: busy || data?.after == null, onClick: () => setPage({ after: data.after }) }, t("history.newer")), /* @__PURE__ */ import_react11.default.createElement("button", { disabled: busy, onClick: () => setPage({}) }, t("common.refresh"))), error && /* @__PURE__ */ import_react11.default.createElement("p", { role: "alert", className: "scp-error" }, error), selected.size > 0 && /* @__PURE__ */ import_react11.default.createElement("div", { className: "scp-foot scp-picked" }, /* @__PURE__ */ import_react11.default.createElement("span", null, t("history.selected", { count: selected.size })), /* @__PURE__ */ import_react11.default.createElement("button", { onClick: () => update(/* @__PURE__ */ new Map()) }, t("history.clear")), /* @__PURE__ */ import_react11.default.createElement("button", { onClick: () => quote(block()) }, t("history.quote")), /* @__PURE__ */ import_react11.default.createElement("button", { onClick: () => forward(block()) }, t("history.forward"))), /* @__PURE__ */ import_react11.default.createElement("div", { className: "scp-history" }, !data && !error && /* @__PURE__ */ import_react11.default.createElement("p", { className: "scp-muted" }, t("common.reading")), data && !data.items.length && /* @__PURE__ */ import_react11.default.createElement("p", { className: "scp-muted" }, t("history.empty")), data?.items.slice().reverse().map((item) => /* @__PURE__ */ import_react11.default.createElement("article", { key: item.seq }, /* @__PURE__ */ import_react11.default.createElement("div", { className: "scp-foot" }, /* @__PURE__ */ import_react11.default.createElement("span", { className: "scp-muted" }, item.nextOffset == null && item.text && /* @__PURE__ */ import_react11.default.createElement(
    "input",
    {
      "aria-label": t("history.select", { number: item.seq }),
      type: "checkbox",
      checked: selected.has(item.seq),
      onChange: () => toggle(item)
    }
  ), " ", labels[item.role], " \xB7 #", item.seq, item.seq < data.inherited ? " \xB7 " + t("history.inherited") : "", item.interrupted ? " \xB7 " + t("history.interrupted") : ""), item.nextOffset != null ? /* @__PURE__ */ import_react11.default.createElement("button", { disabled: busy, onClick: () => expand(item) }, t("history.readMore")) : item.text && /* @__PURE__ */ import_react11.default.createElement(import_react11.default.Fragment, null, /* @__PURE__ */ import_react11.default.createElement("button", { onClick: () => quote(item.text) }, t("common.quote")), /* @__PURE__ */ import_react11.default.createElement("button", { onClick: () => forward(item.text) }, t("handoff.forward")))), /* @__PURE__ */ import_react11.default.createElement("div", { className: "scp-text" }, item.text, item.nextOffset != null && "\u2026"), !!item.attachments.length && /* @__PURE__ */ import_react11.default.createElement("small", { className: "scp-muted" }, t(
    item.attachments.length === 1 ? "history.attachments.one" : "history.attachments.other",
    { count: item.attachments.length }
  ))))));
}
function Handoff({ ctx, target, close, status, lock }) {
  const t = useText(ctx);
  const [mail, setMail] = (0, import_react11.useState)(false);
  const [selection, changeModel] = (0, import_react11.useState)();
  const [replyTo, setReplyTo] = (0, import_react11.useState)();
  const [row, choose] = (0, import_react11.useState)(null);
  const [text, setText] = (0, import_react11.useState)(target.text ?? "");
  const [confirmed, confirm] = (0, import_react11.useState)(false);
  const [receipt, setReceipt] = (0, import_react11.useState)();
  const [pending, setPending] = (0, import_react11.useState)(false);
  const [error, setError] = useFeedback();
  const request = (0, import_react11.useRef)(null);
  const upload = (0, import_react11.useRef)(null);
  const bytes = sizeOf(text);
  const [reading, setReading] = (0, import_react11.useState)(false);
  const addFiles = async (files) => {
    if (!files.length || lock.current) return;
    setError("");
    setReading(true);
    lock.current = true;
    try {
      setText(await appendFiles(text, files, t));
    } catch (e) {
      setError(e);
    } finally {
      setReading(false);
      lock.current = false;
    }
  };
  const sessionId = target.sessionId;
  const select = (value, ref) => {
    choose(value);
    changeModel(void 0);
    setReplyTo(ref);
    confirm(false);
    setError("");
    setReceipt(null);
  };
  const quote = (value) => {
    const binding = ctx.sessions.binding(sessionId);
    if (binding && ctx.conversation.input.for(binding.ctx).insertQuote(value)) close();
    else setError(problem(t, "handoff.unavailable"));
  };
  const send = async () => {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    setError("");
    const args = {
      sessionId,
      targetId: row.id,
      text,
      expected: { title: row.title, cwd: row.cwd, host: row.host, hostCwd: row.hostCwd },
      confirmFolder: confirmed,
      replyTo,
      selection
    };
    const previous = request.current;
    const draft = JSON.stringify(args);
    try {
      if (previous?.draft !== draft) request.current = { draft, requestId: crypto.randomUUID() };
      const result = await api(ctx, "send", { ...args, requestId: request.current.requestId });
      changeModel(void 0);
      setReceipt(result);
      request.current = null;
      setText("");
    } catch (e) {
      setError(e);
    } finally {
      setPending(false);
      lock.current = false;
    }
  };
  const blocked = pending || reading;
  if (mail)
    return /* @__PURE__ */ import_react11.default.createElement(import_react11.default.Fragment, null, error && /* @__PURE__ */ import_react11.default.createElement("p", { className: "scp-error", role: "alert" }, error), /* @__PURE__ */ import_react11.default.createElement(
      Mail,
      {
        ctx,
        sessionId,
        close,
        quote,
        focusId: receipt?.messageId,
        back: () => {
          setMail(false);
          if (!request.current) select(null);
        },
        draftPending: !!request.current && !!row,
        reply: (item) => {
          setMail(false);
          select(item.peer, item.id);
        }
      }
    ));
  if (!row)
    return /* @__PURE__ */ import_react11.default.createElement(import_react11.default.Fragment, null, text && /* @__PURE__ */ import_react11.default.createElement("div", { className: "scp-sample" }, t("handoff.choose"), /* @__PURE__ */ import_react11.default.createElement("div", { className: "scp-text" }, text)), /* @__PURE__ */ import_react11.default.createElement(Browser, { target, ctx, close, choose: select, mail: () => setMail(true) }));
  return /* @__PURE__ */ import_react11.default.createElement(import_react11.default.Fragment, null, /* @__PURE__ */ import_react11.default.createElement("div", { className: "scp-foot" }, /* @__PURE__ */ import_react11.default.createElement("button", { disabled: blocked, onClick: () => select(null) }, t("handoff.back")), /* @__PURE__ */ import_react11.default.createElement("span", { style: { flex: 1 } }), !row.archived && /* @__PURE__ */ import_react11.default.createElement(
    "button",
    {
      disabled: blocked,
      onClick: () => openConversation(ctx, row).then(close).catch((e) => setError(e))
    },
    t("handoff.open")
  )), /* @__PURE__ */ import_react11.default.createElement("h3", { className: "scp-title" }, caption(row, t)), /* @__PURE__ */ import_react11.default.createElement("div", { className: "scp-muted scp-dir", title: row.id }, row.host ? row.host + " \xB7 " + row.hostCwd : row.cwd || t("handoff.noFolder"), " \xB7 ", shortId(row.id), row.archived ? " \xB7 " + t("list.archived") : row.running ? " \xB7 " + t("status.running") : ""), error && /* @__PURE__ */ import_react11.default.createElement("p", { role: "alert", className: "scp-error" }, error, request.current && /* @__PURE__ */ import_react11.default.createElement("button", { type: "button", disabled: blocked, onClick: () => setMail(true) }, t("handoff.check"))), receipt ? /* @__PURE__ */ import_react11.default.createElement("div", { className: "scp-sample", role: "status" }, t("mail.delivered"), " \xB7 ", shortId(receipt.messageId), /* @__PURE__ */ import_react11.default.createElement("span", { className: "scp-muted" }, " ", t("handoff.progress")), /* @__PURE__ */ import_react11.default.createElement("button", { onClick: () => setMail(true) }, t("handoff.receipt")), /* @__PURE__ */ import_react11.default.createElement(
    "button",
    {
      onClick: () => {
        setReceipt(null);
        setReplyTo(void 0);
      }
    },
    t("handoff.another")
  )) : !row.archived && status.send && /* @__PURE__ */ import_react11.default.createElement(import_react11.default.Fragment, null, replyTo && /* @__PURE__ */ import_react11.default.createElement("p", { className: "scp-muted" }, t("handoff.reply", { id: shortId(replyTo) })), /* @__PURE__ */ import_react11.default.createElement(
    "textarea",
    {
      className: "scp-input scp-write",
      "aria-label": t("handoff.message"),
      placeholder: t("handoff.placeholder"),
      value: text,
      onChange: (e) => setText(e.target.value),
      disabled: blocked,
      rows: 4,
      onPaste: (e) => {
        if (e.clipboardData.files.length) {
          e.preventDefault();
          addFiles([...e.clipboardData.files]);
        }
      },
      onDrop: (e) => {
        if (e.dataTransfer.files.length) {
          e.preventDefault();
          addFiles([...e.dataTransfer.files]);
        }
      }
    }
  ), /* @__PURE__ */ import_react11.default.createElement(
    "input",
    {
      hidden: true,
      type: "file",
      multiple: true,
      ref: upload,
      onChange: (e) => {
        addFiles([...e.target.files]);
        e.target.value = "";
      }
    }
  ), /* @__PURE__ */ import_react11.default.createElement("div", { className: "scp-foot scp-files" }, /* @__PURE__ */ import_react11.default.createElement("button", { type: "button", disabled: blocked, onClick: () => upload.current.click() }, reading ? t("common.reading") : t("handoff.add")), /* @__PURE__ */ import_react11.default.createElement("span", { className: bytes > MAX_BYTES ? "scp-error" : "scp-muted" }, bytes > MAX_BYTES ? t("handoff.long") + " \xB7 " : "", (bytes / 1024).toFixed(1), " / 256 KiB")), /* @__PURE__ */ import_react11.default.createElement(ModelChoice, { ctx, row, disabled: blocked, value: selection, change: changeModel }), row.otherFolder && /* @__PURE__ */ import_react11.default.createElement("label", { className: "scp-confirm" }, /* @__PURE__ */ import_react11.default.createElement(
    "input",
    {
      type: "checkbox",
      disabled: blocked,
      checked: confirmed,
      onChange: (e) => confirm(e.target.checked)
    }
  ), " ", t("handoff.confirmFolder")), /* @__PURE__ */ import_react11.default.createElement("div", { className: "scp-foot" }, /* @__PURE__ */ import_react11.default.createElement("span", { className: "scp-muted" }, t("handoff.wake")), /* @__PURE__ */ import_react11.default.createElement(
    "button",
    {
      className: "scp-primary",
      onClick: send,
      disabled: blocked || bytes > MAX_BYTES || !text.trim() || row.otherFolder && !confirmed
    },
    pending ? t("handoff.sending") : t("handoff.send")
  ))), !status.send && /* @__PURE__ */ import_react11.default.createElement("p", { className: "scp-muted" }, t("handoff.disabled")), !row.otherFolder && status.query && /* @__PURE__ */ import_react11.default.createElement("fieldset", { className: "scp-read", disabled: blocked }, /* @__PURE__ */ import_react11.default.createElement(
    History,
    {
      ctx,
      sessionId,
      row,
      quote,
      forward: (value) => {
        setText(combine(text, value));
        select(null);
      }
    }
  )), row.otherFolder && /* @__PURE__ */ import_react11.default.createElement("p", { className: "scp-muted" }, t("handoff.scope")));
}

// client/styles.css
var styles_default = ".scp-modal {\n  width: min(640px, calc(100vw - 40px));\n  max-height: min(80vh, 760px);\n  margin: auto;\n  padding: 0;\n  background: var(--dsr-bg-base, Canvas);\n  color: var(--dsr-text-primary, CanvasText);\n  border: 1px solid color-mix(in srgb, currentColor 12%, transparent);\n  border-radius: 18px;\n  box-shadow: 0 14px 72px #0a193433;\n  font: inherit;\n  font-size: 14px;\n  overflow: auto;\n}\n.scp-modal::backdrop {\n  background: #10182845;\n}\n.scp-modal header {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  padding: 18px 22px 12px;\n  font-size: 16px;\n}\n.scp-modal button {\n  font: inherit;\n  border: 0;\n  background: none;\n  cursor: pointer;\n  border-radius: 8px;\n  padding: 6px 10px;\n  color: inherit;\n}\n.scp-modal button:hover {\n  background: color-mix(in srgb, currentColor 7%, transparent);\n}\n.scp-body {\n  padding: 6px 22px 24px;\n}\n.scp-deps {\n  padding: 0;\n  list-style: none;\n  display: grid;\n  gap: 10px;\n}\n.scp-deps li {\n  display: flex;\n  gap: 12px;\n  justify-content: space-between;\n  align-items: center;\n}\n.scp-deps span {\n  color: var(--dsw-alias-label-positive, light-dark(#127651, #53c99c));\n}\n.scp-deps em,\n.scp-error {\n  color: #c76815;\n  font-style: normal;\n}\n.scp-muted {\n  opacity: 0.72;\n  line-height: 1.65;\n  font-size: 13px;\n}\n.scp-link {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex: none;\n  box-sizing: border-box;\n  width: 30px;\n  height: 30px;\n  cursor: pointer;\n  border: none;\n  border-radius: var(--dsw-radius-md, 9px);\n  color: var(--dsw-alias-label-secondary);\n  background: transparent;\n}\n.scp-link:hover {\n  background: var(--dsw-alias-interactive-bg-hover);\n  color: var(--dsw-alias-label-primary);\n}\n.scp-modal {\n  background: var(--dsw-alias-bg-base, Canvas);\n  color: var(--dsw-alias-label-primary, CanvasText);\n  border-color: var(--dsw-alias-border-l3);\n  width: min(640px, calc(100vw - 40px));\n  line-height: 1.5;\n  user-select: text;\n}\n.scp-modal * {\n  box-sizing: border-box;\n}\n.scp-modal button:disabled {\n  opacity: 0.42;\n  cursor: default;\n}\n.scp-modal button:disabled:hover {\n  background: transparent;\n}\n.scp-modal button:focus-visible,\n.scp-link:focus-visible {\n  outline: 2px solid #4b76ed;\n  outline-offset: 1px;\n}\n.scp-modal .scp-tabs,\n.scp-current,\n.scp-row,\n.scp-foot,\n.scp-modal .scp-controls {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n}\n.scp-modal .scp-tabs {\n  flex-wrap: wrap;\n  gap: 3px;\n  margin: 13px 0;\n}\n.scp-tabs button[aria-pressed='true'] {\n  color: var(--dsw-alias-label-primary);\n  font-weight: 550;\n  background: var(--dsw-alias-interactive-bg-hover, #6d84b819);\n}\n.scp-current {\n  font-size: 13px;\n  gap: 10px;\n  min-height: 25px;\n}\n.scp-current span,\n.scp-item small,\n.scp-muted {\n  color: var(--dsw-alias-label-tertiary, GrayText);\n  opacity: 1;\n}\n.scp-current strong,\n.scp-item strong,\n.scp-item small {\n  min-width: 0;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  overflow: hidden;\n}\n.scp-current span {\n  flex: none;\n}\n.scp-modal .scp-input {\n  background: var(--dsw-alias-bg-layer-1, transparent);\n  font: inherit;\n  font-size: 14px;\n  width: 100%;\n  border: 1px solid var(--dsw-alias-border-l3, #8884);\n  border-radius: var(--dsw-radius-lg, 12px);\n  padding: 9px 12px;\n  color: inherit;\n}\n.scp-modal .scp-input:focus {\n  outline: 0;\n  border-color: #6598f5;\n}\n.scp-row {\n  padding: 4px 0;\n  gap: 8px;\n  border-bottom: 0.5px solid var(--dsw-alias-border-l3, #8883);\n}\n.scp-rows {\n  margin-top: 10px;\n  max-height: min(40vh, 395px);\n  overflow-y: auto;\n  overscroll-behavior: contain;\n}\n.scp-modal .scp-item {\n  flex: 1;\n  min-width: 0;\n  display: grid;\n  text-align: start;\n  gap: 3px;\n  padding: 7px 9px;\n}\n.scp-item strong {\n  font-weight: 500;\n}\n.scp-item small {\n  font-size: 12px;\n}\n.scp-pill {\n  font-size: 12px;\n  min-width: 62px;\n  border-radius: 8px;\n  background: var(--dsw-alias-interactive-bg-hover, #8881);\n  color: var(--dsw-alias-label-secondary, GrayText);\n  text-align: center;\n  padding: 4px 7px;\n}\n.scp-parent,\n.scp-side,\n.scp-branch {\n  background: #4b80f31c;\n  color: light-dark(#335fbd, #97baff);\n}\n.scp-foot {\n  margin: 12px 0 0;\n  justify-content: flex-end;\n  font-size: 13px;\n}\n.scp-foot > span:first-child {\n  margin-right: auto;\n}\n.scp-modal details {\n  margin-top: 16px;\n  font-size: 13px;\n  color: var(--dsw-alias-label-secondary, GrayText);\n}\n.scp-modal summary {\n  cursor: pointer;\n}\n.scp-controls {\n  margin-left: auto;\n}\n@media (max-width: 500px) {\n  .scp-modal header,\n  .scp-body {\n    padding-inline: 14px;\n  }\n  .scp-modal .scp-tabs button {\n    padding: 6px;\n    font-size: 13px;\n  }\n  .scp-row {\n    gap: 3px;\n  }\n  .scp-pill {\n    min-width: 0;\n  }\n  .scp-foot {\n    gap: 0;\n  }\n}\n.scp-forward {\n  width: 26px;\n  height: 26px;\n}\n.scp-select {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  border: 0;\n  border-radius: 6px;\n  padding: 4px 7px;\n  color: inherit;\n  background: transparent;\n  font: inherit;\n  cursor: pointer;\n}\n.scp-select:hover {\n  background: var(--dsw-alias-interactive-bg-hover, #8882);\n}\n.scp-modal .scp-title {\n  font-size: 16px;\n  margin: 10px 0 2px;\n  font-weight: 550;\n  overflow-wrap: anywhere;\n}\n.scp-dir {\n  overflow-wrap: anywhere;\n}\n.scp-write {\n  margin-top: 12px;\n  display: block;\n  min-height: 75px;\n  max-height: 36vh;\n  resize: vertical;\n  user-select: text;\n}\n.scp-modal label {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  cursor: pointer;\n}\n.scp-modal input[type='checkbox'] {\n  accent-color: var(--dsw-alias-brand-primary, #4b77e7);\n}\n.scp-confirm {\n  margin-top: 8px;\n  color: #b37223;\n  font-size: 13px;\n}\n.scp-modal .scp-primary {\n  border-radius: 16px;\n  padding: 6px 15px;\n  background: var(--dsw-alias-brand-primary, #416fec);\n  color: #fff;\n}\n.scp-modal .scp-primary:hover {\n  background: #355bd1;\n}\n.scp-modal .scp-primary:disabled {\n  background: var(--dsw-alias-brand-primary, #416fec);\n}\n.scp-sample {\n  margin: 10px 0 16px;\n  background: var(--dsw-alias-interactive-bg-hover, #8881);\n  border-radius: 12px;\n  padding: 11px 14px;\n  font-size: 13px;\n}\n.scp-sample .scp-text {\n  max-height: 72px;\n  margin-top: 5px;\n}\n.scp-history {\n  max-height: 32vh;\n  overflow-y: auto;\n  overscroll-behavior: contain;\n}\n.scp-history article {\n  padding-bottom: 12px;\n  border-bottom: 1px solid var(--dsw-alias-border-l3, #8883);\n}\n.scp-history article .scp-foot {\n  margin: 4px 0;\n}\n.scp-text {\n  overflow: auto;\n  max-height: 155px;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n  user-select: text;\n  font-size: 13px;\n  line-height: 1.65;\n}\n.scp-mail {\n  max-height: 52vh;\n  overflow-y: auto;\n  overscroll-behavior: contain;\n}\n.scp-mail article {\n  padding: 12px;\n  border: 1px solid var(--dsw-alias-border-l3, #8883);\n  border-radius: 13px;\n  margin-bottom: 10px;\n}\n.scp-mail article.scp-selected {\n  border-color: var(--dsw-alias-brand-primary, #416fec);\n}\n.scp-mail .scp-foot,\n.scp-mail article details,\n.scp-mail .scp-text {\n  margin-top: 8px;\n}\n.scp-mail .scp-foot span {\n  font-size: 12px;\n}\n.scp-mail .scp-text {\n  max-height: 98px;\n}\n.scp-move {\n  padding: 5px 12px;\n  color: var(--dsw-alias-label-secondary);\n  font-size: 13px;\n}\n.scp-move summary {\n  cursor: pointer;\n}\n.scp-move > div {\n  margin-top: 6px;\n}\n.scp-move strong {\n  font-weight: 400;\n}\n.scp-move button {\n  margin-left: auto;\n  cursor: pointer;\n  border: none;\n  background: var(--dsw-alias-interactive-bg-hover, #8881);\n  border-radius: 8px;\n  color: inherit;\n  padding: 5px 9px;\n  flex: none;\n}\n.scp-open {\n  position: relative;\n}\n.scp-open i {\n  position: absolute;\n  right: -4px;\n  top: -4px;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  padding-inline: 3px;\n  min-width: 15px;\n  height: 15px;\n  border-radius: 9px;\n  background: #416fec;\n  color: #fff;\n  font-size: 10px;\n  font-style: normal;\n}\n.scp-status {\n  color: light-dark(#335fbd, #97baff);\n  font-weight: 550;\n}\n.scp-modal.scp-small {\n  max-width: 420px;\n}\n.scp-small header {\n  overflow-wrap: anywhere;\n}\n.scp-small p {\n  margin: 4px 0 15px;\n}\n.scp-small label {\n  font-size: 13px;\n  color: var(--dsw-alias-label-secondary);\n}\n.scp-modal .scp-custom,\n.scp-model {\n  font-size: 13px;\n  color: var(--dsw-alias-label-secondary);\n  margin: 6px 0;\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  flex-wrap: wrap;\n}\n.scp-model select {\n  font: inherit;\n  max-width: 230px;\n  min-width: 0;\n  border-radius: 9px;\n  border: 1px solid var(--dsw-alias-border-l3, #8883);\n  background: var(--dsw-alias-bg-layer-1, Canvas);\n  color: inherit;\n  padding: 6px 9px;\n}\n.scp-model label {\n  max-width: 100%;\n}\n.scp-origin {\n  display: inline-flex;\n  gap: 5px;\n  align-items: center;\n  background: none;\n  white-space: nowrap;\n  border: 0;\n  border-radius: 8px;\n  padding: 5px 8px;\n  font: inherit;\n  font-size: 13px;\n  color: var(--dsw-alias-label-secondary);\n  cursor: pointer;\n}\n.scp-origin:hover {\n  background: var(--dsw-alias-interactive-bg-hover, #8882);\n}\n.scp-project {\n  display: grid;\n  gap: 5px;\n  padding: 12px 15px;\n  border: 1px solid var(--dsw-alias-border-l3, #8883);\n  border-radius: 14px;\n  margin: 10px 0;\n  font-size: 13px;\n  overflow-wrap: anywhere;\n}\n.scp-project span,\n.scp-project small {\n  color: var(--dsw-alias-label-secondary);\n  font-size: 13px;\n}\n.scp-project strong {\n  font-size: 14px;\n  font-weight: 550;\n}\n.scp-fork .scp-foot {\n  margin-top: 18px;\n  flex-wrap: wrap;\n}\n.scp-modal button.scp-isolate {\n  border: 1px solid var(--dsw-alias-border-l3, #8883);\n}\n.scp-fork .scp-error {\n  overflow-wrap: anywhere;\n}\n.scp-files {\n  margin-top: 2px;\n  justify-content: space-between;\n}\n.scp-picked {\n  margin: 6px 0;\n  padding: 3px 8px;\n  border-radius: 10px;\n  background: var(--dsw-alias-interactive-bg-hover, #8882);\n}\n.scp-history input[type='checkbox'] {\n  vertical-align: middle;\n  cursor: pointer;\n}\n.scp-foot {\n  flex-wrap: wrap;\n}\n.scp-read {\n  min-width: 0;\n  border: none;\n  padding: 0;\n  margin: 0;\n}\n";

// client/index.jsx
var inject = [
  "slots",
  "locale",
  "commandUi",
  "uiWorkspace",
  "sidebarRight",
  "sessions",
  "workspaces",
  "conversation",
  "shortcuts",
  "inputTriggers",
  "remote.session"
];
function Dependencies({ status, ctx }) {
  const t = useText(ctx);
  const rows = [
    ["side", t("deps.side")],
    ["query", t("deps.query")],
    ["send", t("deps.send")],
    ["fork", t("deps.fork")]
  ];
  return /* @__PURE__ */ import_react12.default.createElement(import_react12.default.Fragment, null, /* @__PURE__ */ import_react12.default.createElement("ul", { className: "scp-deps" }, rows.map(([id, name]) => /* @__PURE__ */ import_react12.default.createElement("li", { key: id }, name, status[id] ? /* @__PURE__ */ import_react12.default.createElement("span", null, t("deps.enabled")) : /* @__PURE__ */ import_react12.default.createElement("em", null, t("deps.disabled"))))), /* @__PURE__ */ import_react12.default.createElement(ClosePreference, { ctx }), !status.side && /* @__PURE__ */ import_react12.default.createElement("p", { className: "scp-muted" }, t("deps.enableSide")), !status.query && /* @__PURE__ */ import_react12.default.createElement("p", { className: "scp-muted" }, t("deps.enableQuery")), !status.send && /* @__PURE__ */ import_react12.default.createElement("p", { className: "scp-muted" }, t("deps.enableSend")));
}
function Panel({ ctx, target, close }) {
  const t = useText(ctx);
  const ref = (0, import_react12.useRef)(null);
  const lock = (0, import_react12.useRef)(false);
  const exit = () => {
    if (!lock.current) close();
  };
  const [status, setStatus] = (0, import_react12.useState)(null);
  const [error, setError] = useFeedback();
  const [attempt, retry] = (0, import_react12.useState)(0);
  (0, import_react12.useEffect)(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, [target]);
  (0, import_react12.useEffect)(() => {
    const abort = new AbortController();
    setError("");
    api(ctx, "status", { sessionId: target.sessionId }, abort.signal).then(setStatus).catch((e) => {
      if (!abort.signal.aborted) setError(e);
    });
    return () => abort.abort();
  }, [target, attempt]);
  return /* @__PURE__ */ import_react12.default.createElement(
    "dialog",
    {
      className: "scp-modal",
      ref,
      "aria-label": t("panel.title"),
      onCancel: (e) => {
        e.preventDefault();
        exit();
      }
    },
    /* @__PURE__ */ import_react12.default.createElement("header", null, /* @__PURE__ */ import_react12.default.createElement("strong", null, t("panel.title")), /* @__PURE__ */ import_react12.default.createElement("button", { type: "button", "aria-label": t("common.close"), onClick: exit }, "\u2715")),
    /* @__PURE__ */ import_react12.default.createElement("div", { className: "scp-body" }, error ? /* @__PURE__ */ import_react12.default.createElement("p", { role: "alert", className: "scp-error" }, error, /* @__PURE__ */ import_react12.default.createElement("button", { type: "button", onClick: () => retry((i) => i + 1) }, t("common.reconnect"))) : target.mode === "fork" ? /* @__PURE__ */ import_react12.default.createElement(Fork, { target, ctx, lock, close: exit }) : status ? /* @__PURE__ */ import_react12.default.createElement(import_react12.default.Fragment, null, /* @__PURE__ */ import_react12.default.createElement(Handoff, { target, ctx, close: exit, status, lock }), /* @__PURE__ */ import_react12.default.createElement("details", { open: !status.query || !status.side || !status.send }, /* @__PURE__ */ import_react12.default.createElement("summary", null, t("deps.status")), /* @__PURE__ */ import_react12.default.createElement(Dependencies, { status, ctx }))) : t("deps.checking"))
  );
}
function apply(ctx) {
  ctx.effect(() => ctx.locale.register(namespace, dictionaries), "sidechat-plus: dictionaries");
  const translate = translator(ctx);
  const style = document.createElement("style");
  style.textContent = styles_default;
  ctx.effect(() => {
    document.head.append(style);
    return () => style.remove();
  }, "sidechat-plus: styles");
  const listeners = /* @__PURE__ */ new Set();
  let current = null;
  const show = (value) => {
    current = value;
    for (const cb of listeners) cb();
  };
  const requests = [];
  function promptClose(value) {
    if (current || requests.length) {
      if (current?.tabId !== value.tabId && !requests.some((item) => item.tabId === value.tabId))
        requests.push(value);
    } else show({ ...value, mode: "close" });
  }
  function dismiss() {
    const next = requests.shift();
    show(next ? { ...next, mode: "close" } : null);
  }
  ctx.effect(
    () => protectTabs(ctx, promptClose),
    "sidechat-plus: confirm closing a temporary side conversation"
  );
  const subscribe = (cb) => {
    listeners.add(cb);
    return () => listeners.delete(cb);
  };
  installForwarding(ctx, show);
  installCommands(ctx, show);
  installQueueDock(ctx);
  installSource(ctx, show);
  installForkAction(ctx, show);
  function OpenButton({ sessionId, useSessions, useWorkspaces }) {
    const ref = (0, import_react12.useRef)(null);
    const t = useText(ctx);
    const status = useStatuses(ctx);
    const origin = useSessions((s) => s.byId[sessionId]?.origin);
    const archived = useWorkspaces((s) => s.archivedSessionIds);
    const unread = useSessions(
      (s) => Object.values(s.byId).filter(
        (row) => row.parentId === sessionId && row.origin === "side" && status.get(row.id)?.completionUnread && !archived.includes(row.id)
      ).length
    );
    useReadVisible(ctx, ref, sessionId, origin === "side" && status.get(sessionId)?.completionUnread);
    const label = unread ? t(unread === 1 ? "panel.unread.one" : "panel.unread.other", { count: unread }) : t("panel.open");
    return origin === "subagent" || !sessionId ? null : /* @__PURE__ */ import_react12.default.createElement(
      "button",
      {
        ref,
        type: "button",
        className: "scp-link scp-open",
        title: label,
        "aria-label": label,
        onClick: () => show({ sessionId })
      },
      /* @__PURE__ */ import_react12.default.createElement(LinkIcon, null),
      unread > 0 && /* @__PURE__ */ import_react12.default.createElement("i", null, unread)
    );
  }
  ctx.effect(
    () => ctx.slots.inject(
      "conversation.input.right",
      () => ctx.slots.register(
        {
          name: "conversation.input.right",
          id: "sidechat-plus.open",
          order: 20
        },
        OpenButton
      )
    ),
    "sidechat-plus: conversation button"
  );
  function Overlay() {
    const target = (0, import_react12.useSyncExternalStore)(subscribe, () => current);
    if (target?.mode === "close")
      return /* @__PURE__ */ import_react12.default.createElement(CloseDialog, { ctx, key: target.tabId, target, close: dismiss });
    return target ? /* @__PURE__ */ import_react12.default.createElement(Panel, { ctx, target, close: dismiss }) : null;
  }
  ctx.effect(
    () => ctx.slots.inject(
      "shell.overlay",
      () => ctx.slots.register(
        {
          name: "shell.overlay",
          id: "sidechat-plus.panel"
        },
        Overlay
      )
    ),
    "sidechat-plus: panel"
  );
  ctx.effect(
    () => ctx.commandUi.register({
      name: "sideplus",
      label: () => translate("panel.title"),
      description: () => translate("panel.description"),
      available: () => true,
      ui: { kind: "action", run: (session) => show({ sessionId: session.sessionId }) }
    }),
    "sidechat-plus: command"
  );
}
return module.exports;}});
