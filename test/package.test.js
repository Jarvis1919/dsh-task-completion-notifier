import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root));
const json = (path) => JSON.parse(read(path).toString('utf8'));

function pngSize(path) {
  const data = read(path);
  assert.equal(data.subarray(1, 4).toString('ascii'), 'PNG');
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
}

test('PowerShell popup keeps its Windows PowerShell 5.1 encoding and layout', () => {
  const data = read('windows-toast.ps1');
  assert.deepEqual([...data.subarray(0, 3)], [0xef, 0xbb, 0xbf]);
  const source = data.toString('utf8');
  assert.match(source, /\$window\.Width = 400/);
  assert.match(source, /\$window\.SizeToContent = \[System\.Windows\.SizeToContent\]::Height/);
  assert.match(source, /单击关闭/);
});

test('marketplace bitmap and screenshot manifest are present and valid', () => {
  assert.deepEqual(pngSize('assets/icon-180.png'), { width: 180, height: 180 });
  const preview = pngSize('docs/preview.png');
  assert.ok(preview.width >= 600 && preview.height >= 200);
  const screenshots = json('screenshots.json');
  assert.deepEqual(screenshots, ['docs/preview.png']);
  for (const path of ['docs/DETAIL.md', 'docs/DETAIL.zh.md']) {
    const detail = read(path).toString('utf8');
    assert.equal((detail.match(/!\[/g) || []).length, 1);
    assert.match(detail, /\]\(preview\.png\)/);
  }
});

test('public package and pinned release metadata stay in sync', () => {
  const manifest = json('package.json');
  assert.equal(manifest.private, undefined);
  assert.equal(manifest.repository.url, 'git+https://github.com/Jarvis1919/dsh-task-completion-notifier.git');
  assert.ok(manifest.keywords.includes('dsh-plugin'));
  assert.ok(manifest.files.includes('test/'));
  const releaseUrl = `https://github.com/Jarvis1919/dsh-task-completion-notifier/releases/download/v${manifest.version}/dsh-task-completion-notifier-${manifest.version}.tgz`;
  for (const path of ['README.md', 'README.en.md']) {
    assert.ok(read(path).toString('utf8').includes(releaseUrl), `${path} must use the pinned release`);
  }
});
