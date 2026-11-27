import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptPath = fileURLToPath(new URL('../windows-toast.ps1', import.meta.url));

export function showWindowsToast({ title, message, silent = false }) {
  const systemRoot = process.env.SystemRoot || 'C:\\Windows';
  const powershell = join(
    systemRoot,
    'System32',
    'WindowsPowerShell',
    'v1.0',
    'powershell.exe',
  );
  const args = [
    '-NoLogo',
    '-NoProfile',
    '-NonInteractive',
    '-ExecutionPolicy',
    'Bypass',
    '-File',
    scriptPath,
    '-Title',
    title,
    '-Message',
    message,
    '-AppId',
    'com.deepseek.dsh',
  ];
  if (silent) args.push('-Silent');

  const child = spawn(powershell, args, {
    detached: false,
    stdio: 'ignore',
    windowsHide: true,
  });
  child.unref();
  return child;
}
