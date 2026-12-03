// Where the fonts and images live. Bundled, this code runs from <skill>/scripts/ and the assets sit in
// <skill>/assets/; from src/ during development they are in the skill folder inside plugins/.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '..');
export const ASSETS = [
    path.join(here, '../assets'),
    path.join(here, '../plugins/emmerik/skills/word-document/assets'),
].find((dir) => existsSync(path.join(dir, 'Geist-Regular.ttf')));
if (!ASSETS) throw new Error(`Cannot find the assets folder (fonts, logo) next to ${here}`);
