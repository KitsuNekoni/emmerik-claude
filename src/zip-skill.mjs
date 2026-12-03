// Packs the skill for upload on claude.ai, in two shapes (the uploader accepts either):
//   dist/word-document.zip    the skill alone, SKILL.md at the root of the zip
//   dist/emmerik-plugin.zip   the whole plugin, .claude-plugin/plugin.json at the root
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import JSZip from 'jszip';
import { ROOT } from './paths.mjs';

async function pack(dir, out) {
    const zip = new JSZip();
    for (const entry of await readdir(dir, { recursive: true, withFileTypes: true })) {
        if (!entry.isFile() || entry.name.endsWith('.dotx')) continue; // the .docx template is enough on claude.ai
        const full = path.join(entry.parentPath, entry.name);
        zip.file(path.relative(dir, full).split(path.sep).join('/'), await readFile(full));
    }
    await writeFile(out, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
    console.log(`Wrote ${path.relative(ROOT, out)}`);
}

await mkdir(path.join(ROOT, 'dist'), { recursive: true });
await pack(path.join(ROOT, 'plugins/emmerik/skills/word-document'), path.join(ROOT, 'dist/word-document.zip'));
await pack(path.join(ROOT, 'plugins/emmerik'), path.join(ROOT, 'dist/emmerik-plugin.zip'));
