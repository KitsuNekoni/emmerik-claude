// Markdown -> .docx in the vanemmerik.net house style (styles from template.mjs). Bundled into the skill's scripts/.
//   node md2docx.mjs <input.md> [output.docx]     (default output: next to the input, same name)
//
// Front matter (optional, `key: value` lines between --- fences):
//   title, subtitle, eyebrow     title block on page 1
//   author, date, version, for   the meta row under it (author defaults to Mitchel van Emmerik; date: today)
//   lang: nl | en                labels, footer and proofing language (default nl)
//   pagebreaks: false            Heading 1 does not start a new page (memos, letters)
// Without a front matter title, a leading `# Title` becomes the title. Headings are shifted so the
// highest remaining level becomes Heading 1. `---` is a page break, `> [!NOTE]` / `[!TIP]` / `[!WARNING]`
// a callout, and a paragraph starting with "Tabel:", "Table:", "Figuur:" or "Figure:" a caption.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { imageInfo } from './imagesize.mjs';
import { marked } from 'marked';
import { AlignmentType, ExternalHyperlink, ImageRun, PageBreak, Paragraph, TextRun } from 'docx';
import { C, MONO, TEXT_WIDTH_CM, TEXT_WIDTH_PX, makeDocument, metaTable, p, styledTable, writeDocx } from './template.mjs';

const [input, outArg] = process.argv.slice(2);
if (!input) {
    console.error('Usage: node md2docx.mjs <input.md> [output.docx]');
    process.exit(1);
}
const inPath = path.resolve(input);
const outPath = path.resolve(outArg ?? inPath.replace(/\.(md|markdown)$/i, '') + '.docx');
const baseDir = path.dirname(inPath);

// ---------- Front matter ----------

let src = (await readFile(inPath, 'utf8')).replace(/^﻿/, '').replace(/\r\n/g, '\n');
const fm = {};
const fmMatch = src.match(/^---\n([\s\S]*?)\n---\n/);
if (fmMatch) {
    for (const line of fmMatch[1].split('\n')) {
        const m = line.match(/^([A-Za-z_-]+)\s*:\s*(.*)$/);
        if (m) fm[m[1].toLowerCase()] = m[2].trim().replace(/^(["'])(.*)\1$/, '$2');
    }
    src = src.slice(fmMatch[0].length);
}
const lang = (fm.lang ?? 'nl').toLowerCase().startsWith('en') ? 'en' : 'nl';
const L = lang === 'en'
    ? { author: 'Author', date: 'Date', version: 'Version', for: 'For', NOTE: 'Note', TIP: 'Tip', IMPORTANT: 'Important', WARNING: 'Warning', CAUTION: 'Caution' }
    : { author: 'Auteur', date: 'Datum', version: 'Versie', for: 'Voor', NOTE: 'Let op', TIP: 'Tip', IMPORTANT: 'Belangrijk', WARNING: 'Waarschuwing', CAUTION: 'Pas op' };
const pageBreaks = !/^(false|no|nee|0)$/i.test(fm.pagebreaks ?? '');
if (/^(today|vandaag)$/i.test(fm.date ?? '')) {
    fm.date = new Date().toLocaleDateString(lang === 'en' ? 'en-GB' : 'nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
}

// ---------- Tokens ----------

const tokens = marked.lexer(src, { gfm: true });

// A leading `# Title` is the title when the front matter has none.
let title = fm.title;
if (!title) {
    const first = tokens.findIndex((t) => t.type !== 'space');
    if (first >= 0 && tokens[first].type === 'heading' && tokens[first].depth === 1) {
        title = tokens[first].text;
        tokens.splice(first, 1);
    }
}
// Shift headings so the highest level left becomes Heading 1 (e.g. a document that uses ## for chapters).
const depths = tokens.filter((t) => t.type === 'heading').map((t) => t.depth);
const shift = depths.length ? Math.min(...depths) - 1 : 0;

const decode = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" }[e]));

// ---------- Inline ----------

async function imageRun(href, alt) {
    if (/^https?:/i.test(href)) { console.warn(`Skipped remote image ${href}`); return null; } // only local images
    const file = path.resolve(baseDir, decodeURI(href));
    let data;
    try { data = await readFile(file); } catch { console.warn(`Skipped missing image ${file}`); return null; }
    const info = imageInfo(data);
    if (!info) { console.warn(`Skipped ${file}: only PNG, JPEG, GIF and BMP are supported`); return null; }
    // Pixels at 96 dpi, capped at the text width.
    const scale = Math.min(1, TEXT_WIDTH_PX / info.width);
    return new ImageRun({
        type: info.type, data,
        transformation: { width: Math.round(info.width * scale), height: Math.round(info.height * scale) },
        altText: { name: alt || path.basename(file), description: alt || '', title: alt || '' },
    });
}

/** Inline tokens -> runs; `f` carries the formatting of the enclosing tokens. */
async function inline(list = [], f = {}) {
    const runs = [];
    for (const t of list) {
        switch (t.type) {
            case 'strong': runs.push(...await inline(t.tokens, { ...f, bold: true })); break;
            case 'em': runs.push(...await inline(t.tokens, { ...f, italics: true })); break;
            case 'del': runs.push(...await inline(t.tokens, { ...f, strike: true })); break;
            case 'codespan': runs.push(new TextRun({ ...f, text: decode(t.text), font: MONO, size: 19, shading: { type: 'clear', color: 'auto', fill: C.bgAlt } })); break;
            case 'br': runs.push(new TextRun({ break: 1 })); break;
            case 'link': {
                const children = (await inline(t.tokens, { ...f, style: 'Hyperlink' }));
                runs.push(new ExternalHyperlink({ link: t.href, children }));
                break;
            }
            case 'image': {
                const img = await imageRun(t.href, t.text);
                if (img) runs.push(img);
                else runs.push(new TextRun({ ...f, text: t.text || t.href }));
                break;
            }
            case 'html': break; // inline HTML has no Word equivalent
            case 'text':
                if (t.tokens?.length) runs.push(...await inline(t.tokens, f));
                else runs.push(new TextRun({ ...f, text: decode(t.text) }));
                break;
            default:
                runs.push(new TextRun({ ...f, text: decode(t.text ?? t.raw ?? '') }));
        }
    }
    return runs;
}

const plain = (list = []) => list.map((t) => t.tokens ? plain(t.tokens) : decode(t.text ?? '')).join('');

// ---------- Blocks ----------

const CAPTION = /^(tabel|table|figuur|figure|afbeelding)\b[\s\d.:]/i;
let listInstance = 0;

async function listBlock(tok, level, out) {
    const instance = tok.ordered ? ++listInstance : 0;
    for (const item of tok.items) {
        let numbered = false;
        for (const child of item.tokens) {
            if (child.type === 'list') { await listBlock(child, Math.min(level + 1, 2), out); continue; }
            if (child.type === 'space') continue;
            const runs = child.type === 'text' || child.type === 'paragraph' ? await inline(child.tokens ?? [child]) : [];
            if (!runs.length) { out.push(...await blocks([child])); continue; }
            if (item.task && !numbered) runs.unshift(new TextRun({ text: item.checked ? '☑  ' : '☐  ', color: C.accent }));
            out.push(new Paragraph({
                style: 'ListParagraph',
                // Task items show a checkbox instead of a bullet; follow-up paragraphs of an item line up with its text.
                ...(numbered || item.task
                    ? { indent: { left: Math.round(567 * 0.65 * (level + 1)) } } // follow-up paragraph of the same item
                    : { numbering: { reference: tok.ordered ? 'steps' : 'bullets', level, ...(tok.ordered ? { instance } : {}) } }),
                children: runs,
            }));
            numbered = true;
        }
    }
}

async function blocks(list) {
    const out = [];
    for (let i = 0; i < list.length; i++) {
        const t = list[i];
        switch (t.type) {
            case 'space': case 'html': case 'def': break;
            case 'heading': {
                const level = Math.max(1, Math.min(3, t.depth - shift));
                out.push(new Paragraph({ heading: `Heading${level}`, children: await inline(t.tokens) }));
                break;
            }
            case 'paragraph': {
                const only = t.tokens.filter((x) => !(x.type === 'text' && !x.text.trim()));
                if (only.length === 1 && only[0].type === 'image') {
                    out.push(new Paragraph({ style: 'Figure', children: await inline(only) }));
                } else if (CAPTION.test(t.text)) {
                    out.push(p(await inline(t.tokens), 'Caption'));
                } else {
                    out.push(p(await inline(t.tokens), 'Normal'));
                }
                break;
            }
            case 'list': await listBlock(t, 0, out); break;
            case 'blockquote': {
                const m = t.text.match(/^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i);
                if (m) {
                    const inner = marked.lexer(t.text.slice(m[0].length), { gfm: true }).filter((x) => x.type !== 'space');
                    let label = true;
                    for (const b of inner) {
                        const runs = await inline(b.tokens ?? [{ type: 'text', text: b.text ?? '' }]);
                        if (label) runs.unshift(new TextRun({ text: `${L[m[1].toUpperCase()]}: `, bold: true, color: C.peachInk }));
                        label = false;
                        out.push(p(runs, 'Callout'));
                    }
                } else {
                    for (const b of t.tokens) {
                        if (b.type === 'paragraph') out.push(p(await inline(b.tokens), 'Quote'));
                        else out.push(...await blocks([b]));
                    }
                }
                break;
            }
            case 'code':
                for (const line of t.text.split('\n')) {
                    out.push(new Paragraph({ style: 'Code', spacing: { before: 0, after: 0 }, children: [new TextRun(line || ' ')] }));
                }
                out.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
                break;
            case 'table': {
                const rows = [
                    await Promise.all(t.header.map((c) => inline(c.tokens))),
                    ...await Promise.all(t.rows.map((r) => Promise.all(r.map((c) => inline(c.tokens))))),
                ];
                // Column widths follow the longest text per column, within sensible bounds.
                const len = t.header.map((h, c) => Math.max(plain(h.tokens).length, ...t.rows.map((r) => plain(r[c]?.tokens).length)));
                const weight = len.map((n) => Math.min(Math.max(n, 6), 60));
                const total = weight.reduce((a, b) => a + b, 0);
                const align = t.align.map((a) => ({ center: AlignmentType.CENTER, right: AlignmentType.RIGHT })[a]);
                out.push(styledTable(rows, { widths: weight.map((w) => TEXT_WIDTH_CM * w / total), align }));
                // Space after the table unless a caption follows.
                const next = list.slice(i + 1).find((x) => x.type !== 'space');
                if (!(next?.type === 'paragraph' && CAPTION.test(next.text))) out.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
                break;
            }
            case 'hr': out.push(new Paragraph({ children: [new PageBreak()] })); break;
            default:
                if (t.tokens) out.push(p(await inline(t.tokens), 'Normal'));
                else if (t.text) out.push(p(decode(t.text), 'Normal'));
        }
    }
    return out;
}

// ---------- Title block + body ----------

const children = [];
if (title) {
    if (fm.eyebrow) children.push(p(fm.eyebrow, 'Eyebrow'));
    children.push(p(title, 'Title'));
    if (fm.subtitle) children.push(p(fm.subtitle, 'Subtitle'));
    const pairs = [['author', fm.author ?? 'Mitchel van Emmerik'], ['date', fm.date], ['version', fm.version], ['for', fm.for]]
        .filter(([, v]) => v).map(([k, v]) => [L[k], v]);
    children.push(metaTable(pairs));
    children.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
}
children.push(...await blocks(tokens));

await writeDocx(makeDocument(children, { title: title ?? path.basename(inPath), description: fm.subtitle ?? '', lang, chapterBreaks: pageBreaks }), outPath);
console.log(outPath);
