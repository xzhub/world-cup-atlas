import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import countries from "world-countries";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const cldrMain = path.join(root, "node_modules", "cldr-localenames-full", "main");
const outDir = path.join(root, "data", "territories");
const outPath = path.join(outDir, "territory-names.json");

const countryByIso2 = new Map(countries.map((country) => [country.cca2, country]));
const locales = fs
  .readdirSync(cldrMain)
  .filter((locale) => fs.existsSync(path.join(cldrMain, locale, "territories.json")))
  .sort((a, b) => a.localeCompare(b));

function normalizeName(name) {
  return String(name)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af\u0600-\u06ff\u0400-\u04ff]+/g, " ")
    .trim();
}

function addUnique(list, value) {
  if (!value) return;
  if (!list.includes(value)) list.push(value);
}

const byIso2 = new Map();
for (const country of countries) {
  byIso2.set(country.cca2, {
    iso2: country.cca2,
    iso3: country.cca3,
    numeric: country.ccn3 || null,
    fifa: country.cioc || country.cca3,
    flag: country.flag || "",
    lat: country.latlng?.[0] ?? null,
    lon: country.latlng?.[1] ?? null,
    region: country.region || null,
    subregion: country.subregion || null,
    names: {},
    aliases: [
      country.name?.common,
      country.name?.official,
      country.cca2,
      country.cca3,
      country.cioc,
      ...(country.altSpellings || []),
    ].filter(Boolean),
  });
}

for (const locale of locales) {
  const filePath = path.join(cldrMain, locale, "territories.json");
  const json = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const territories = json.main?.[locale]?.localeDisplayNames?.territories || {};
  for (const [rawCode, name] of Object.entries(territories)) {
    const [code, altPart] = rawCode.split("-alt-");
    if (!/^[A-Z]{2}$/.test(code)) continue;
    if (!byIso2.has(code)) {
      byIso2.set(code, {
        iso2: code,
        iso3: null,
        numeric: null,
        fifa: null,
        flag: "",
        lat: null,
        lon: null,
        region: null,
        subregion: null,
        names: {},
        aliases: [code],
      });
    }
    const entry = byIso2.get(code);
    if (altPart) {
      addUnique(entry.aliases, name);
    } else {
      entry.names[locale] = name;
      addUnique(entry.aliases, name);
    }
  }
}

for (const entry of byIso2.values()) {
  entry.aliases = [...new Set(entry.aliases.filter(Boolean))]
    .sort((a, b) => normalizeName(a).localeCompare(normalizeName(b)));
}

const territoriesByKey = {};
for (const entry of [...byIso2.values()].sort((a, b) => {
  const aKey = a.iso3 || a.iso2;
  const bKey = b.iso3 || b.iso2;
  return aKey.localeCompare(bKey);
})) {
  territoriesByKey[entry.iso3 || entry.iso2] = entry;
}

const languageNames = {};
const englishLanguagesPath = path.join(cldrMain, "en", "languages.json");
const englishLanguages = JSON.parse(fs.readFileSync(englishLanguagesPath, "utf8")).main.en.localeDisplayNames.languages;
for (const locale of locales) {
  const base = locale.split("-")[0];
  languageNames[locale] = englishLanguages[locale] || englishLanguages[base] || locale;
}

const payload = {
  generatedAt: new Date().toISOString(),
  sources: [
    {
      name: "Unicode CLDR localenames",
      package: "cldr-localenames-full",
      version: "48.2.0",
      url: "https://github.com/unicode-org/cldr-json",
    },
    {
      name: "world-countries",
      package: "world-countries",
      version: "5.1.0",
      url: "https://github.com/mledoze/countries",
    },
  ],
  localeCount: locales.length,
  locales,
  languageNames,
  territories: territoriesByKey,
};

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outPath, `${JSON.stringify(payload)}\n`);
console.log(`Wrote ${outPath}`);
console.log(`Locales: ${locales.length}`);
console.log(`Territories: ${Object.keys(territoriesByKey).length}`);
