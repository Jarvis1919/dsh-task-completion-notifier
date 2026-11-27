import { showWindowsToast } from '../lib/windows-toast.js';

const child = showWindowsToast({
  title: '任务完成 · 测试 & <OK>',
  message: '插件通知测试：A&B <完成>，引号与 emoji 🙂 均应正常显示。',
  silent: true,
});
child.ref();
const code = await new Promise((resolve, reject) => {
  child.once('error', reject);
  child.once('exit', resolve);
});
if (code !== 0) {
  throw new Error(`Windows toast process exited with code ${code ?? 'null'}.`);
}
console.log('Windows toast process exited successfully.');
