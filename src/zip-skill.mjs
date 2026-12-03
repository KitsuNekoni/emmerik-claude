// Packs the skill folder as dist/word-document.zip for upload on claude.ai (Settings > Capabilities > Skills).
// The zip holds one top-level folder, word-document/, as claude.ai expects.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import JSZip from 'jszip';
import { ROOT } from './paths.mjs';

const skill = path.join(ROOT, 'plugins/emmerik/skills/word-document');
const zip = new JSZip();
for (const entry of await readdir(skill, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || entry.name.endsWith('.dotx')) continue; // the .docx template is enough on claude.ai
    const full = path.join(entry.parentPath, entry.name);
    zip.file(path.join('word-document', path.relative(skill, full)), await readFile(full));
}
await mkdir(path.join(ROOT, 'dist'), { recursive: true });
const out = path.join(ROOT, 'dist/word-document.zip');
await writeFile(out, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
console.log(`Wrote ${path.relative(ROOT, out)}`);
