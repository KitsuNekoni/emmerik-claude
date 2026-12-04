# emmerik-claude

Personal Claude skills of [Mitchel van Emmerik](https://www.vanemmerik.net), packaged as a Claude Code plugin marketplace and as uploadable skills for claude.ai.

## Skills

### `word-document`

Writes Word documents (.docx) in the vanemmerik.net house style: logo and name in the header, a pastel band along the top, Geist embedded, the site's colours as Word theme and styles, page numbers in the footer, and every chapter on a new page.

Claude writes the content as Markdown, runs a humanize pass over the prose (the `humanizer` skill when it is installed, otherwise a built-in checklist), and converts it with a bundled script. Ask for "a memo / report / quote / letter as a Word document" and the skill takes over. You can also run the converter yourself:

```bash
node plugins/emmerik/skills/word-document/scripts/md2docx.mjs document.md [document.docx]
```

The script is one self-contained file: Node 18 or newer, no `npm install`, no network. [`example.md`](example.md) uses every supported feature; the full list of front matter fields and Markdown is in the skill's [`SKILL.md`](plugins/emmerik/skills/word-document/SKILL.md).

The empty template with sample text in every style is in [`assets/vanemmerik-template.docx`](plugins/emmerik/skills/word-document/assets/vanemmerik-template.docx) (and `.dotx`).

## Install

**Claude Code** (any computer, also cloud sessions):

```
/plugin marketplace add KitsuNekoni/emmerik-claude
/plugin install emmerik@emmerik-claude
```

Update later with `/plugin marketplace update emmerik-claude`.

**claude.ai** (web, desktop and mobile chats): download `word-document.zip` (the skill, `SKILL.md` at the root) or `emmerik-plugin.zip` (the whole plugin) from the [latest release](https://github.com/KitsuNekoni/emmerik-claude/releases/latest) and upload it under Settings → Capabilities → Skills. Code execution must be on.

## Develop

Sources are in `src/`; everything in the skill folder except `SKILL.md` and the fonts is generated.

| File | Purpose |
|---|---|
| `src/template.mjs` | the house style: fonts, colours, styles, numbering, header, footer, table helpers |
| `src/md2docx.mjs` | Markdown → docx (marked lexer → docx elements) |
| `src/imagesize.mjs` | image dimensions from file headers, so no image library is needed at runtime |
| `src/paths.mjs` | finds `assets/` both from `src/` and from the bundled `scripts/` |
| `src/render-assets.mjs` | renders `assets-src/favicon.svg` and the pastel band to PNG (the only use of `sharp`) |
| `src/build-template.mjs` | the empty template in `assets/` |
| `src/zip-skill.mjs` | `dist/word-document.zip` and `dist/emmerik-plugin.zip` for claude.ai |

```bash
npm run build     # = scripts/build.sh: npm ci, render assets, bundle with esbuild, build template, zip
```

Release a change: bump `version` in `plugins/emmerik/.claude-plugin/plugin.json`, run the build, commit (including the bundled `scripts/md2docx.mjs`), push, and attach both zips in `dist/` to a new GitHub release.

## Licences

Geist and Geist Mono are © Vercel, under the SIL Open Font License ([`OFL-Geist.txt`](plugins/emmerik/skills/word-document/assets/OFL-Geist.txt)). The bundled converter includes [docx](https://github.com/dolanmiu/docx) and [marked](https://github.com/markedjs/marked), both MIT. The logo is Mitchel van Emmerik's.
