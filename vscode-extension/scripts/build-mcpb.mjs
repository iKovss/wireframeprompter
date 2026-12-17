// Сборка MCP Bundle (.mcpb) из собранного MCP-сервера для публикации
// в MCP Registry (registryType: mcpb). Требует предварительный
// `pnpm build:extension`: бандл упаковывает dist-extension/mcp-server.cjs.
// Результат — dist-mcpb/wireframeprompter-<version>.mcpb и server.json
// с fileSha256 и ссылкой на GitHub Releases публичного зеркала репозитория
// (GitLab-репо приватное, поэтому artifact хостится на GitHub).
//
// Namespace сервера в реестре выводится из владельца зеркала:
//   MCPB_GITHUB_REPO=<owner>/<repo> pnpm --filter wireframeprompter build:mcpb
// По умолчанию — плейсхолдер <github-user>/wireframeprompter.
import { createHash } from 'node:crypto';
import {
  cpSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const version = JSON.parse(
  readFileSync(resolve(root, 'package.json'), 'utf8'),
).version;
const staging = resolve(root, 'dist-mcpb/staging');
const outDir = resolve(root, 'dist-mcpb');
const bundle = resolve(outDir, `wireframeprompter-${version}.mcpb`);
const serverCjs = resolve(root, 'dist-extension/mcp-server.cjs');
const githubRepo =
  process.env.MCPB_GITHUB_REPO ?? '<github-user>/wireframeprompter';
const serverName =
  process.env.MCPB_SERVER_NAME ??
  `io.github.${githubRepo.split('/')[0]}/wireframeprompter`;

rmSync(outDir, { recursive: true, force: true });
mkdirSync(resolve(staging, 'server'), { recursive: true });
cpSync(resolve(root, 'mcpb/manifest.json'), resolve(staging, 'manifest.json'));
cpSync(resolve(root, 'mcpb/icon.png'), resolve(staging, 'icon.png'));
cpSync(resolve(root, '../NOTICE.md'), resolve(staging, 'NOTICE.md'));
cpSync(serverCjs, resolve(staging, 'server/index.js'));

const manifest = JSON.parse(
  readFileSync(resolve(staging, 'manifest.json'), 'utf8'),
);
manifest.version = version;
writeFileSync(
  resolve(staging, 'manifest.json'),
  `${JSON.stringify(manifest, null, 2)}\n`,
);

execFileSync('npx', ['--yes', '@anthropic-ai/mcpb', 'pack', staging, bundle], {
  stdio: 'inherit',
});

const sha256 = createHash('sha256').update(readFileSync(bundle)).digest('hex');
const tag = `mcp-v${version}`;
const serverJson = {
  $schema:
    'https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json',
  name: serverName,
  title: 'WireFramePrompter',
  description:
    'Review AI wireframe proposals: compare variants, approve, gate implementation',
  repository: { url: `https://github.com/${githubRepo}`, source: 'github' },
  homepage: 'https://wireframeprompter.kovss.com',
  version,
  packages: [
    {
      registryType: 'mcpb',
      identifier: `https://github.com/${githubRepo}/releases/download/${tag}/wireframeprompter-${version}.mcpb`,
      fileSha256: sha256,
      transport: { type: 'stdio' },
      environmentVariables: [
        {
          name: 'WIREFRAMEPROMPTER_WORKSPACE',
          description:
            'Absolute path to the workspace containing .wireframeprompter/',
          isRequired: true,
          format: 'string',
          isSecret: false,
        },
      ],
    },
  ],
};
writeFileSync(
  resolve(outDir, 'server.json'),
  `${JSON.stringify(serverJson, null, 2)}\n`,
);

console.log(`\nmcpb: ${bundle}`);
console.log(
  `server.json: ${resolve(outDir, 'server.json')} (name: ${serverName})`,
);
console.log(
  'Далее: загрузите .mcpb в GitHub Releases зеркала (тег ' + tag + ') —',
);
console.log(
  'локально через scripts/publish-mcpb-github.mjs или job release-mcpb-github в CI,',
);
console.log('затем:');
console.log(
  '  mcp-publisher login github   # GitHub-аккаунт владельца namespace',
);
console.log(`  cd ${outDir} && mcp-publisher publish`);
