// The vanemmerik.net house style for Word documents, shared by build.mjs (the base template)
// and md2docx.mjs (Markdown -> .docx): fonts, colours, styles, numbering, header and footer.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import JSZip from 'jszip';
import {
    AlignmentType, BorderStyle, CharacterSet, Document, Footer, Header, HorizontalPositionRelativeFrom,
    ImageRun, LevelFormat, Packer, PageNumber, Paragraph, ShadingType, Table, TableCell, TableLayoutType,
    TableRow, TabStopType, TextRun, VerticalAlign, VerticalPositionRelativeFrom, WidthType,
} from 'docx';
import { ASSETS } from './paths.mjs';


// Light theme tokens from assets/site.css (print keeps the light palette).
export const C = {
    text: '23273A', muted: '5E6378', muted2: '464B5F', dim: '6E7286',
    accent: 'B4532A', peach: 'FFD9C4', peachSoft: 'FFF3EC', peachInk: '8F3A14',
    line: 'E2DFEC', bgAlt: 'F3F0F7', bg: 'EEEAF4', zebra: 'FAF9FC',
    washPink: 'F4E6EF', washBlue: 'E9ECF8', washMint: 'E1F2EC',
};
export const FONT = 'Geist';
export const MONO = 'Geist Mono';
export const cm = (v) => Math.round(v * 567); // twips
export const pt = (v) => v * 2;                // half-points
export const track = (sizePt, em) => Math.round(sizePt * em * 20); // letter-spacing in twentieths of a point
export const TEXT_WIDTH_CM = 16.6;             // A4 minus 2 x 2.2 cm margins
export const TEXT_WIDTH_PX = Math.floor(TEXT_WIDTH_CM / 2.54 * 96);

export const NONE = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
export const noBorders = { top: NONE, bottom: NONE, left: NONE, right: NONE, insideHorizontal: NONE, insideVertical: NONE };
export const lineBorder = { style: BorderStyle.SINGLE, size: 4, color: C.line };

/** A paragraph in one of the template's styles; `content` is a string or an array of runs. */
export const p = (content, style, extra = {}) => new Paragraph({
    style, children: typeof content === 'string' ? [new TextRun(content)] : content, ...extra,
});

// ---------- Images ----------

// Pre-rendered by render-assets.mjs, so this code needs no image library.
const logoPng = await readFile(path.join(ASSETS, 'logo.png'));
const bandPng = await readFile(path.join(ASSETS, 'band.png'));

const band = () => new ImageRun({
    type: 'png', data: bandPng,
    transformation: { width: 794, height: 15 }, // A4 width in px at 96 dpi, ~0.4 cm high
    floating: {
        horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, offset: 0 },
        verticalPosition: { relative: VerticalPositionRelativeFrom.PAGE, offset: 0 },
        behindDocument: true, allowOverlap: true,
    },
    altText: { name: 'Decoratieve band', description: 'Pastelkleurige band in de huisstijl van vanemmerik.net', title: 'Band' },
});
const logo = (px) => new ImageRun({
    type: 'png', data: logoPng, transformation: { width: px, height: px },
    altText: { name: 'Logo', description: 'Logo van Mitchel van Emmerik', title: 'Logo' },
});

// ---------- Header / footer ----------

// One compact line: logo, name, and the site address on the right.
const brandBlock = (logoPx, nameSize, urlSize) => new Table({
    layout: TableLayoutType.FIXED,
    width: { size: cm(TEXT_WIDTH_CM), type: WidthType.DXA },
    columnWidths: [cm(0.85), cm(TEXT_WIDTH_CM - 0.85 - 5), cm(5)],
    borders: noBorders,
    rows: [new TableRow({
        children: [
            new TableCell({
                verticalAlign: VerticalAlign.CENTER,
                margins: { left: 0, right: 0 },
                children: [new Paragraph({ spacing: { after: 0, line: 240 }, children: [logo(logoPx)] })],
            }),
            new TableCell({
                verticalAlign: VerticalAlign.CENTER,
                children: [new Paragraph({ spacing: { after: 0, line: 240 }, children: [
                    new TextRun({ text: 'Mitchel van Emmerik', bold: true, size: pt(nameSize), color: C.text, characterSpacing: track(nameSize, -0.02) }),
                ] })],
            }),
            new TableCell({
                verticalAlign: VerticalAlign.CENTER,
                children: [new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 0, line: 240 }, children: [
                    new TextRun({ text: 'vanemmerik.net', size: pt(urlSize), color: C.accent }),
                ] })],
            }),
        ],
    })],
});

const headerRule = () => new Paragraph({
    spacing: { before: 60, after: 0, line: 120, lineRule: 'exact' },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: C.line, space: 1 } },
    children: [band()],
});

const makeHeader = () => new Header({ children: [brandBlock(20, 10, 8.5), headerRule()] });

const makeFooter = (lang) => new Footer({ children: [new Paragraph({
    style: 'Footer',
    tabStops: [{ type: TabStopType.RIGHT, position: cm(TEXT_WIDTH_CM) }],
    border: { top: { style: BorderStyle.SINGLE, size: 6, color: C.line, space: 6 } },
    children: [
        new TextRun({ text: 'Mitchel van Emmerik', color: C.text }),
        new TextRun({ text: '  ·  www.vanemmerik.net', color: C.muted }),
        new TextRun({
            children: ['\t', lang === 'en' ? 'Page ' : 'Pagina ', PageNumber.CURRENT, lang === 'en' ? ' of ' : ' van ', PageNumber.TOTAL_PAGES],
            color: C.muted,
        }),
    ],
})] });

// ---------- Building blocks ----------

const cellOf = (content, { head = false, fill, align } = {}) => new TableCell({
    shading: fill ? { type: ShadingType.CLEAR, color: 'auto', fill } : undefined,
    margins: { top: 90, bottom: 90, left: 140, right: 140 },
    children: [p(content, head ? 'TableHead' : 'TableText', align ? { alignment: align } : {})],
});

/**
 * A table in the house style: blue header row, thin horizontal lines, zebra rows.
 * `rows[0]` is the header; each cell is a string or an array of runs. `widths` in cm (default: equal),
 * `align` per column (an AlignmentType value or undefined).
 */
export function styledTable(rows, { widths, align = [] } = {}) {
    const cols = Math.max(...rows.map((r) => r.length));
    const w = widths ?? Array(cols).fill(TEXT_WIDTH_CM / cols);
    return new Table({
        layout: TableLayoutType.FIXED,
        width: { size: cm(TEXT_WIDTH_CM), type: WidthType.DXA },
        columnWidths: w.map(cm),
        borders: { top: lineBorder, bottom: lineBorder, left: NONE, right: NONE, insideHorizontal: lineBorder, insideVertical: NONE },
        rows: rows.map((row, i) => new TableRow({
            tableHeader: i === 0,
            children: Array.from({ length: cols }, (_, c) => cellOf(row[c] ?? '', {
                head: i === 0, align: align[c],
                fill: i === 0 ? C.washBlue : (i % 2 === 0 ? C.zebra : undefined),
            })),
        })),
    });
}

/** The label/value row under the title, e.g. [['Auteur', 'Mitchel van Emmerik'], ['Datum', '3 december 2026']]. */
export function metaTable(pairs) {
    const w = TEXT_WIDTH_CM / Math.max(pairs.length, 4);
    return new Table({
        layout: TableLayoutType.FIXED,
        width: { size: cm(TEXT_WIDTH_CM), type: WidthType.DXA },
        columnWidths: pairs.map(() => cm(w)),
        borders: { ...noBorders, top: lineBorder, bottom: lineBorder },
        rows: [new TableRow({ children: pairs.map(([k, v]) => new TableCell({
            margins: { top: 110, bottom: 110, left: 0, right: 140 },
            children: [p(k, 'MetaLabel'), p(v, 'MetaValue')],
        })) })],
    });
}

// ---------- Document ----------

const fonts = [
    { name: FONT, data: await readFile(path.join(ASSETS, 'Geist-Regular.ttf')), bold: await readFile(path.join(ASSETS, 'Geist-SemiBold.ttf')), characterSet: CharacterSet.ANSI },
    { name: MONO, data: await readFile(path.join(ASSETS, 'GeistMono-Regular.ttf')), characterSet: CharacterSet.ANSI },
];

const styles = {
    default: {
        document: {
            run: { font: FONT, size: pt(10.5), color: C.text },
            paragraph: { spacing: { after: 160, line: 324 } }, // 1.35 line height
        },
        title: { run: { font: FONT, bold: true, size: pt(30), color: C.text, characterSpacing: track(30, -0.02) }, paragraph: { spacing: { before: 120, after: 120, line: 252 } } },
        // Every chapter starts on a new page.
        heading1: { run: { font: FONT, bold: true, size: pt(18), color: C.text, characterSpacing: track(18, -0.02) }, paragraph: { spacing: { before: 0, after: 160, line: 264 }, keepNext: true, pageBreakBefore: true } },
        heading2: { run: { font: FONT, bold: true, size: pt(13.5), color: C.text, characterSpacing: track(13.5, -0.02) }, paragraph: { spacing: { before: 300, after: 100, line: 264 }, keepNext: true } },
        heading3: { run: { font: FONT, bold: true, size: pt(11), color: C.accent }, paragraph: { spacing: { before: 240, after: 80 }, keepNext: true } },
        listParagraph: { run: { font: FONT }, paragraph: { spacing: { after: 80 } } },
        hyperlink: { run: { color: C.accent, underline: {} } },
    },
    paragraphStyles: [
        { id: 'Subtitle', name: 'Subtitle', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { size: pt(13), color: C.muted2 }, paragraph: { spacing: { after: 360, line: 336 } } },
        { id: 'Eyebrow', name: 'Eyebrow', basedOn: 'Normal', next: 'Title', quickFormat: true, run: { size: pt(9.5), color: C.accent, bold: true, characterSpacing: 10 }, paragraph: { spacing: { before: 240, after: 60 } } },
        { id: 'Quote', name: 'Quote', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { size: pt(13), color: C.text, characterSpacing: track(13, -0.01) }, paragraph: { indent: { left: cm(0.5) }, spacing: { before: 240, after: 240, line: 312 }, border: { left: { style: BorderStyle.SINGLE, size: 18, color: C.accent, space: 12 } } } },
        { id: 'Callout', name: 'Callout', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { color: C.text }, paragraph: { indent: { left: cm(0.3), right: cm(0.3) }, spacing: { before: 200, after: 240 }, shading: { type: ShadingType.CLEAR, color: 'auto', fill: C.peachSoft }, border: { left: { style: BorderStyle.SINGLE, size: 18, color: C.accent, space: 10 }, top: { style: BorderStyle.SINGLE, size: 4, color: C.peachSoft, space: 6 }, bottom: { style: BorderStyle.SINGLE, size: 4, color: C.peachSoft, space: 6 }, right: { style: BorderStyle.SINGLE, size: 4, color: C.peachSoft, space: 6 } } } },
        { id: 'Code', name: 'Code', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: MONO, size: pt(9.5), color: C.text }, paragraph: { spacing: { before: 160, after: 200, line: 276 }, shading: { type: ShadingType.CLEAR, color: 'auto', fill: C.bgAlt }, border: { top: { style: BorderStyle.SINGLE, size: 4, color: C.bgAlt, space: 6 }, bottom: { style: BorderStyle.SINGLE, size: 4, color: C.bgAlt, space: 6 }, left: { style: BorderStyle.SINGLE, size: 4, color: C.bgAlt, space: 8 }, right: { style: BorderStyle.SINGLE, size: 4, color: C.bgAlt, space: 8 } } } },
        { id: 'Caption', name: 'Caption', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { size: pt(8.5), color: C.muted }, paragraph: { spacing: { before: 100, after: 240 } } },
        { id: 'MetaLabel', name: 'Meta Label', basedOn: 'Normal', run: { size: pt(8.5), color: C.muted }, paragraph: { spacing: { after: 20, line: 240 } } },
        { id: 'MetaValue', name: 'Meta Value', basedOn: 'Normal', run: { size: pt(10), color: C.text, bold: true }, paragraph: { spacing: { after: 0, line: 240 } } },
        { id: 'TableHead', name: 'Table Head', basedOn: 'Normal', run: { size: pt(9.5), bold: true, color: C.text }, paragraph: { spacing: { after: 0, line: 264 } } },
        { id: 'TableText', name: 'Table Text', basedOn: 'Normal', run: { size: pt(9.5), color: C.text }, paragraph: { spacing: { after: 0, line: 264 } } },
        { id: 'Figure', name: 'Figure', basedOn: 'Normal', next: 'Caption', run: {}, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 200, after: 60, line: 240 }, keepNext: true } },
        { id: 'Footer', name: 'footer', basedOn: 'Normal', run: { size: pt(8.5) }, paragraph: { spacing: { after: 0 } } },
    ],
};

const numbering = { config: [
    { reference: 'bullets', levels: [0, 1, 2].map((level) => ({
        level, format: LevelFormat.BULLET, text: ['●', '–', '·'][level], alignment: AlignmentType.LEFT,
        style: { run: { font: FONT, color: C.accent, size: pt(level ? 10.5 : 7) }, paragraph: { indent: { left: cm(0.65 * (level + 1)), hanging: cm(0.45) } } },
    })) },
    { reference: 'steps', levels: [0, 1, 2].map((level) => ({
        level, format: [LevelFormat.DECIMAL, LevelFormat.LOWER_LETTER, LevelFormat.LOWER_ROMAN][level], text: `%${level + 1}.`, alignment: AlignmentType.LEFT,
        style: { run: { font: FONT, color: C.accent, bold: true }, paragraph: { indent: { left: cm(0.65 * (level + 1)), hanging: cm(0.5) } } },
    })) },
] };

/**
 * A Document in the house style around `children`. `lang` ('nl' | 'en') sets the footer text and proofing language;
 * `chapterBreaks: false` stops Heading 1 from starting a new page (Word ignores it on the document's first paragraph).
 */
export function makeDocument(children, { title = '', description = '', lang = 'nl', chapterBreaks = true } = {}) {
    const h1 = styles.default.heading1;
    return new Document({
        creator: 'Mitchel van Emmerik',
        title, description,
        fonts,
        theme: {
            name: 'vanemmerik.net',
            fonts: { headings: FONT, body: FONT },
            colors: {
                dark1: '000000', light1: 'FFFFFF', dark2: C.text, light2: C.bg,
                accent1: C.accent, accent2: 'EC9468', accent3: '5E6378', accent4: '463E78', accent5: '2E8A5E', accent6: '5A8CC8',
                hyperlink: C.accent, followedHyperlink: C.peachInk,
            },
        },
        styles: {
            ...styles,
            default: {
                ...styles.default,
                document: { ...styles.default.document, run: { ...styles.default.document.run, language: { value: lang === 'en' ? 'en-GB' : 'nl-NL' } } },
                heading1: chapterBreaks ? h1 : { ...h1, paragraph: { ...h1.paragraph, pageBreakBefore: false, spacing: { ...h1.paragraph.spacing, before: 440 } } },
            },
        },
        numbering,
        sections: [{
            properties: {
                page: {
                    size: { width: cm(21), height: cm(29.7) },
                    margin: { top: cm(2.2), bottom: cm(2), left: cm(2.2), right: cm(2.2), header: cm(0.9), footer: cm(0.9) },
                },
            },
            headers: { default: makeHeader() },
            footers: { default: makeFooter(lang) },
            children,
        }],
    });
}

/** Writes the document as .docx; with `dotx` also as a Word template (.dotx) next to it. */
export async function writeDocx(doc, outPath, { dotx = false } = {}) {
    const buf = await Packer.toBuffer(doc);
    await writeFile(outPath, buf);
    if (!dotx) return;
    // Same package with the Word template content type, so File > New from it leaves the original untouched.
    const zip = await JSZip.loadAsync(buf);
    const types = await zip.file('[Content_Types].xml').async('string');
    zip.file('[Content_Types].xml', types.replace('wordprocessingml.document.main+xml', 'wordprocessingml.template.main+xml'));
    await writeFile(outPath.replace(/\.docx$/, '.dotx'), await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
}
