// Копирует корневой NOTICE.md в каталог расширения — файл попадает в VSIX
// при упаковке vsce (по .vscodeignore исключений для него нет).
import { copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
copyFileSync(`${root}/NOTICE.md`, `${root}/vscode-extension/NOTICE.md`);
console.log('NOTICE.md скопирован в vscode-extension');
