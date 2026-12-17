// Копирует корневой NOTICE.md в web/dist — файл публикуется вместе со
// статической сборкой веб-приложения.
import { copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
copyFileSync(`${root}/NOTICE.md`, `${root}/web/dist/NOTICE.md`);
console.log('NOTICE.md скопирован в web/dist');
