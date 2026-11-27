const INCOMPLETE_REASONS = new Set([
  'aborted',
  'blocked',
  'error',
  'interrupted',
  'max-tokens',
]);

const STATUS_TITLES = {
  completed: '任务完成',
  aborted: '任务已中止',
  blocked: '任务需要处理',
  error: '任务出错',
  interrupted: '任务已中断',
  'max-tokens': '任务已达输出上限',
};

const EMPTY_SUMMARIES = {
  completed: '本轮任务已完成。',
  aborted: '本轮任务已中止。',
  blocked: '本轮任务已暂停，需要你的处理。',
  error: '本轮任务因错误结束，请返回会话查看。',
  interrupted: '本轮任务已中断。',
  'max-tokens': '本轮任务已达到输出上限。',
};

export function collapseText(value, maxLength = 160) {
  if (typeof value !== 'string') return '';
  const normalized = value.replace(/\s+/g, ' ').trim();
  const characters = [...normalized];
  if (characters.length <= maxLength) return normalized;
  return `${characters.slice(0, Math.max(1, maxLength - 1)).join('').trimEnd()}…`;
}

function messageText(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .filter((block) => block?.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('\n');
}

export function latestAssistantText(events, turn) {
  if (!Array.isArray(events)) return '';
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const event = events[index];
    if (event?.type === 'turn/end' && event.data?.turn !== turn) break;
    if (event?.type !== 'assistant/message') continue;
    const text = messageText(event.data?.message?.content);
    if (text.trim()) return text;
  }
  return '';
}

export function shouldNotify(session, reasonKind, config) {
  if (!session) return false;
  if (session.header?.origin === 'subagent' && !config.includeSubagents) return false;
  return reasonKind === 'completed'
    || (config.notifyOnIncomplete && INCOMPLETE_REASONS.has(reasonKind));
}

export function fallbackSessionTitle(session) {
  const cwd = session.header?.cwd;
  if (typeof cwd !== 'string' || !cwd.trim()) return 'DeepSeek Harness';
  const segments = cwd.replace(/[\\/]+$/, '').split(/[\\/]/);
  return segments.at(-1) || 'DeepSeek Harness';
}

export function createSessionEventHandler({ config, sessionTitle, notify, logger }) {
  const resolvedConfig = {
    includeSubagents: config.includeSubagents ?? false,
    notifyOnIncomplete: config.notifyOnIncomplete ?? false,
    silent: config.silent ?? false,
    summaryLength: config.summaryLength ?? 160,
  };
  const notifiedTurns = new Set();

  function remember(key) {
    notifiedTurns.add(key);
    if (notifiedTurns.size <= 256) return;
    const oldest = notifiedTurns.values().next().value;
    notifiedTurns.delete(oldest);
  }

  return async function onSessionEvent(session, event) {
    if (event?.type !== 'turn/end') return;
    const reasonKind = event.data?.reason?.kind;
    const turn = event.data?.turn;
    if (!Number.isInteger(turn) || !shouldNotify(session, reasonKind, resolvedConfig)) return;

    const key = `${session.id}:${turn}:${reasonKind}`;
    if (notifiedTurns.has(key)) return;
    remember(key);

    let summary = '';
    try {
      const events = await session.ownEvents();
      summary = latestAssistantText(events, turn);
    } catch (error) {
      logger?.debug?.('Could not read the final assistant message.', error);
    }

    let conversationTitle = '';
    try {
      conversationTitle = (await sessionTitle.get(session))?.title ?? '';
    } catch (error) {
      logger?.debug?.('Could not read the session title.', error);
    }

    const status = STATUS_TITLES[reasonKind] ?? '任务已结束';
    const title = collapseText(
      `${status} · ${conversationTitle.trim() || fallbackSessionTitle(session)}`,
      100,
    );
    const message = collapseText(summary, resolvedConfig.summaryLength)
      || EMPTY_SUMMARIES[reasonKind]
      || '请返回 DeepSeek Harness 查看结果。';

    try {
      await notify({ title, message, silent: resolvedConfig.silent });
    } catch (error) {
      logger?.warn?.('Could not display the Windows notification.', error);
    }
  };
}
