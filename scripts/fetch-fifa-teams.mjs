import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

function parseArgs(argv) {
  const args = { year: "2026" };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--year") args.year = argv[++i];
    if (arg.startsWith("--year=")) args.year = arg.slice("--year=".length);
  }
  return args;
}

function tournamentPath(year) {
  if (String(year) === "2026") return "canadamexicousa2026";
  throw new Error(`No FIFA tournament path configured for ${year}.`);
}

function titleCaseSlug(slug) {
  const special = new Map([
    ["ir-iran", "IR Iran"],
    ["korea-republic", "Korea Republic"],
    ["cote-divoire", "Côte d'Ivoire"],
    ["curaao", "Curaçao"],
    ["curacao", "Curaçao"],
    ["cabo-verde", "Cabo Verde"],
    ["congo-dr", "Congo DR"],
    ["dr-congo", "Congo DR"],
    ["usa", "United States"],
  ]);
  if (special.has(slug)) return special.get(slug);
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function extractTeams(html, year) {
  const pathPart = tournamentPath(year);
  const regex = new RegExp(
    `/en/tournaments/mens/worldcup/${pathPart}/teams/([^"'?#<>/]+)`,
    "g",
  );
  const slugs = new Set();
  for (const match of html.matchAll(regex)) slugs.add(match[1]);
  return Array.from(slugs)
    .sort((a, b) => titleCaseSlug(a).localeCompare(titleCaseSlug(b)))
    .map((slug) => ({ slug, name: titleCaseSlug(slug) }));
}

const officialFallbacks = {
  2026: [
    "Algeria",
    "Argentina",
    "Australia",
    "Austria",
    "Belgium",
    "Bosnia and Herzegovina",
    "Brazil",
    "Cabo Verde",
    "Canada",
    "Colombia",
    "Congo DR",
    "Côte d'Ivoire",
    "Curaçao",
    "Czechia",
    "Ecuador",
    "Egypt",
    "England",
    "France",
    "Germany",
    "Ghana",
    "Haiti",
    "IR Iran",
    "Iraq",
    "Japan",
    "Jordan",
    "Korea Republic",
    "Mexico",
    "Morocco",
    "Netherlands",
    "New Zealand",
    "Norway",
    "Panama",
    "Paraguay",
    "Portugal",
    "Qatar",
    "Saudi Arabia",
    "Scotland",
    "Senegal",
    "South Africa",
    "Spain",
    "Sweden",
    "Switzerland",
    "Tunisia",
    "Türkiye",
    "Uruguay",
    "United States",
    "Uzbekistan",
    "Croatia",
  ].sort((a, b) => a.localeCompare(b)),
};

const { year } = parseArgs(process.argv.slice(2));
const sourceUrl = `https://www.fifa.com/en/tournaments/mens/worldcup/${tournamentPath(year)}/teams`;
const outDir = path.join(root, "data", "official");
const outPath = path.join(outDir, `fifa-${year}-teams.json`);

fs.mkdirSync(outDir, { recursive: true });

const response = await fetch(sourceUrl, {
  headers: {
    "user-agent": "world-cup-atlas/1.0 (+https://github.com/)",
  },
});

if (!response.ok) {
  throw new Error(`FIFA request failed: ${response.status} ${response.statusText}`);
}

const html = await response.text();
let teams = extractTeams(html, year);
let sourceMode = "fifa-page-links";

if (teams.length === 0) {
  const fallback = officialFallbacks[Number(year)];
  if (!fallback) throw new Error("Could not find team links on the FIFA teams page.");
  console.warn("Could not find team links in FIFA HTML; using the bundled 2026 official-list fallback.");
  teams = fallback.map((name) => ({
    slug: name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, ""),
    name,
  }));
  sourceMode = "bundled-official-fallback";
}

const payload = {
  year: Number(year),
  sourceUrl,
  sourceMode,
  fetchedAt: new Date().toISOString(),
  teams,
};

fs.writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`);
console.log(`Wrote ${outPath}`);
console.log(`Found ${teams.length} teams from FIFA.`);
