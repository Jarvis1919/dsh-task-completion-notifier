import test from 'node:test';
import assert from 'node:assert/strict';
import {
  collapseText,
  createSessionEventHandler,
  latestAssistantText,
  shouldNotify,
} from '../lib/notification.js';

const defaults = {
  includeSubagents: false,
  notifyOnIncomplete: false,
  silent: false,
  summaryLength: 160,
};

function makeSession(events = [], header = {}) {
  return {
    id: 'session-1',
    header: { cwd: 'D:\\AI', ...header },
    async ownEvents() {
      return events;
    },
  };
}

function turnEnd(turn = 7, kind = 'completed') {
  return { type: 'turn/end', data: { turn, reason: { kind } } };
}

function assistant(text, turn = 7) {
  return {
    type: 'assistant/message',
    data: { turn, message: { content: [{ type: 'text', text }] } },
  };
}

function makeHandler({ events, header, config, title = '插件开发' } = {}) {
  const notifications = [];
  const session = makeSession(events, header);
  const handler = createSessionEventHandler({
    config: { ...defaults, ...config },
    sessionTitle: { async get() { return title ? { title } : undefined; } },
    async notify(payload) { notifications.push(payload); },
    logger: {},
  });
  return { handler, session, notifications };
}

test('collapseText normalizes whitespace and caps Unicode characters', () => {
  assert.equal(collapseText('  第一行\n\n第二行  ', 20), '第一行 第二行');
  assert.equal(collapseText('一二三🙂四五', 5), '一二三🙂…');
});

test('latestAssistantText reads only the current turn', () => {
  const events = [
    assistant('上一轮', 6),
    turnEnd(6),
    assistant('第一条'),
    { type: 'tool/result', data: {} },
    assistant('最终 回复'),
    turnEnd(7),
  ];
  assert.equal(latestAssistantText(events, 7), '最终 回复');
  assert.equal(latestAssistantText(events.slice(0, 2), 7), '');
});

test('normal completion sends one notification with title and final summary', async () => {
  const { handler, session, notifications } = makeHandler({
    events: [assistant('已完成。\n请查看结果。'), turnEnd()],
  });
  await handler(session, turnEnd());
  assert.deepEqual(notifications, [{
    title: '任务完成 · 插件开发',
    message: '已完成。 请查看结果。',
    silent: false,
  }]);
});

test('duplicate committed events do not produce duplicate notifications', async () => {
  const { handler, session, notifications } = makeHandler({ events: [assistant('完成'), turnEnd()] });
  await handler(session, turnEnd());
  await handler(session, turnEnd());
  assert.equal(notifications.length, 1);
});

test('subagents are ignored by default but can be enabled', async () => {
  const header = { origin: 'subagent', parentSession: 'parent-1' };
  const first = makeHandler({ header, events: [assistant('子任务完成'), turnEnd()] });
  await first.handler(first.session, turnEnd());
  assert.equal(first.notifications.length, 0);

  const second = makeHandler({
    header,
    config: { includeSubagents: true },
    events: [assistant('子任务完成'), turnEnd()],
  });
  await second.handler(second.session, turnEnd());
  assert.equal(second.notifications.length, 1);
});

test('incomplete reasons are opt-in and forked turns stay silent', async () => {
  const first = makeHandler({ events: [turnEnd(7, 'error')] });
  await first.handler(first.session, turnEnd(7, 'error'));
  assert.equal(first.notifications.length, 0);

  const second = makeHandler({
    config: { notifyOnIncomplete: true },
    events: [turnEnd(7, 'error')],
    title: '',
  });
  await second.handler(second.session, turnEnd(7, 'error'));
  await second.handler(second.session, turnEnd(8, 'forked'));
  assert.deepEqual(second.notifications, [{
    title: '任务出错 · AI',
    message: '本轮任务因错误结束，请返回会话查看。',
    silent: false,
  }]);
});

test('missing title and summary still produce a useful notification', async () => {
  const { handler, session, notifications } = makeHandler({
    title: '',
    header: { cwd: 'D:\\work\\demo\\' },
    events: [assistant('上一轮', 6), turnEnd(6), turnEnd(7)],
  });
  await handler(session, turnEnd());
  assert.deepEqual(notifications[0], {
    title: '任务完成 · demo',
    message: '本轮任务已完成。',
    silent: false,
  });
});

test('silent mode and summary length are forwarded', async () => {
  const { handler, session, notifications } = makeHandler({
    config: { silent: true, summaryLength: 40 },
    events: [assistant('字'.repeat(50)), turnEnd()],
  });
  await handler(session, turnEnd());
  assert.equal(notifications[0].silent, true);
  assert.equal([...notifications[0].message].length, 40);
  assert.ok(notifications[0].message.endsWith('…'));
});

test('non-turn events and malformed turn endings are ignored', async () => {
  const { handler, session, notifications } = makeHandler();
  await handler(session, assistant('无关'));
  await handler(session, { type: 'turn/end', data: { reason: { kind: 'completed' } } });
  assert.equal(notifications.length, 0);
});

test('shouldNotify handles incomplete and subagent policy explicitly', () => {
  const main = makeSession();
  const child = makeSession([], { origin: 'subagent' });
  assert.equal(shouldNotify(main, 'completed', defaults), true);
  assert.equal(shouldNotify(child, 'completed', defaults), false);
  assert.equal(shouldNotify(child, 'completed', { ...defaults, includeSubagents: true }), true);
  assert.equal(shouldNotify(main, 'blocked', { ...defaults, notifyOnIncomplete: true }), true);
  assert.equal(shouldNotify(main, 'forked', { ...defaults, notifyOnIncomplete: true }), false);
});
