// Загрузка MCP Bundle (.mcpb) в релиз публичного GitHub-зеркала —
// artifact для MCP Registry (registryType: mcpb) хостится на GitHub,
// потому что основной репозиторий на GitLab приватный.
//
//   node scripts/publish-mcpb-github.mjs [тег]        # тег по умолчанию — из CI_COMMIT_TAG
//
// Окружение: GH_TOKEN (PAT с правами repo/public_repo на зеркало),
// GITHUB_REPO — <owner>/<repo> зеркала. Идемпотентен: релиз создаётся
// при необходимости, одноимённый asset заменяется.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const version = JSON.parse(
  readFileSync(join(ROOT, 'vscode-extension/package.json'), 'utf8'),
).version;
const file = join(
  ROOT,
  'vscode-extension/dist-mcpb',
  `wireframeprompter-${version}.mcpb`,
);
const repo = process.env.GITHUB_REPO;
const token = process.env.GH_TOKEN;
const tag = process.argv[2] ?? process.env.CI_COMMIT_TAG;

function fail(message) {
  console.error(`Ошибка: ${message}`);
  process.exit(1);
}

if (!token) fail('не задан GH_TOKEN');
if (!repo) fail('не задан GITHUB_REPO (<owner>/<repo>)');
if (!tag) fail('укажите тег релиза аргументом или через CI_COMMIT_TAG');
if (!existsSync(file))
  fail(`не найден ${file} — сначала выполните pnpm build:mcpb`);

const api = `https://api.github.com/repos/${repo}`;
const headers = {
  Authorization: `Bearer ${token}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'wireframeprompter-release',
};

async function gh(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { ...headers, ...(options.headers ?? {}) },
  });
  if (response.status === 404 && options.allow404) return null;
  if (!response.ok) {
    fail(
      `${options.method ?? 'GET'} ${url} → ${response.status}: ${(await response.text()).slice(0, 300)}`,
    );
  }
  return response.status === 204 ? null : response.json();
}

let release = await gh(`${api}/releases/tags/${tag}`, { allow404: true });
if (!release) {
  release = await gh(`${api}/releases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tag_name: tag,
      name: `WireFramePrompter MCP — ${tag}`,
      body: 'MCP Bundle (.mcpb) сервера предложений WireFramePrompter.\n\nУстановка и подключение: https://wireframeprompter.kovss.com/docs.html',
    }),
  });
  console.log(`создан релиз ${release.tag_name}: ${release.html_url}`);
}

const name = basename(file);
const previous = release.assets?.find((asset) => asset.name === name);
if (previous) {
  await gh(`${api}/releases/assets/${previous.id}`, { method: 'DELETE' });
  console.log(`удалён прежний asset ${name}`);
}

const uploadResponse = await fetch(
  `https://uploads.github.com/repos/${repo}/releases/${release.id}/assets?name=${encodeURIComponent(name)}`,
  {
    method: 'POST',
    headers: {
      ...headers,
      'Content-Type': 'application/octet-stream',
      'Content-Length': String(statSync(file).size),
    },
    body: readFileSync(file),
  },
);
if (!uploadResponse.ok)
  fail(
    `загрузка asset → ${uploadResponse.status}: ${(await uploadResponse.text()).slice(0, 300)}`,
  );
console.log(
  `asset загружен: ${(await uploadResponse.json()).browser_download_url}`,
);
