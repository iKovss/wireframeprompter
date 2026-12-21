#!/usr/bin/env node
/**
 * Релизный инструмент: семвер-бамп версии продукта + новая секция в CHANGELOG.md.
 *
 *   node scripts/release.mjs <web|extension> <major|minor|patch> [--notes "текст"] [--date YYYY-MM-DD]
 *
 * Версии web и vscode-extension независимы (см. AGENTS.md). После запуска
 * останется закоммитить изменения и создать предложенный git-тег. Для
 * extension дополнительно пересобирается MCP Bundle (.mcpb) новой версии.
 */
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const PRODUCTS = {
  web: { manifest: 'web/package.json', title: 'Веб-приложение' },
  extension: {
    manifest: 'vscode-extension/package.json',
    title: 'Расширение VS Code',
  },
};

const args = process.argv.slice(2);
const [productName, bumpArg] = args;
const notesArg = valueOf('--notes');
const dateArg = valueOf('--date');

function valueOf(flag) {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
}

function fail(message) {
  console.error(`Ошибка: ${message}`);
  process.exit(1);
}

if (!productName || !PRODUCTS[productName])
  fail(`укажите продукт: ${Object.keys(PRODUCTS).join(' | ')}`);
if (!['major', 'minor', 'patch'].includes(bumpArg))
  fail('укажите тип релиза: major | minor | patch');

const product = PRODUCTS[productName];
const manifestPath = join(ROOT, product.manifest);
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const previousVersion = manifest.version;
const [major, minor, patch] = previousVersion.split('.').map(Number);

const next = {
  major: [major + 1, 0, 0],
  minor: [major, minor + 1, 0],
  patch: [major, minor, patch + 1],
}[bumpArg].join('.');

manifest.version = next;
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

const date = dateArg ?? new Date().toISOString().slice(0, 10);
const tag = productName === 'web' ? `webapp-v${next}` : `vsix-v${next}`;
const section = `## [${product.title} ${next}] — ${date}\n\n${notesArg ?? '_Опишите продуктовые изменения этого релиза._'}\n`;

const changelogPath = join(ROOT, 'CHANGELOG.md');
const changelogTitle = '# История релизов / Release notes';
const previous = existsSync(changelogPath)
  ? readFileSync(changelogPath, 'utf8')
  : `${changelogTitle}\n\n`;
const body = previous.replace(
  /^# История релизов(?: \/ Release notes)?\n\n?/,
  '',
);
writeFileSync(changelogPath, `${changelogTitle}\n\n${section}\n${body}`);

if (productName === 'extension') {
  const extensionChangelogPath = join(ROOT, 'vscode-extension/CHANGELOG.md');
  const extensionPrevious = existsSync(extensionChangelogPath)
    ? readFileSync(extensionChangelogPath, 'utf8')
    : '# История релизов расширения / Extension release history\n\n';
  const extensionBody = extensionPrevious.replace(
    /^# История релизов расширения \/ Extension release history\n\n?/,
    '',
  );
  const extensionSection =
    `## [${next}] — ${date}\n\n${notesArg ?? '_Опишите продуктовые изменения этого релиза._'}\n`;
  writeFileSync(
    extensionChangelogPath,
    `# История релизов расширения / Extension release history\n\n${extensionSection}\n${extensionBody}`,
  );
}

console.log(`${product.title}: ${previousVersion} → ${next}`);
console.log(`CHANGELOG.md обновлен, тег для git: ${tag}`);
if (productName === 'extension') {
  console.log(
    `При изменениях MCP дополнительно создайте тег: mcp-v${next} (публикация .mcpb в MCP Registry)`,
  );
}

if (productName === 'extension') {
  try {
    console.log('Сборка MCP Bundle (.mcpb)...');
    execSync(
      'pnpm --filter wireframeprompter build:mcp && pnpm --filter wireframeprompter build:mcpb',
      {
        cwd: ROOT,
        stdio: 'inherit',
      },
    );
    console.log(
      `Готово: vscode-extension/dist-mcpb/wireframeprompter-${next}.mcpb`,
    );
    console.log(
      'Загрузите его в GitHub Releases зеркала: node scripts/publish-mcpb-github.mjs ' +
        tag,
    );
  } catch {
    console.warn(
      'Не удалось собрать .mcpb — выполните pnpm --filter wireframeprompter build:mcpb вручную после установки зависимостей.',
    );
  }
}
