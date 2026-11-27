import Schema from '@deepseek-ai/schemastery';
import { createSessionEventHandler } from './lib/notification.js';
import { showWindowsToast } from './lib/windows-toast.js';

export const inject = ['sessionTitle'];

export const Config = Schema.object({
  includeSubagents: Schema.boolean()
    .default(false)
    .description('子代理任务结束时也显示通知。'),
  notifyOnIncomplete: Schema.boolean()
    .default(false)
    .description('任务出错、中止、受阻或达到输出上限时也显示通知。'),
  silent: Schema.boolean()
    .default(false)
    .description('显示通知但不播放提示音。'),
  summaryLength: Schema.number()
    .min(40)
    .max(400)
    .default(160)
    .description('通知中最后回复节选的最大字符数（40–400）。'),
});

export function apply(ctx, config) {
  const logger = ctx.logger('task-completion-notifier');

  if (process.platform !== 'win32') {
    logger.warn('This plugin only supports Windows desktop notifications.');
    return;
  }

  const notify = (payload) => {
    const child = showWindowsToast(payload);
    child.once('error', (error) => {
      logger.warn('Could not start Windows PowerShell for the notification.', error);
    });
    child.once('exit', (code, signal) => {
      if (code !== 0) {
        logger.warn(`Windows notification process exited with code ${code ?? 'null'} (${signal ?? 'no signal'}).`);
      }
    });
  };

  ctx.on('session/event', createSessionEventHandler({
    config,
    sessionTitle: ctx.sessionTitle,
    notify,
    logger,
  }));
}
