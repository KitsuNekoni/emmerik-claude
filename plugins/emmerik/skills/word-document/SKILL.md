---
name: word-document
description: Make a Word document (.docx) in Mitchel van Emmerik's vanemmerik.net house style (logo, name, Geist font, site colours). Use whenever Mitchel asks for a document, Word file, .docx, report, memo, note, proposal, quote, letter, manual or plan to hand to someone (Dutch - document, Word-bestand, rapport, memo, notitie, offerte, voorstel, brief, handleiding, plan). Use this skill instead of any generic docx skill. Write the content as Markdown and convert it with this skill's bundled script; never build the .docx another way.
---

# Word document in the vanemmerik.net style

Every Word document for Mitchel uses his house style. Write Markdown, convert it with the script in this skill, deliver the .docx. Do not build a .docx any other way (python-docx, pandoc, docx-js by hand, a generic docx skill, a docs connector) unless he asks for that.

The script is self-contained: Node 18 or newer, no `npm install`, no network. Run it with the path of this skill's folder (the base directory given when the skill loads):

```bash
node <skill folder>/scripts/md2docx.mjs <input.md> [output.docx]
```

Without an output path the .docx lands next to the .md with the same name. It prints the output path, and a warning for each image it skipped.

## Steps

1. **Where**:
   - In Claude Code: the folder Mitchel names. Otherwise `docs/` in the current project if it exists, else the project root. If there is no project, use the scratchpad.
   - On claude.ai: write the .md in the working directory and the .docx to the outputs folder (`/mnt/user-data/outputs/`), so Mitchel can download it.
   - Use a short kebab-case file name. Keep the .md next to the .docx where possible, so he can edit and convert again.
2. **Write the Markdown** with front matter (see below), in the language of the request.
3. **Convert** with the script and check that it printed the output path and no unexpected warnings.
4. **Deliver** the .docx: in Claude Code with SendUserFile (`display: "attach"`), on claude.ai as a file link. Say in one line where the .md is.

To change a document later: edit the .md and convert again. Do not edit the .docx itself.

## Front matter

```markdown
---
title: Title of the document
subtitle: One or two lines on what it is about
eyebrow: Document type (Offerte, Rapport, Memo …)
date: today            # or a date as text; "today"/"vandaag" fills in today's date
version: 1.0
for: Recipient or audience
lang: nl               # nl (default) or en: labels, footer, spell check
pagebreaks: false      # only for short documents: chapters do not start on a new page
---
```

All fields are optional. `author` defaults to Mitchel van Emmerik. With a title, page 1 shows the title block: eyebrow, title, subtitle and a row with author, date, version, for. Without front matter, a leading `# Title` becomes the title.

## Structure

- **Chapters** (Heading 1) each start on a new page. The highest heading level after the title becomes Heading 1, so `#` and `##` both work for chapters. Use Heading 2 and 3 inside a chapter.
- **Short documents** (memo, letter, note of one or two pages): set `pagebreaks: false`, or the document gets a nearly empty page per chapter.
- Do not add a table of contents, cover image, or your own colours or fonts. The template handles the layout.

## Supported Markdown

| Markdown | Result |
|---|---|
| `**bold**`, `*italic*`, `~~strike~~`, `` `code` ``, `[link](url)` | inline formatting; links in the accent colour |
| `-` and `1.` lists, nested up to 3 levels; `- [ ]` / `- [x]` | bullets and numbers in the accent colour; each numbered list restarts at 1; checkboxes |
| `> text` | quote with an accent line |
| `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]` | peach callout with a bold label |
| fenced code block | grey code block in Geist Mono |
| table (with `:---:` / `---:` alignment) | house-style table; column widths follow the content |
| paragraph starting with `Tabel`, `Table`, `Figuur`, `Figure` + number or colon | small grey caption |
| `![alt](relative/path.png)` on its own line | centred image, at most the text width |
| `---` | page break |

Images: **PNG, JPEG, GIF and BMP** only, from a local path relative to the .md. SVG, WebP and remote images are skipped (the alt text shows instead), so convert those to PNG first. Inline HTML is dropped.

## Empty template

`assets/vanemmerik-template.docx` (and `.dotx`) is the empty template with sample text in every style, for when Mitchel wants to write in Word himself. Give him that file; do not convert anything.
