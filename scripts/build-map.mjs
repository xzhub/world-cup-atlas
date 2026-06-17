import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  geoEqualEarth,
  geoGraticule10,
  geoPath,
} from "d3-geo";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const dataPath = path.join(root, "data", "ne_50m_admin_0_map_units.geojson");
const territoryNamesPath = path.join(root, "data", "territories", "territory-names.json");
const distDir = path.join(root, "dist");
fs.mkdirSync(distDir, { recursive: true });

function parseArgs(argv) {
  const args = {
    year: "2026",
    languages: ["zh", "en"],
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--year") args.year = argv[++i];
    else if (arg.startsWith("--year=")) args.year = arg.slice("--year=".length);
    else if (arg === "--languages") args.languages = argv[++i].split(",");
    else if (arg.startsWith("--languages=")) args.languages = arg.slice("--languages=".length).split(",");
  }
  args.languages = args.languages.map((lang) => lang.trim()).filter(Boolean);
  return args;
}

if (!fs.existsSync(territoryNamesPath)) {
  throw new Error(`Missing ${territoryNamesPath}. Run "npm run build:territories" first.`);
}

const territoryNames = JSON.parse(fs.readFileSync(territoryNamesPath, "utf8"));

function resolveLanguage(language) {
  if (territoryNames.locales.includes(language)) return language;
  const base = language.split("-")[0];
  if (territoryNames.locales.includes(base)) return base;
  return null;
}

const options = parseArgs(process.argv.slice(2));
if (options.languages.length < 1 || options.languages.length > 2) {
  throw new Error("--languages must contain one or two comma-separated language codes.");
}
options.languages = options.languages.map((language) => {
  const resolved = resolveLanguage(language);
  if (!resolved) {
    throw new Error(`Unsupported language "${language}". Use one of the ${territoryNames.localeCount} CLDR locales in data/territories/territory-names.json.`);
  }
  return resolved;
});

const languageDescription = options.languages.map((language) => territoryNames.languageNames[language] || language).join(" and ");
const outputStem = `worldcup_${options.year}_map`;
const letterOutputStem = `worldcup_${options.year}_map_Letter`;
const titleText = options.languages.includes("zh")
  ? `${options.year} FIFA 世界杯参赛国家/地区世界地图`
  : `${options.year} FIFA World Cup Participant Map`;
const subtitleStatus = options.year === "2026" ? "checked 2026-06-16" : "historical data from openfootball/worldcup.json";

const world = JSON.parse(fs.readFileSync(dataPath, "utf8"));

const W = 4200;
const H = 2970;
const mapBox = { x: 110, y: 410, w: 2830, h: 1760 };
const panel = { x: 3010, y: 365, w: 1060, h: 2265 };

const confeds = {
  HOST: {
    color: "#f0b33f",
    names: { zh: "东道主", en: "Host", es: "Anfitrión", fr: "Hôte", de: "Gastgeber", ja: "開催国" },
  },
  AFC: {
    color: "#1c9a9c",
    names: { zh: "亚洲区", en: "Asia", es: "Asia", fr: "Asie", de: "Asien", ja: "アジア" },
  },
  UEFA: {
    color: "#4a69c8",
    names: { zh: "欧洲区", en: "Europe", es: "Europa", fr: "Europe", de: "Europa", ja: "ヨーロッパ" },
  },
  CONMEBOL: {
    color: "#d65b45",
    names: { zh: "南美洲区", en: "South America", es: "Sudamérica", fr: "Amérique du Sud", de: "Südamerika", ja: "南米" },
  },
  CAF: {
    color: "#41a85f",
    names: { zh: "非洲区", en: "Africa", es: "África", fr: "Afrique", de: "Afrika", ja: "アフリカ" },
  },
  CONCACAF: {
    color: "#8d5bc2",
    names: { zh: "中北美及加勒比海区", en: "N/C America & Caribbean", es: "N/C América y Caribe", fr: "N/C Amérique et Caraïbes", de: "N/M Amerika und Karibik", ja: "北中米カリブ" },
  },
  OFC: {
    color: "#2b87c8",
    names: { zh: "大洋洲区", en: "Oceania", es: "Oceanía", fr: "Océanie", de: "Ozeanien", ja: "オセアニア" },
  },
};

const primaryLanguage = options.languages[0];

function localizedValue(names, language = primaryLanguage) {
  if (names[language]) return names[language];
  const base = language.split("-")[0];
  return names[base] || names.en;
}

function confedName(key) {
  return localizedValue(confeds[key].names);
}

const panelNoteText = localizedValue({
  zh: "按世界杯小组排列，颜色表示所属洲/东道主。",
  en: "Grouped by World Cup group; colors show confederation or host status.",
  es: "Ordenado por grupo; los colores indican confederación o país anfitrión.",
  fr: "Classé par groupe; les couleurs indiquent la confédération ou le pays hôte.",
  de: "Nach Gruppen sortiert; Farben zeigen Konföderation oder Gastgeberstatus.",
  ja: "グループ順。色は連盟または開催国を示します。",
});

const flags = {
  ARG: "🇦🇷",
  AUS: "🇦🇺",
  AUT: "🇦🇹",
  BEL: "🇧🇪",
  BIH: "🇧🇦",
  BRA: "🇧🇷",
  CAN: "🇨🇦",
  CHE: "🇨🇭",
  CIV: "🇨🇮",
  CMR: "🇨🇲",
  COD: "🇨🇩",
  COL: "🇨🇴",
  CPV: "🇨🇻",
  CRI: "🇨🇷",
  CUW: "🇨🇼",
  CZE: "🇨🇿",
  DEU: "🇩🇪",
  DNK: "🇩🇰",
  DZA: "🇩🇿",
  ECU: "🇪🇨",
  EGY: "🇪🇬",
  England: "\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}",
  ESP: "🇪🇸",
  FRA: "🇫🇷",
  GHA: "🇬🇭",
  HRV: "🇭🇷",
  HTI: "🇭🇹",
  IRN: "🇮🇷",
  IRQ: "🇮🇶",
  JOR: "🇯🇴",
  JPN: "🇯🇵",
  KOR: "🇰🇷",
  MAR: "🇲🇦",
  MEX: "🇲🇽",
  NLD: "🇳🇱",
  NOR: "🇳🇴",
  NZL: "🇳🇿",
  PAN: "🇵🇦",
  POL: "🇵🇱",
  PRT: "🇵🇹",
  PRY: "🇵🇾",
  QAT: "🇶🇦",
  SAU: "🇸🇦",
  Scotland: "\u{1F3F4}\u{E0067}\u{E0062}\u{E0073}\u{E0063}\u{E0074}\u{E007F}",
  SEN: "🇸🇳",
  SRB: "🇷🇸",
  SWE: "🇸🇪",
  TUN: "🇹🇳",
  TUR: "🇹🇷",
  URY: "🇺🇾",
  USA: "🇺🇸",
  UZB: "🇺🇿",
  Wales: "\u{1F3F4}\u{E0067}\u{E0062}\u{E0077}\u{E006C}\u{E0073}\u{E007F}",
  ZAF: "🇿🇦",
};

const uefaAccents = {
  AUT: "#ef3340",
  BEL: "#d9a500",
  BIH: "#008fd3",
  CHE: "#d52b1e",
  CZE: "#11457e",
  DEU: "#111111",
  DNK: "#c8102e",
  England: "#c8102e",
  ESP: "#c60b1e",
  FRA: "#0055a4",
  HRV: "#171796",
  NLD: "#ff7f00",
  NOR: "#ba0c2f",
  POL: "#dc143c",
  PRT: "#006b3f",
  Scotland: "#0065bd",
  SRB: "#0c4076",
  SWE: "#006aa7",
  TUR: "#e30a17",
  Wales: "#00a650",
};

const letterLineAccents = {
  AUS: "#1c7ed6",
  IRN: "#c92a2a",
  IRQ: "#6741d9",
  JOR: "#2f9e44",
  JPN: "#e64980",
  KOR: "#364fc7",
  QAT: "#9c36b5",
  SAU: "#087f5b",
  UZB: "#0b7285",
  ARG: "#8e44ad",
  BRA: "#0b7285",
  CMR: "#7950f2",
  COL: "#6f42c1",
  CRI: "#0b7285",
  ECU: "#2f9e44",
  PRY: "#111111",
  URY: "#1c7ed6",
  CIV: "#7950f2",
  COD: "#1864ab",
  DZA: "#1971c2",
  EGY: "#862e9c",
  GHA: "#5c940d",
  MAR: "#c2255c",
  SEN: "#f08c00",
  TUN: "#364fc7",
  ZAF: "#0b7285",
};

function labelColor(team) {
  return letterLineAccents[team.key] || uefaAccents[team.key] || confeds[team.confed].color;
}

const template2026Teams = [
  { group: "A", zh: "墨西哥", en: "Mexico", key: "MEX", confed: "HOST", lon: -102, lat: 23, label: [560, 1080] },
  { group: "A", zh: "南非", en: "South Africa", key: "ZAF", confed: "CAF", lon: 24, lat: -29, label: [1775, 1900] },
  { group: "A", zh: "韩国", en: "Korea Republic", key: "KOR", confed: "AFC", lon: 127.8, lat: 36.4, label: [2625, 845] },
  { group: "A", zh: "捷克", en: "Czechia", key: "CZE", confed: "UEFA", lon: 15.3, lat: 49.8, label: [1960, 610] },

  { group: "B", zh: "加拿大", en: "Canada", key: "CAN", confed: "HOST", lon: -106, lat: 57, label: [365, 610] },
  { group: "B", zh: "瑞士", en: "Switzerland", key: "CHE", confed: "UEFA", lon: 8.2, lat: 46.8, label: [1790, 690] },
  { group: "B", zh: "卡塔尔", en: "Qatar", key: "QAT", confed: "AFC", lon: 51.2, lat: 25.3, label: [2085, 1168] },
  { group: "B", zh: "波黑", en: "Bosnia and Herzegovina", key: "BIH", confed: "UEFA", lon: 17.8, lat: 44.2, label: [2035, 795] },

  { group: "C", zh: "巴西", en: "Brazil", key: "BRA", confed: "CONMEBOL", lon: -52, lat: -10, label: [1125, 1535] },
  { group: "C", zh: "摩洛哥", en: "Morocco", key: "MAR", confed: "CAF", lon: -6, lat: 32, label: [1310, 1020] },
  { group: "C", zh: "海地", en: "Haiti", key: "HTI", confed: "CONCACAF", lon: -72.3, lat: 19, label: [1020, 1045] },
  { group: "C", zh: "苏格兰", en: "Scotland", key: "Scotland", confed: "UEFA", lon: -4.2, lat: 56.8, label: [1490, 480] },

  { group: "D", zh: "美国", en: "United States", key: "USA", confed: "HOST", lon: -98.5, lat: 39, label: [440, 850] },
  { group: "D", zh: "巴拉圭", en: "Paraguay", key: "PRY", confed: "CONMEBOL", lon: -58.4, lat: -23.4, label: [955, 1720] },
  { group: "D", zh: "澳大利亚", en: "Australia", key: "AUS", confed: "AFC", lon: 134, lat: -25, label: [2565, 1815] },
  { group: "D", zh: "土耳其", en: "Türkiye", key: "TUR", confed: "UEFA", lon: 35, lat: 39, label: [2210, 845] },

  { group: "E", zh: "德国", en: "Germany", key: "DEU", confed: "UEFA", lon: 10.5, lat: 51, label: [1795, 620] },
  { group: "E", zh: "库拉索", en: "Curaçao", key: "CUW", confed: "CONCACAF", lon: -68.98, lat: 12.17, label: [1040, 1145] },
  { group: "E", zh: "科特迪瓦", en: "Côte d'Ivoire", key: "CIV", confed: "CAF", lon: -5.6, lat: 7.6, label: [1290, 1445] },
  { group: "E", zh: "厄瓜多尔", en: "Ecuador", key: "ECU", confed: "CONMEBOL", lon: -78.3, lat: -1.4, label: [645, 1390] },

  { group: "F", zh: "荷兰", en: "Netherlands", key: "NLD", confed: "UEFA", lon: 5.3, lat: 52.2, label: [1640, 610] },
  { group: "F", zh: "日本", en: "Japan", key: "JPN", confed: "AFC", lon: 138.2, lat: 37.6, label: [2755, 935] },
  { group: "F", zh: "突尼斯", en: "Tunisia", key: "TUN", confed: "CAF", lon: 9.6, lat: 34, label: [1600, 1020] },
  { group: "F", zh: "瑞典", en: "Sweden", key: "SWE", confed: "UEFA", lon: 15, lat: 62, label: [2010, 505] },

  { group: "G", zh: "比利时", en: "Belgium", key: "BEL", confed: "UEFA", lon: 4.5, lat: 50.7, label: [1640, 680] },
  { group: "G", zh: "埃及", en: "Egypt", key: "EGY", confed: "CAF", lon: 30, lat: 27, label: [1840, 1095] },
  { group: "G", zh: "伊朗", en: "IR Iran", key: "IRN", confed: "AFC", lon: 53, lat: 32, label: [2295, 1110] },
  { group: "G", zh: "新西兰", en: "New Zealand", key: "NZL", confed: "OFC", lon: 172.5, lat: -41, label: [2815, 2050] },

  { group: "H", zh: "西班牙", en: "Spain", key: "ESP", confed: "UEFA", lon: -3.7, lat: 40.2, label: [1325, 880] },
  { group: "H", zh: "佛得角", en: "Cabo Verde", key: "CPV", confed: "CAF", lon: -23.6, lat: 15.1, label: [1060, 1210] },
  { group: "H", zh: "沙特阿拉伯", en: "Saudi Arabia", key: "SAU", confed: "AFC", lon: 45, lat: 24, label: [2155, 1280] },
  { group: "H", zh: "乌拉圭", en: "Uruguay", key: "URY", confed: "CONMEBOL", lon: -56, lat: -33, label: [1205, 1845] },

  { group: "I", zh: "法国", en: "France", key: "FRA", confed: "UEFA", lon: 2.2, lat: 46.2, label: [1460, 660] },
  { group: "I", zh: "塞内加尔", en: "Senegal", key: "SEN", confed: "CAF", lon: -14.5, lat: 14.5, label: [1220, 1320] },
  { group: "I", zh: "挪威", en: "Norway", key: "NOR", confed: "UEFA", lon: 8.5, lat: 61.5, label: [2005, 435] },
  { group: "I", zh: "伊拉克", en: "Iraq", key: "IRQ", confed: "AFC", lon: 43.7, lat: 33, label: [2150, 1130] },

  { group: "J", zh: "阿根廷", en: "Argentina", key: "ARG", confed: "CONMEBOL", lon: -64, lat: -36, label: [985, 1970] },
  { group: "J", zh: "阿尔及利亚", en: "Algeria", key: "DZA", confed: "CAF", lon: 2.6, lat: 28, label: [1460, 1130] },
  { group: "J", zh: "奥地利", en: "Austria", key: "AUT", confed: "UEFA", lon: 14.5, lat: 47.6, label: [1960, 680] },
  { group: "J", zh: "约旦", en: "Jordan", key: "JOR", confed: "AFC", lon: 36.3, lat: 31.2, label: [2020, 1230] },

  { group: "K", zh: "葡萄牙", en: "Portugal", key: "PRT", confed: "UEFA", lon: -8.1, lat: 39.6, label: [1320, 810] },
  { group: "K", zh: "乌兹别克斯坦", en: "Uzbekistan", key: "UZB", confed: "AFC", lon: 64, lat: 41, label: [2455, 1020] },
  { group: "K", zh: "哥伦比亚", en: "Colombia", key: "COL", confed: "CONMEBOL", lon: -74, lat: 4.5, label: [835, 1300] },
  { group: "K", zh: "刚果民主共和国", en: "Congo DR", key: "COD", confed: "CAF", lon: 23.7, lat: -2.9, label: [1715, 1560] },

  { group: "L", zh: "英格兰", en: "England", key: "England", confed: "UEFA", lon: -1.4, lat: 52.6, label: [1490, 545] },
  { group: "L", zh: "克罗地亚", en: "Croatia", key: "HRV", confed: "UEFA", lon: 16.4, lat: 45.1, label: [2035, 735] },
  { group: "L", zh: "加纳", en: "Ghana", key: "GHA", confed: "CAF", lon: -1.2, lat: 7.9, label: [1445, 1380] },
  { group: "L", zh: "巴拿马", en: "Panama", key: "PAN", confed: "CONCACAF", lon: -80.1, lat: 8.5, label: [860, 1220] },
];

const teamRegistry = new Map();

const confedOverrides = {
  ARM: "UEFA",
  AUS: "AFC",
  AZE: "UEFA",
  CYP: "UEFA",
  GEO: "UEFA",
  ISR: "UEFA",
  KAZ: "UEFA",
  NZL: "OFC",
  RUS: "UEFA",
  TUR: "UEFA",
};

function confedForTerritory(territory) {
  if (confedOverrides[territory.iso3]) return confedOverrides[territory.iso3];
  if (territory.region === "Africa") return "CAF";
  if (territory.region === "Europe") return "UEFA";
  if (territory.region === "Oceania") return "OFC";
  if (territory.region === "Asia") return "AFC";
  if (territory.region === "Americas") {
    return territory.subregion === "South America" ? "CONMEBOL" : "CONCACAF";
  }
  return "AFC";
}

function territoryForKey(key) {
  return territoryNames.territories[key] || Object.values(territoryNames.territories).find((territory) => territory.fifa === key) || null;
}

function registerTeam(meta) {
  const territory = territoryForKey(meta.key);
  const names = {
    ...(territory?.names || {}),
    ...(meta.names || {}),
  };
  if (meta.zh) names.zh = meta.zh;
  if (meta.en) names.en = meta.en;
  if (meta.es) names.es = meta.es;

  const rawAliases = [
    meta.key,
    meta.en,
    meta.zh,
    meta.es,
    ...(territory?.aliases || []),
    ...Object.values(names),
    ...(meta.aliases || []),
  ];
  const aliases = new Set(rawAliases.filter(Boolean).map(normalizeName).filter(Boolean));
  const value = {
    ...meta,
    iso2: meta.iso2 || territory?.iso2,
    iso3: meta.iso3 || territory?.iso3 || meta.key,
    flag: meta.flag || territory?.flag || flags[meta.key] || "",
    lon: meta.lon ?? territory?.lon,
    lat: meta.lat ?? territory?.lat,
    confed: meta.confed || (territory ? confedForTerritory(territory) : "AFC"),
    mapKeys: meta.mapKeys || (territory?.iso3 ? [territory.iso3] : []),
    names,
    en: names.en || meta.en || meta.key,
    zh: names.zh || meta.zh || names.en || meta.key,
    es: names.es || meta.es || names.en || meta.key,
    aliases: [...aliases],
  };
  teamRegistry.set(meta.key, value);
  for (const alias of aliases) teamRegistry.set(alias, value);
}

for (const territory of Object.values(territoryNames.territories)) {
  if (!territory.iso3 || !Number.isFinite(territory.lon) || !Number.isFinite(territory.lat)) continue;
  registerTeam({
    key: territory.iso3,
    confed: confedForTerritory(territory),
  });
}

for (const team of template2026Teams) {
  const aliases = [];
  if (team.key === "IRN") aliases.push("Iran");
  if (team.key === "KOR") aliases.push("South Korea");
  if (team.key === "USA") aliases.push("USA");
  registerTeam({
    key: team.key,
    en: team.en,
    es: team.es,
    zh: team.zh,
    confed: team.confed,
    lon: team.lon,
    lat: team.lat,
    aliases,
  });
}

[
  { key: "CMR" },
  { key: "CRI" },
  { key: "DNK" },
  { key: "POL" },
  { key: "SRB" },
  { key: "BIH", aliases: ["Bosnia-Herzegovina"] },
  { key: "England", en: "England", zh: "英格兰", names: { es: "Inglaterra", fr: "Angleterre", de: "England", pt: "Inglaterra", ja: "イングランド", ko: "잉글랜드", ar: "إنجلترا", ru: "Англия" }, confed: "UEFA", lon: -1.4, lat: 52.6 },
  { key: "Scotland", en: "Scotland", zh: "苏格兰", names: { es: "Escocia", fr: "Écosse", de: "Schottland", pt: "Escócia", ja: "スコットランド", ko: "스코틀랜드", ar: "اسكتلندا", ru: "Шотландия" }, confed: "UEFA", lon: -4.2, lat: 56.8 },
  { key: "Wales", en: "Wales", zh: "威尔士", names: { es: "Gales", fr: "Pays de Galles", de: "Wales", pt: "País de Gales", ja: "ウェールズ", ko: "웨일스", ar: "ويلز", ru: "Уэльс" }, confed: "UEFA", lon: -3.8, lat: 52.3 },
  { key: "NorthernIreland", en: "Northern Ireland", zh: "北爱尔兰", names: { es: "Irlanda del Norte", fr: "Irlande du Nord", de: "Nordirland", pt: "Irlanda do Norte", ja: "北アイルランド", ko: "북아일랜드", ar: "أيرلندا الشمالية", ru: "Северная Ирландия" }, confed: "UEFA", lon: -6.8, lat: 54.7 },
  { key: "Czechoslovakia", en: "Czechoslovakia", zh: "捷克斯洛伐克", names: { es: "Checoslovaquia", fr: "Tchécoslovaquie", de: "Tschechoslowakei", pt: "Tchecoslováquia", ja: "チェコスロバキア", ko: "체코슬로바키아", ar: "تشيكوسلوفاكيا", ru: "Чехословакия" }, confed: "UEFA", lon: 17, lat: 49, mapKeys: ["CZE", "SVK"], flag: "🇨🇿" },
  { key: "Yugoslavia", en: "Yugoslavia", zh: "南斯拉夫", names: { es: "Yugoslavia", fr: "Yougoslavie", de: "Jugoslawien", pt: "Iugoslávia", ja: "ユーゴスラビア", ko: "유고슬라비아", ar: "يوغوسلافيا", ru: "Югославия" }, confed: "UEFA", lon: 19.5, lat: 44, mapKeys: ["SRB", "HRV", "SVN", "BIH", "MNE", "MKD"], flag: "🇷🇸" },
  { key: "SovietUnion", en: "Soviet Union", zh: "苏联", names: { es: "Unión Soviética", fr: "Union soviétique", de: "Sowjetunion", pt: "União Soviética", ja: "ソビエト連邦", ko: "소련", ar: "الاتحاد السوفيتي", ru: "СССР" }, confed: "UEFA", lon: 50, lat: 55, mapKeys: ["RUS", "UKR", "BLR", "EST", "LVA", "LTU", "GEO", "ARM", "AZE", "KAZ", "UZB", "KGZ", "TJK", "TKM", "MDA"], flag: "🇷🇺" },
  { key: "WestGermany", en: "West Germany", zh: "西德", names: { es: "Alemania Occidental", fr: "Allemagne de l'Ouest", de: "Westdeutschland", pt: "Alemanha Ocidental", ja: "西ドイツ", ko: "서독", ar: "ألمانيا الغربية", ru: "Западная Германия" }, confed: "UEFA", lon: 8.3, lat: 50.7, mapKeys: ["DEU"], flag: "🇩🇪" },
  { key: "EastGermany", en: "East Germany", zh: "东德", names: { es: "Alemania Oriental", fr: "Allemagne de l'Est", de: "Ostdeutschland", pt: "Alemanha Oriental", ja: "東ドイツ", ko: "동독", ar: "ألمانيا الشرقية", ru: "Восточная Германия" }, confed: "UEFA", lon: 12.8, lat: 52, mapKeys: ["DEU"], flag: "🇩🇪" },
  { key: "DutchEastIndies", en: "Dutch East Indies", zh: "荷属东印度", names: { es: "Indias Orientales Neerlandesas", fr: "Indes orientales néerlandaises", de: "Niederländisch-Indien", pt: "Índias Orientais Neerlandesas", ja: "オランダ領東インド", ko: "네덜란드령 동인도", ar: "جزر الهند الشرقية الهولندية", ru: "Голландская Ост-Индия" }, confed: "AFC", lon: 117, lat: -2, mapKeys: ["IDN"], flag: "🇮🇩" },
  { key: "SerbiaMontenegro", en: "Serbia and Montenegro", zh: "塞尔维亚和黑山", names: { es: "Serbia y Montenegro", fr: "Serbie-et-Monténégro", de: "Serbien und Montenegro", pt: "Sérvia e Montenegro", ja: "セルビア・モンテネグロ", ko: "세르비아 몬테네그로", ar: "صربيا والجبل الأسود", ru: "Сербия и Черногория" }, confed: "UEFA", lon: 20, lat: 43.7, mapKeys: ["SRB", "MNE"], flag: "🇷🇸" },
  { key: "Zaire", en: "Zaire", zh: "扎伊尔", names: { es: "Zaire", fr: "Zaïre", de: "Zaire", pt: "Zaire", ja: "ザイール", ko: "자이르", ar: "زائير", ru: "Заир" }, confed: "CAF", lon: 23.7, lat: -2.9, mapKeys: ["COD"], flag: "🇨🇩" },
].forEach(registerTeam);

async function loadOpenfootballTeams(year) {
  const cacheDir = path.join(root, "data", "openfootball");
  const cachePath = path.join(cacheDir, `${year}.json`);
  fs.mkdirSync(cacheDir, { recursive: true });
  let data;
  if (fs.existsSync(cachePath)) {
    data = JSON.parse(fs.readFileSync(cachePath, "utf8"));
  } else {
    const url = `https://raw.githubusercontent.com/openfootball/worldcup.json/master/${year}/worldcup.json`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Could not fetch ${url}: ${response.status} ${response.statusText}`);
    data = await response.json();
    fs.writeFileSync(cachePath, `${JSON.stringify(data, null, 2)}\n`);
  }

  const groupByTeam = new Map();
  for (const match of data.matches || []) {
    if (!match.group) continue;
    const group = String(match.group).replace(/^Group\s+/i, "");
    if (match.team1 && !groupByTeam.has(match.team1)) groupByTeam.set(match.team1, group);
    if (match.team2 && !groupByTeam.has(match.team2)) groupByTeam.set(match.team2, group);
  }

  return [...groupByTeam.entries()]
    .map(([name, group]) => {
      const meta = teamRegistry.get(normalizeName(name));
      if (!meta) throw new Error(`Missing team metadata for "${name}". Add it to teamRegistry.`);
      return { ...meta, group, sourceName: name };
    })
    .sort((a, b) => a.group.localeCompare(b.group) || a.en.localeCompare(b.en));
}

function automaticLabelPosition(team, index, count) {
  const side = team.lon < -25 ? "left" : team.lon > 80 ? "right" : team.lat < -15 ? "bottom" : "middle";
  const columns = {
    left: { x: 150 + (index % 2) * 330, y0: 500, step: 95 },
    middle: { x: team.lon < 25 ? 1280 : 2150, y0: 520, step: 95 },
    right: { x: 2680, y0: 530, step: 95 },
    bottom: { x: 900 + (index % 4) * 430, y0: 1840, step: 95 },
  };
  const bucketIndex = Math.floor(index / 2);
  const cfg = columns[side];
  const y = side === "bottom" ? cfg.y0 + Math.floor(index / 4) * cfg.step : Math.max(250, Math.min(2100, cfg.y0 + bucketIndex * cfg.step));
  return [cfg.x, y];
}

async function loadTeamsForYear(year) {
  if (year === "2026") return template2026Teams;
  const sourceTeams = await loadOpenfootballTeams(year);
  return sourceTeams.map((team, index) => ({
    ...team,
    label: automaticLabelPosition(team, index, sourceTeams.length),
  }));
}

const teams = await loadTeamsForYear(options.year);

function normalizeName(name) {
  return String(name)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af\u0600-\u06ff\u0400-\u04ff]+/g, " ")
    .trim();
}

function validateOfficialCache() {
  if (options.year !== "2026") return;
  const cachePath = path.join(root, "data", "official", `fifa-${options.year}-teams.json`);
  if (!fs.existsSync(cachePath)) {
    console.warn(`No FIFA cache found at ${cachePath}. Run "npm run fetch:fifa" to refresh official team data.`);
    return;
  }
  const official = JSON.parse(fs.readFileSync(cachePath, "utf8"));
  const templateNames = new Set(teams.map((team) => normalizeName(team.en)));
  const officialNames = new Set(official.teams.map((team) => normalizeName(team.name)));
  const missingInTemplate = [...officialNames].filter((name) => !templateNames.has(name));
  const missingInOfficial = [...templateNames].filter((name) => !officialNames.has(name));
  if (missingInTemplate.length || missingInOfficial.length) {
    console.warn("FIFA cache differs from the local layout template.");
    if (missingInTemplate.length) console.warn(`Missing in template: ${missingInTemplate.join(", ")}`);
    if (missingInOfficial.length) console.warn(`Missing in FIFA cache: ${missingInOfficial.join(", ")}`);
  } else {
    console.log(`Validated ${official.teams.length} teams against FIFA cache (${official.fetchedAt}).`);
  }
}

validateOfficialCache();

const byKey = new Map(teams.map((team) => [team.key, team]));
const byMapKey = new Map();
for (const team of teams) {
  for (const key of team.mapKeys || [team.key]) {
    if (!byMapKey.has(key)) byMapKey.set(key, team);
  }
}

function teamName(team, language) {
  if (team.names?.[language]) return team.names[language];
  const base = language.split("-")[0];
  if (team.names?.[base]) return team.names[base];
  if (language === "zh") return team.zh;
  if (language === "en") return team.en;
  if (language === "es") return team.es || team.en;
  return team.en;
}

function isChineseLanguage(language) {
  return language === "zh" || language.startsWith("zh-");
}

function labelClass(language) {
  return isChineseLanguage(language) ? "label-line label-zh" : "label-line";
}

function rosterClass(language) {
  return isChineseLanguage(language) ? "roster-line roster-zh" : "roster-line";
}

function teamLabelLines(team) {
  return options.languages.map((language) => ({
    language,
    text: teamName(team, language),
  }));
}

function featureTeam(feature) {
  const p = feature.properties;
  if (p.NAME === "England") return byKey.get("England");
  if (p.NAME === "Scotland") return byKey.get("Scotland");
  if (p.NAME === "Wales") return byKey.get("Wales");
  if (p.NAME === "Northern Ireland") return byKey.get("NorthernIreland");
  return byMapKey.get(p.ADM0_A3) || byMapKey.get(p.ISO_A3) || null;
}

const projection = geoEqualEarth().fitExtent(
  [
    [mapBox.x, mapBox.y],
    [mapBox.x + mapBox.w, mapBox.y + mapBox.h],
  ],
  { type: "Sphere" },
);
const pathGen = geoPath(projection);
const graticule = geoGraticule10();

function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function attrs(values) {
  return Object.entries(values)
    .filter(([, value]) => value !== undefined && value !== null && value !== false)
    .map(([key, value]) => `${key}="${esc(value)}"`)
    .join(" ");
}

function el(name, values = {}, content = "") {
  return `<${name}${Object.keys(values).length ? ` ${attrs(values)}` : ""}>${content}</${name}>`;
}

function labelSize(team) {
  const lines = teamLabelLines(team);
  const long = Math.max(...lines.map((line) => (isChineseLanguage(line.language) ? line.text.length * 18 : line.text.length * 9.5)));
  return {
    w: Math.max(118, Math.min(214, long + 38)),
    h: lines.length === 1 ? 36 : team.en.length > 20 ? 54 : 46,
  };
}

function textLabel(team) {
  const [x, y] = team.label;
  const { w, h } = labelSize(team);
  const color = confeds[team.confed].color;
  const anchor = projection([team.lon, team.lat]);
  const target = [x + w / 2, y + h / 2];
  const dx = target[0] - anchor[0];
  const dy = target[1] - anchor[1];
  const mid = [anchor[0] + dx * 0.55, anchor[1] + dy * 0.55];
  return `
    <path d="M${anchor[0].toFixed(1)},${anchor[1].toFixed(1)} Q${mid[0].toFixed(1)},${mid[1].toFixed(1)} ${target[0].toFixed(1)},${target[1].toFixed(1)}" class="leader" stroke="${color}" />
    <circle cx="${anchor[0].toFixed(1)}" cy="${anchor[1].toFixed(1)}" r="7.8" fill="${color}" class="pin" />
    <g class="map-label" transform="translate(${x},${y})">
      <rect width="${w}" height="${h}" rx="10" fill="white" stroke="${color}" />
      <rect width="10" height="${h}" rx="5" fill="${color}" />
      ${teamLabelLines(team)
        .map((line, index) => `<text x="22" y="${teamLabelLines(team).length === 1 ? 24 : index === 0 ? 20 : 38}" class="${labelClass(line.language)}">${esc(line.text)}</text>`)
        .join("")}
    </g>`;
}

const countryPaths = world.features
  .filter((feature) => feature.properties.NAME !== "Antarctica")
  .map((feature) => {
    const team = featureTeam(feature);
    const fill = team ? confeds[team.confed].color : "#d8ded9";
    const cls = team ? "country qualified" : "country";
    const name = feature.properties.NAME;
    return `<path class="${cls}" d="${pathGen(feature)}" fill="${fill}" data-name="${esc(name)}" />`;
  })
  .join("\n");

const labels = teams.map(textLabel).join("\n");

const groups = [...new Set(teams.map((team) => team.group))].sort((a, b) => a.localeCompare(b));

function groupCard(group, index) {
  const x = panel.x + 28 + (index % 2) * 500;
  const y = panel.y + 155 + Math.floor(index / 2) * 340;
  const items = teams.filter((team) => team.group === group);
  const rows = items
    .map((team, row) => {
      const yy = 92 + row * 55;
      const color = confeds[team.confed].color;
      const lines = teamLabelLines(team);
      return `
        <circle cx="24" cy="${yy - 8}" r="8" fill="${color}" />
        <text x="42" y="${yy - 16}" class="${rosterClass(lines[0].language)}">${esc(lines[0].text)}</text>
        ${lines[1] ? `<text x="42" y="${yy + 5}" class="${rosterClass(lines[1].language)}">${esc(lines[1].text)}</text>` : ""}`;
    })
    .join("");
  return `
    <g class="group-card" transform="translate(${x},${y})">
      <rect width="462" height="300" rx="18" />
      <text x="22" y="38" class="group-title">Group ${group}</text>
      ${rows}
    </g>`;
}

const groupCards = groups.map(groupCard).join("\n");

const legend = Object.entries(confeds)
  .map(([key, info], index) => {
    const x = 140 + index * 310;
    return `
      <g transform="translate(${x},2580)">
        <circle cx="0" cy="0" r="13" fill="${info.color}" />
        <text x="24" y="8" class="legend-text">${esc(confedName(key))} ${esc(key)}</text>
      </g>`;
  })
  .join("");

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titleText)}">
  <defs>
    <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#20302a" flood-opacity="0.16" />
    </filter>
    <linearGradient id="paper" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0%" stop-color="#fbfbf4" />
      <stop offset="58%" stop-color="#f4f7ef" />
      <stop offset="100%" stop-color="#edf3f4" />
    </linearGradient>
    <style>
      @font-face { font-family: "Poster CJK"; src: local("PingFang SC"), local("Noto Sans CJK SC"), local("Microsoft YaHei"); }
      * { box-sizing: border-box; }
      .title { font-family: "Poster CJK", "Noto Sans SC", Arial, sans-serif; font-size: 92px; font-weight: 850; fill: #172820; letter-spacing: 0; }
      .subtitle { font-family: "Poster CJK", "Noto Sans SC", Arial, sans-serif; font-size: 30px; font-weight: 500; fill: #536159; letter-spacing: 0; }
      .country { stroke: #ffffff; stroke-width: 1.15; vector-effect: non-scaling-stroke; }
      .qualified { stroke: #172820; stroke-width: 1.6; }
      .sphere { fill: #d9eceb; stroke: #9bb5b2; stroke-width: 2; }
      .graticule { fill: none; stroke: #a8c1bd; stroke-width: 0.8; opacity: 0.45; }
      .leader { fill: none; stroke-width: 2.3; opacity: 0.78; vector-effect: non-scaling-stroke; }
      .pin { stroke: white; stroke-width: 3; filter: url(#softShadow); }
      .map-label rect:first-child { filter: url(#softShadow); stroke-width: 2; }
      .label-line { font-family: Inter, Avenir, Arial, sans-serif; font-size: 14px; font-weight: 650; fill: #536159; letter-spacing: 0; }
      .label-zh { font-family: "Poster CJK", "Noto Sans SC", Arial, sans-serif; font-size: 18px; font-weight: 800; fill: #182721; letter-spacing: 0; }
      .panel-title { font-family: "Poster CJK", "Noto Sans SC", Arial, sans-serif; font-size: 39px; font-weight: 850; fill: #172820; letter-spacing: 0; }
      .panel-note { font-family: "Poster CJK", "Noto Sans SC", Arial, sans-serif; font-size: 19px; fill: #617066; letter-spacing: 0; }
      .group-card rect { fill: #ffffff; stroke: #d8e0d9; stroke-width: 2; filter: url(#softShadow); }
      .group-title { font-family: Inter, Avenir, Arial, sans-serif; font-size: 31px; font-weight: 850; fill: #172820; letter-spacing: 0; }
      .roster-line { font-family: Inter, Avenir, Arial, sans-serif; font-size: 16px; font-weight: 600; fill: #617066; letter-spacing: 0; }
      .roster-zh { font-family: "Poster CJK", "Noto Sans SC", Arial, sans-serif; font-size: 20px; font-weight: 800; fill: #1b2c24; letter-spacing: 0; }
      .legend-text, .footer { font-family: "Poster CJK", "Noto Sans SC", Arial, sans-serif; fill: #516159; letter-spacing: 0; }
      .legend-text { font-size: 20px; font-weight: 650; }
      .footer { font-size: 20px; }
    </style>
  </defs>

  <rect width="${W}" height="${H}" fill="url(#paper)" />
  <text x="130" y="150" class="title">${esc(titleText)}</text>
  <text x="135" y="215" class="subtitle">${teams.length} teams highlighted with ${esc(languageDescription)} labels | A3 landscape print poster | ${esc(subtitleStatus)}</text>

  <g aria-label="world map">
    <path d="${pathGen({ type: "Sphere" })}" class="sphere" />
    <path d="${pathGen(graticule)}" class="graticule" />
    ${countryPaths}
  </g>

  <g aria-label="bilingual labels">
    ${labels}
  </g>

  <g aria-label="group roster">
    <rect x="${panel.x}" y="${panel.y - 95}" width="${panel.w}" height="${panel.h + 220}" rx="28" fill="#f8faf6" stroke="#d4ded7" stroke-width="2" />
    <text x="${panel.x + 30}" y="${panel.y - 28}" class="panel-title">${teams.length} teams | ${esc(languageDescription)}</text>
    <text x="${panel.x + 32}" y="${panel.y + 18}" class="panel-note">${esc(panelNoteText)}</text>
    ${groupCards}
  </g>

  <g aria-label="confederation legend">
    ${legend}
  </g>

  <text x="135" y="2700" class="footer">Team lists are loaded from the 2026 tuned template or historical openfootball/worldcup.json data. Labels can be adjusted in the Letter editor.</text>
  <text x="135" y="2742" class="footer">打印建议：A3 横向，缩放选择“适合页面”或 100% 等比缩放；PDF/SVG 为矢量版本，PNG 为高分辨率预览。</text>
</svg>
`;

const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(titleText)}</title>
  <style>
    @page { size: A3 landscape; margin: 0; }
    html, body { margin: 0; min-height: 100%; background: #e6ede8; }
    body { display: grid; place-items: center; }
    .poster { width: 420mm; height: 297mm; background: white; box-shadow: 0 22px 80px rgba(20, 35, 29, 0.20); }
    .poster svg { display: block; width: 100%; height: 100%; }
    @media print {
      html, body { width: 420mm; height: 297mm; background: white; }
      .poster { width: 420mm; height: 297mm; box-shadow: none; }
    }
  </style>
</head>
<body>
  <main class="poster">
${svg.replace(/\n/g, "\n    ")}
  </main>
</body>
</html>
`;

const exportHtml = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>${esc(titleText)} PNG Export</title>
  <style>
    html, body { margin: 0; width: 4961px; height: 3508px; overflow: hidden; background: white; }
    svg { display: block; width: 4961px; height: 3508px; }
  </style>
</head>
<body>
${svg}
</body>
</html>
`;

fs.writeFileSync(path.join(distDir, `${outputStem}.svg`), svg);
fs.writeFileSync(path.join(distDir, "index.html"), html);
fs.writeFileSync(path.join(distDir, "export.html"), exportHtml);

console.log(`Wrote ${path.join(distDir, `${outputStem}.svg`)}`);
console.log(`Wrote ${path.join(distDir, "index.html")}`);
console.log(`Wrote ${path.join(distDir, "export.html")}`);

const letterW = 3300;
const letterH = 2550;
const letterVerticalShift = 80;
const letterMapBox = { x: 70, y: 400 + letterVerticalShift, w: 3100, h: 1580 };
const letterProjection = geoEqualEarth().fitExtent(
  [
    [letterMapBox.x, letterMapBox.y],
    [letterMapBox.x + letterMapBox.w, letterMapBox.y + letterMapBox.h],
  ],
  { type: "Sphere" },
);
const letterPath = geoPath(letterProjection);
const oldMapBox = mapBox;

function letterLabelPosition(team) {
  const overrides = {
    Scotland: [430, 205 + letterVerticalShift],
    England: [690, 205 + letterVerticalShift],
    FRA: [945, 205 + letterVerticalShift],
    NLD: [1185, 205 + letterVerticalShift],
    DEU: [1515, 205 + letterVerticalShift],
    CZE: [1780, 205 + letterVerticalShift],
    NOR: [2035, 205 + letterVerticalShift],
    SWE: [2295, 205 + letterVerticalShift],
    PRT: [370, 302 + letterVerticalShift],
    ESP: [640, 302 + letterVerticalShift],
    BEL: [905, 302 + letterVerticalShift],
    CHE: [1170, 302 + letterVerticalShift],
    AUT: [1510, 302 + letterVerticalShift],
    HRV: [1765, 302 + letterVerticalShift],
    BIH: [2020, 302 + letterVerticalShift],
    TUR: [2605, 302 + letterVerticalShift],
    IRQ: [2405, 1035 + letterVerticalShift],
    IRN: [2895, 1185 + letterVerticalShift],
    QAT: [2290, 1195 + letterVerticalShift],
    JOR: [2240, 1330 + letterVerticalShift],
    SAU: [2515, 1265 + letterVerticalShift],
    HTI: [980, 1110 + letterVerticalShift],
    CUW: [900, 1010 + letterVerticalShift],
    CPV: [1340, 1260 + letterVerticalShift],
    PAN: [760, 1320 + letterVerticalShift],
    NZL: [2950, 1560 + letterVerticalShift],
    ARG: [575, 1785 + letterVerticalShift],
    BRA: [1285, 1845 + letterVerticalShift],
    COL: [720, 1490 + letterVerticalShift],
    ECU: [565, 1640 + letterVerticalShift],
    PRY: [820, 1940 + letterVerticalShift],
    URY: [1245, 1990 + letterVerticalShift],
    CIV: [1375, 1735 + letterVerticalShift],
    COD: [1945, 1815 + letterVerticalShift],
    DZA: [1450, 1395 + letterVerticalShift],
    EGY: [2050, 1355 + letterVerticalShift],
    GHA: [1515, 1625 + letterVerticalShift],
    MAR: [1320, 1145 + letterVerticalShift],
    SEN: [1060, 1045 + letterVerticalShift],
    TUN: [1710, 1195 + letterVerticalShift],
    ZAF: [2005, 1690 + letterVerticalShift],
  };
  if (overrides[team.key]) return overrides[team.key];
  const x =
    letterMapBox.x +
    ((team.label[0] - oldMapBox.x) / oldMapBox.w) * letterMapBox.w;
  const y =
    letterMapBox.y +
    ((team.label[1] - oldMapBox.y) / oldMapBox.h) * letterMapBox.h;
  return [x, y];
}

function letterLabelSize(team) {
  const lines = teamLabelLines(team);
  const long = Math.max(...lines.map((line) => (isChineseLanguage(line.language) ? line.text.length * 32 : line.text.length * 16.5)));
  return {
    w: Math.max(245, Math.min(570, long + 120)),
    h: lines.length === 1 ? 66 : 82,
  };
}

function letterLabelGeometry(team) {
  const [x, y] = letterLabelPosition(team);
  const { w, h } = letterLabelSize(team);
  const color = labelColor(team);
  const anchor = letterProjection([team.lon, team.lat]);
  const target = [x + w / 2, y + h / 2];
  const dx = target[0] - anchor[0];
  const dy = target[1] - anchor[1];
  const mid = [anchor[0] + dx * 0.55, anchor[1] + dy * 0.55];
  return { x, y, w, h, color, anchor, target, mid };
}

function letterLeader(team) {
  const { color, anchor, target, mid } = letterLabelGeometry(team);
  return `
    <path data-team="${esc(team.key)}" d="M${anchor[0].toFixed(1)},${anchor[1].toFixed(1)} Q${mid[0].toFixed(1)},${mid[1].toFixed(1)} ${target[0].toFixed(1)},${target[1].toFixed(1)}" class="leader" stroke="${color}" />`;
}

function letterPin(team) {
  const { color, anchor } = letterLabelGeometry(team);
  return `
    <circle data-team="${esc(team.key)}" cx="${anchor[0].toFixed(1)}" cy="${anchor[1].toFixed(1)}" r="8.6" fill="${color}" class="pin" />`;
}

function letterLabelBox(team) {
  const { x, y, w, h, color, anchor } = letterLabelGeometry(team);
  return `
    <g class="map-label" data-team="${esc(team.key)}" data-x="${x.toFixed(1)}" data-y="${y.toFixed(1)}" data-w="${w}" data-h="${h}" data-anchor-x="${anchor[0].toFixed(1)}" data-anchor-y="${anchor[1].toFixed(1)}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})">
      <rect width="${w}" height="${h}" rx="11" fill="white" stroke="${color}" />
      <rect width="13" height="${h}" rx="6.5" fill="${color}" />
      <text x="27" y="${h === 66 ? 56 : 65}" class="flag">${esc(team.flag || flags[team.key] || "")}</text>
      ${teamLabelLines(team)
        .map((line, index) => `<text x="105" y="${teamLabelLines(team).length === 1 ? 45 : index === 0 ? 34 : 68}" class="${labelClass(line.language)}">${esc(line.text)}</text>`)
        .join("")}
    </g>`;
}

const letterCountryPaths = world.features
  .filter((feature) => feature.properties.NAME !== "Antarctica")
  .map((feature) => {
    const team = featureTeam(feature);
    const fill = team ? confeds[team.confed].color : "#d8ded9";
    const cls = team ? "country qualified" : "country";
    const name = feature.properties.NAME;
    return `<path class="${cls}" d="${letterPath(feature)}" fill="${fill}" data-name="${esc(name)}" />`;
  })
  .join("\n");

const letterLabels = [
  teams.map(letterLeader).join("\n"),
  teams.map(letterPin).join("\n"),
  teams.map(letterLabelBox).join("\n"),
].join("\n");
const letterLegend = Object.entries(confeds)
  .map(([key, info], index) => {
    const legendX = [105, 520, 900, 1285, 1755, 2105, 2865];
    const x = legendX[index] ?? 105 + index * 445;
    return `
      <g transform="translate(${x},2270)">
        <circle cx="0" cy="0" r="15" fill="${info.color}" />
        <text x="32" y="11" class="legend-text">${esc(confedName(key))} ${esc(key)}</text>
      </g>`;
  })
  .join("");

const letterSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${letterW}" height="${letterH}" viewBox="0 0 ${letterW} ${letterH}" role="img" aria-label="Letter size ${esc(titleText)}">
  <defs>
    <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#20302a" flood-opacity="0.16" />
    </filter>
    <linearGradient id="paper" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0%" stop-color="#fbfbf4" />
      <stop offset="58%" stop-color="#f4f7ef" />
      <stop offset="100%" stop-color="#edf3f4" />
    </linearGradient>
    <style>
      @font-face { font-family: "Poster CJK"; src: local("PingFang SC"), local("Noto Sans CJK SC"), local("Microsoft YaHei"); }
      * { box-sizing: border-box; }
      .title { font-family: "Poster CJK", "Noto Sans SC", Arial, sans-serif; font-size: 74px; font-weight: 850; fill: #172820; letter-spacing: 0; }
      .subtitle { font-family: "Poster CJK", "Noto Sans SC", Arial, sans-serif; font-size: 25px; font-weight: 500; fill: #536159; letter-spacing: 0; }
      .country { stroke: #ffffff; stroke-width: 1.15; vector-effect: non-scaling-stroke; }
      .qualified { stroke: #172820; stroke-width: 1.55; }
      .sphere { fill: #d9eceb; stroke: #9bb5b2; stroke-width: 2; }
      .graticule { fill: none; stroke: #a8c1bd; stroke-width: 0.85; opacity: 0.45; }
      .leader { fill: none; stroke-width: 2.6; opacity: 0.8; vector-effect: non-scaling-stroke; }
      .pin { stroke: white; stroke-width: 3.2; filter: url(#softShadow); }
      .map-label rect:first-child { filter: url(#softShadow); stroke-width: 2.2; }
      .flag { font-family: "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif; font-size: 56px; }
      .label-line { font-family: Inter, Avenir, Arial, sans-serif; font-size: 31px; font-weight: 800; fill: #536159; letter-spacing: 0; }
      .label-zh { font-family: "Poster CJK", "Noto Sans SC", Arial, sans-serif; font-size: 31px; font-weight: 850; fill: #182721; letter-spacing: 0; }
      .legend-text, .footer { font-family: "Poster CJK", "Noto Sans SC", Arial, sans-serif; fill: #516159; letter-spacing: 0; }
      .legend-text { font-size: 31px; font-weight: 850; }
      .footer { font-size: 19px; }
    </style>
  </defs>

  <rect width="${letterW}" height="${letterH}" fill="url(#paper)" />
  <text x="85" y="120" class="title">${esc(titleText)}</text>
  <text x="90" y="170" class="subtitle">Letter landscape print version | ${teams.length} teams highlighted with ${esc(languageDescription)} labels | ${esc(subtitleStatus)}</text>

  <g aria-label="world map">
    <path d="${letterPath({ type: "Sphere" })}" class="sphere" />
    <path d="${letterPath(graticule)}" class="graticule" />
    ${letterCountryPaths}
  </g>

  <g aria-label="bilingual labels">
    ${letterLabels}
  </g>

  <g aria-label="confederation legend">
    ${letterLegend}
  </g>

</svg>
`;

const letterHtml = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Letter ${esc(titleText)}</title>
  <style>
    @page { size: Letter landscape; margin: 0; }
    html, body { margin: 0; min-height: 100%; background: #e6ede8; }
    body { display: grid; place-items: center; }
    .toolbar {
      position: fixed;
      top: 14px;
      right: 14px;
      z-index: 10;
      display: flex;
      gap: 8px;
      padding: 8px;
      border: 1px solid #cbd7d0;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.92);
      box-shadow: 0 10px 28px rgba(20, 35, 29, 0.14);
      font-family: "PingFang SC", Arial, sans-serif;
    }
    .toolbar button {
      border: 1px solid #b8c9c0;
      border-radius: 6px;
      background: #ffffff;
      color: #183027;
      cursor: pointer;
      font-size: 14px;
      font-weight: 700;
      padding: 8px 10px;
    }
    .toolbar button:hover { background: #eef6f2; }
    .poster { width: 11in; height: 8.5in; background: white; box-shadow: 0 18px 60px rgba(20, 35, 29, 0.20); }
    .poster svg { display: block; width: 100%; height: 100%; }
    .poster .map-label { cursor: grab; touch-action: none; }
    .poster .map-label.dragging { cursor: grabbing; }
    @media print {
      html, body { width: 11in; height: 8.5in; background: white; }
      .toolbar { display: none; }
      .poster { width: 11in; height: 8.5in; box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar" aria-label="地图编辑工具">
    <button type="button" data-action="download-svg">下载SVG</button>
    <button type="button" data-action="reset">重置位置</button>
    <button type="button" data-action="print">打印</button>
  </div>
  <main class="poster">
${letterSvg.replace(/\n/g, "\n    ")}
  </main>
  <script>
    (() => {
      const storageKey = "world-cup-atlas-letter-label-positions-${options.year}-${options.languages.join("-")}-v1";
      const svg = document.querySelector(".poster svg");
      const labels = Array.from(svg.querySelectorAll(".map-label[data-team]"));
      let positions = {};
      try {
        positions = JSON.parse(localStorage.getItem(storageKey) || "{}");
      } catch {
        positions = {};
      }

      function svgPoint(event) {
        const point = svg.createSVGPoint();
        point.x = event.clientX;
        point.y = event.clientY;
        return point.matrixTransform(svg.getScreenCTM().inverse());
      }

      function setLabelPosition(label, x, y, persist = true) {
        const team = label.dataset.team;
        const w = Number(label.dataset.w);
        const h = Number(label.dataset.h);
        const ax = Number(label.dataset.anchorX);
        const ay = Number(label.dataset.anchorY);
        const tx = x + w / 2;
        const ty = y + h / 2;
        const mx = ax + (tx - ax) * 0.55;
        const my = ay + (ty - ay) * 0.55;
        const line = svg.querySelector(\`.leader[data-team="\${CSS.escape(team)}"]\`);

        label.dataset.x = String(x);
        label.dataset.y = String(y);
        label.setAttribute("transform", \`translate(\${x.toFixed(1)},\${y.toFixed(1)})\`);
        if (line) {
          line.setAttribute("d", \`M\${ax.toFixed(1)},\${ay.toFixed(1)} Q\${mx.toFixed(1)},\${my.toFixed(1)} \${tx.toFixed(1)},\${ty.toFixed(1)}\`);
        }
        if (persist) {
          positions[team] = { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
          localStorage.setItem(storageKey, JSON.stringify(positions));
        }
      }

      for (const label of labels) {
        const saved = positions[label.dataset.team];
        if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
          setLabelPosition(label, saved.x, saved.y, false);
        }
        label.addEventListener("pointerdown", (event) => {
          event.preventDefault();
          label.classList.add("dragging");
          label.setPointerCapture(event.pointerId);
          const start = svgPoint(event);
          const startX = Number(label.dataset.x);
          const startY = Number(label.dataset.y);
          const offsetX = start.x - startX;
          const offsetY = start.y - startY;

          function move(moveEvent) {
            const point = svgPoint(moveEvent);
            setLabelPosition(label, point.x - offsetX, point.y - offsetY);
          }

          function finish(upEvent) {
            label.classList.remove("dragging");
            label.releasePointerCapture(upEvent.pointerId);
            label.removeEventListener("pointermove", move);
            label.removeEventListener("pointerup", finish);
            label.removeEventListener("pointercancel", finish);
          }

          label.addEventListener("pointermove", move);
          label.addEventListener("pointerup", finish);
          label.addEventListener("pointercancel", finish);
        });
      }

      document.querySelector('[data-action="reset"]').addEventListener("click", () => {
        localStorage.removeItem(storageKey);
        for (const label of labels) {
          setLabelPosition(label, Number(label.getAttribute("data-x")), Number(label.getAttribute("data-y")), false);
        }
        location.reload();
      });

      document.querySelector('[data-action="print"]').addEventListener("click", () => window.print());

      document.querySelector('[data-action="download-svg"]').addEventListener("click", () => {
        const clone = svg.cloneNode(true);
        clone.querySelectorAll(".dragging").forEach((node) => node.classList.remove("dragging"));
        const source = new XMLSerializer().serializeToString(clone);
        const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "${letterOutputStem}_${options.languages.join("-")}_custom.svg";
        a.click();
        URL.revokeObjectURL(url);
      });
    })();
  </script>
</body>
</html>
`;

const letterExportHtml = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>Letter ${esc(titleText)} PNG Export</title>
  <style>
    html, body { margin: 0; width: ${letterW}px; height: ${letterH}px; overflow: hidden; background: white; }
    svg { display: block; width: ${letterW}px; height: ${letterH}px; }
  </style>
</head>
<body>
${letterSvg}
</body>
</html>
`;

fs.writeFileSync(path.join(distDir, `${letterOutputStem}.svg`), letterSvg);
fs.writeFileSync(path.join(distDir, "letter.html"), letterHtml);
fs.writeFileSync(path.join(distDir, "letter_export.html"), letterExportHtml);
console.log(`Wrote ${path.join(distDir, `${letterOutputStem}.svg`)}`);
console.log(`Wrote ${path.join(distDir, "letter.html")}`);
console.log(`Wrote ${path.join(distDir, "letter_export.html")}`);
