// Builds the Word base template in the vanemmerik.net house style (styles live in template.mjs),
// with placeholder content that shows every style.
// Run by scripts/build.sh. Writes vanemmerik-template.docx and .dotx (same document, Word template content type)
// into the skill's assets/, for anyone who wants to start from the empty template in Word.
import path from 'node:path';
import { Paragraph, TextRun } from 'docx';
import { C, makeDocument, metaTable, p, styledTable, writeDocx } from './template.mjs';
import { ASSETS } from './paths.mjs';


const lorem = 'Dit is voorbeeldtekst in de standaardstijl. Vervang deze alinea door je eigen inhoud; de opmaak (lettertype, regelafstand en kleuren) volgt automatisch de huisstijl van vanemmerik.net.';
const item = (text, reference) => new Paragraph({ style: 'ListParagraph', numbering: { reference, level: 0 }, children: [new TextRun(text)] });

const body = [
    p('Documenttype', 'Eyebrow'),
    p('Titel van het document', 'Title'),
    p('Een korte inleiding of ondertitel van één of twee regels die vertelt waar dit document over gaat.', 'Subtitle'),
    metaTable([['Auteur', 'Mitchel van Emmerik'], ['Datum', '[datum]'], ['Versie', '1.0'], ['Voor', '[ontvanger]']]),
    p('1. Inleiding', 'Heading1'),
    p(lorem, 'Normal'),
    p(lorem, 'Normal'),
    p('1.1 Subkop', 'Heading2'),
    p('Een opsomming:', 'Normal'),
    ...['Eerste punt van de lijst', 'Tweede punt met iets meer tekst zodat je ziet hoe een regel doorloopt naar de volgende regel', 'Derde punt'].map((t) => item(t, 'bullets')),
    p('Stappen in volgorde:', 'Normal'),
    ...['Eerste stap', 'Tweede stap', 'Derde stap'].map((t) => item(t, 'steps')),
    p('Kleinere kop', 'Heading3'),
    p(lorem, 'Normal'),
    p('Een citaat of uitspraak die je wilt laten opvallen, in de accentkleur met een lijn ernaast.', 'Quote'),
    p([new TextRun({ text: 'Let op: ', bold: true, color: C.peachInk }), new TextRun('een opvallende notitie of tip, in het perzik-accent van de site.')], 'Callout'),
    p('2. Overzicht', 'Heading1'),
    styledTable([
        ['Onderdeel', 'Omschrijving', 'Status'],
        ['Onderdeel A', 'Korte omschrijving van dit onderdeel.', 'Gereed'],
        ['Onderdeel B', 'Korte omschrijving van dit onderdeel.', 'In uitvoering'],
        ['Onderdeel C', 'Korte omschrijving van dit onderdeel.', 'Gepland'],
    ], { widths: [5.2, 7.2, 4.2] }),
    p('Tabel 1. Bijschrift bij de tabel.', 'Caption'),
    p('docker compose up -d --build', 'Code'),
    p(lorem, 'Normal'),
];

const doc = makeDocument(body, { title: 'Titel van het document', description: 'Basissjabloon in de huisstijl van vanemmerik.net' });
await writeDocx(doc, path.join(ASSETS, 'vanemmerik-template.docx'), { dotx: true });
console.log('Wrote vanemmerik-template.docx and .dotx');
