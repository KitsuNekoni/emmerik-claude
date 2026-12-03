---
title: Voorbeeld van een document
subtitle: Dit bestand gebruikt elke Markdown-functie die md2docx ondersteunt, en dient ook als test.
eyebrow: Voorbeeld
date: vandaag
version: 1.0
for: Iedereen die een document wil maken
---

# Inleiding

Een gewone alinea met **vet**, *cursief*, ~~doorgehaald~~, `inline code` en een [link naar vanemmerik.net](https://www.vanemmerik.net/).
Een tweede regel in dezelfde alinea.

## Lijsten

- Eerste punt
- Tweede punt met een geneste lijst:
  - Genest punt
  - Nog een genest punt
- Derde punt

1. Eerste stap
2. Tweede stap
3. Derde stap

Een tweede genummerde lijst begint opnieuw bij 1:

1. Opnieuw één
2. Opnieuw twee

- [x] Afgeronde taak
- [ ] Open taak

### Citaat en callouts

> Een citaat dat opvalt, met de accentlijn ernaast.

> [!NOTE]
> Een notitie in het perzik-accent van de site.

> [!WARNING]
> Een waarschuwing, ook met **opmaak**.

# Overzicht

| Onderdeel | Omschrijving | Kosten |
|---|---|---:|
| Ontwerp | Huisstijl en sjabloon | € 0 |
| Converter | Markdown naar Word | € 0 |
| Skill | Claude gebruikt het sjabloon | € 0 |

Tabel 1. Een bijschrift direct onder de tabel.

```bash
node scripts/md2docx.mjs document.md
```

![Logo](plugins/emmerik/skills/word-document/assets/logo.png)

Figuur 1. Het logo van vanemmerik.net.

---

Na een `---` begint een nieuwe pagina.
