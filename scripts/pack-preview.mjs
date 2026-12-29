// Finishes dist-preview after `npm run build:preview`: plain tags, so the page also runs inside a private preview.
import fs from 'node:fs'; const f = 'dist-preview/index.html';
fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replaceAll(' crossorigin', '').replace(', viewport-fit=cover', '').replace('</title>', '</title>\n<meta name="claude:search" content="Quackback preview: explain a bug to Morris the rubber duck, he asks one question at a time, keep the lesson on BOT Chain (acted out here)">'));
