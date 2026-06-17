# World Cup Atlas

Create printable FIFA World Cup participant maps with draggable labels, leader lines, flags, and multilingual country names.

The tuned Letter template targets the **2026 FIFA World Cup**, and historical editions can be generated automatically from public match data. The generator supports one or two label languages from the bundled Unicode CLDR territory-name registry.

- `zh` for Chinese
- `en` for English
- `es` for Spanish
- `fr`, `de`, `ja`, `ko`, `pt-BR`, `ar`, and other CLDR locales
- default: `zh,en`

## Features

- Letter-size printable world map.
- Highlighted participating teams by confederation/host category.
- Draggable label editor in the browser.
- Leader lines update live while labels are moved.
- Label positions are saved locally in the browser.
- Export/print from the editor.
- Optional FIFA official team-page cache for 2026 list validation.
- Historical team lists from [`openfootball/worldcup.json`](https://github.com/openfootball/worldcup.json).
- Bundled country and territory names for 675 CLDR locales.

## Ready-to-Print Download

If you only want the hand-adjusted 2026 Chinese/English Letter map, download:

- [2026 FIFA World Cup Letter SVG, Chinese/English](examples/worldcup_2026_map_Letter_2026_zh-en.svg)

Open the SVG in a browser and print it with Letter, landscape, fit-to-page settings. You do not need to clone the repository or run the generator for this ready-made version.

## Requirements

- Node.js 20 or newer.
- npm.
- Google Chrome is recommended for PDF/PNG export.

## Install

```bash
npm install
```

## Data Sources

### 2026 Official FIFA Validation

The generator can cache the team list from the official FIFA teams page:

```bash
npm run fetch:fifa
```

For 2026 this reads:

```text
https://www.fifa.com/en/tournaments/mens/worldcup/canadamexicousa2026/teams
```

The cache is written to:

```text
data/official/fifa-2026-teams.json
```

The 2026 layout template contains hand-tuned label positions, multilingual names, flags, and map matching metadata. During `npm run build`, the cached FIFA list is compared with the local template so mismatches can be reviewed.

### Territory Names and Languages

Country and territory names are stored in:

```text
data/territories/territory-names.json
```

This generated file combines:

- Unicode CLDR territory display names from [`cldr-json`](https://github.com/unicode-org/cldr-json).
- ISO codes, flags, and coordinates from [`world-countries`](https://github.com/mledoze/countries).
- A small football-specific historical team table for entities such as Czechoslovakia, Yugoslavia, Soviet Union, West Germany, East Germany, Dutch East Indies, Zaire, Serbia and Montenegro, England, Scotland, Wales, and Northern Ireland.

The file is committed so normal map generation works offline after cloning. To refresh it after dependency updates:

```bash
npm run build:territories
```

### Historical Editions

For previous FIFA World Cup years, the generator downloads and caches:

```text
https://raw.githubusercontent.com/openfootball/worldcup.json/master/<year>/worldcup.json
```

The cache is written to:

```text
data/openfootball/<year>.json
```

The historical pipeline extracts teams from group-stage matches, maps them to local country or historical football-team metadata, and creates an automatic starting layout. You can then use the draggable Letter editor to fine-tune label placement before printing.

## Build

Generate the default 2026 Chinese/English map:

```bash
npm run build
```

Equivalent explicit command:

```bash
node scripts/build-map.mjs --year 2026 --languages zh,en
```

Single-language examples:

```bash
node scripts/build-map.mjs --year 2026 --languages en
node scripts/build-map.mjs --year 2026 --languages zh
```

Historical Spanish/English example:

```bash
node scripts/build-map.mjs --year 2022 --languages es,en
```

Other language examples:

```bash
node scripts/build-map.mjs --year 2018 --languages fr,ja
node scripts/build-map.mjs --year 1990 --languages de,en
```

Generated files are written to `dist/`, including:

- `letter.html` - draggable Letter-size editor.
- `worldcup_<year>_map_Letter.svg` - static Letter SVG.
- `worldcup_<year>_map.svg` - larger poster SVG.
- `index.html` - larger poster preview.
- `letter_export.html` - Letter SVG export page.

## Use the Draggable Editor

After building, serve `dist/` locally:

```bash
python3 -m http.server 8127 --directory dist
```

Open:

```text
http://127.0.0.1:8127/letter.html
```

Then:

1. Drag any label box to adjust its position.
2. The leader line updates automatically.
3. Positions are saved in your browser.
4. Use **Print** to print the map.
5. Use **Download SVG** to save the customized SVG.
6. Use **Reset** to restore the default label layout.

## Printing

Use these print settings:

- Paper: Letter
- Orientation: Landscape
- Scaling: Fit to page

The toolbar is hidden automatically in print mode.

The Letter template removes the side group roster used in the larger poster version and gives the map itself more space. This keeps one- or two-language labels readable on normal home-printer paper.

## Roadmap

- Add hand-tuned label templates for more FIFA World Cup years.
- Add a locale picker in the browser editor.
- Add a first-run setup flow for choosing year and languages in the browser.
- Add built-in PDF export from the edited SVG.
- Add automated label-overlap checks.

## Notes

FIFA team data is fetched from the public official FIFA website for 2026 validation. Historical participants come from the community-maintained openfootball JSON data. Country and territory names come from Unicode CLDR. The 2026 template still keeps hand-tuned label placement for print quality.

England and Scotland are labeled as separate FIFA participants. Names such as Curaçao, Haiti, Cabo Verde, and Congo DR follow FIFA participant naming where applicable.
