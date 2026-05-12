import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const endpoint = "https://stableenrich.dev/api/google-maps/text-search/partial";
const root = new URL("..", import.meta.url).pathname;
const rawDir = join(root, "data", "raw");
mkdirSync(rawDir, { recursive: true });

const brandQueries = [
  ["CAVA", "mediterranean_bowl", "strict"],
  ["Chipotle", "mexican_bowl", "strict"],
  ["Sweetgreen", "salad_grain_bowl", "strict"],
  ["Chopt", "salad_grain_bowl", "strict"],
  ["Just Salad", "salad_grain_bowl", "strict"],
  ["NAYA", "middle_eastern_bowl", "strict"],
  ["Dig", "american_market_bowl", "strict"],
  ["INDAY", "indian_bowl", "strict"],
  ["THISBOWL", "global_bowl", "strict"],
  ["Pokeworks", "poke_bowl", "strict"],
  ["Playa Bowls", "acai_bowl", "strict"],
  ["QDOBA", "mexican_bowl", "strict"],
  ["Dos Toros", "mexican_bowl", "strict"],
  ["honeygrow", "stir_fry_bowl", "strict"],
  ["The Little Beet", "salad_grain_bowl", "strict"],
  ["Fields Good Chicken", "chicken_bowl", "strict"],
  ["fresh&co", "salad_grain_bowl", "strict"],
  ["Taim", "mediterranean_bowl", "strict"],
  ["The Halal Guys", "halal_over_rice", "strict"],
  ["Mulberry & Vine", "american_market_bowl", "strict"],
  ["Oxido", "mexican_bowl", "strict"],
  ["Chikarashi", "poke_bowl", "strict"],
  ["Hanu Poke", "poke_bowl", "strict"],
  ["Sweetcatch Poke", "poke_bowl", "strict"],
  ["Poke Bowl NY", "poke_bowl", "strict"],
  ["Whole Foods Market", "hot_bar", "broad"],
  ["Bibibop Asian Grill", "korean_bowl", "strict"],
  ["moonbowls", "korean_bowl", "strict"],
  ["Baya Bar", "acai_bowl", "strict"],
  ["Glaze Teriyaki", "rice_bowl", "strict"],
  ["JoJu", "rice_bowl", "strict"],
  ["Taco Mahal", "indian_bowl", "strict"],
  ["Pura Vida", "salad_grain_bowl", "strict"],
  ["Le Botaniste", "grain_bowl", "strict"],
  ["Hummus & Pita Co", "middle_eastern_bowl", "strict"],
  ["Mamoun's Falafel", "middle_eastern_bowl", "strict"],
  ["Wonder", "global_bowl", "broad"],
  ["Dill & Parsley", "mediterranean_bowl", "strict"],
  ["Springbone Kitchen", "grain_bowl", "strict"],
  ["Westville", "american_market_bowl", "broad"],
  ["Mighty Quinn's Barbeque", "rice_bowl", "broad"],
  ["Teriyaki One", "rice_bowl", "broad"],
  ["Kobeyaki", "rice_bowl", "strict"],
  ["Kati Shop", "indian_bowl", "strict"],
  ["Ambo", "indian_bowl", "strict"],
  ["Nish Nush", "middle_eastern_bowl", "strict"],
  ["Beyond Sushi", "grain_bowl", "strict"],
  ["Beatnic", "salad_grain_bowl", "broad"],
  ["By Chloe", "salad_grain_bowl", "broad"],
  ["Lenwich", "salad_grain_bowl", "broad"],
  ["Essen Fast Slow Food", "hot_bar", "strict"],
];

const categoryQueries = [
  ["poke bowl", "poke_bowl", "broad"],
  ["halal cart", "halal_over_rice", "broad"],
  ["halal food truck", "halal_over_rice", "broad"],
  ["rice bowl", "rice_bowl", "broad"],
  ["grain bowl", "grain_bowl", "broad"],
  ["salad bowl", "salad_grain_bowl", "broad"],
  ["acai bowl", "acai_bowl", "broad"],
  ["Mediterranean bowl", "mediterranean_bowl", "broad"],
  ["Korean bowl", "korean_bowl", "broad"],
  ["bibimbap bowl", "korean_bowl", "broad"],
  ["Indian bowl", "indian_bowl", "broad"],
  ["hot bar deli", "hot_bar", "broad"],
  ["prepared foods hot bar", "hot_bar", "broad"],
  ["bodega hot food", "bodega_hot_bar", "broad"],
  ["build your own bowl", "global_bowl", "broad"],
  ["healthy bowls", "grain_bowl", "broad"],
  ["lunch bowls", "global_bowl", "broad"],
  ["teriyaki bowl", "rice_bowl", "broad"],
  ["falafel bowl", "middle_eastern_bowl", "broad"],
  ["shawarma bowl", "middle_eastern_bowl", "broad"],
  ["curry bowl", "indian_bowl", "broad"],
  ["burrito bowl", "mexican_bowl", "broad"],
  ["deli buffet", "hot_bar", "broad"],
  ["gourmet deli hot food", "bodega_hot_bar", "broad"],
];

const neighborhoodQueries = [
  ["healthy bowls Williamsburg Brooklyn NY", "grain_bowl", "broad", "Brooklyn"],
  ["healthy bowls Downtown Brooklyn NY", "grain_bowl", "broad", "Brooklyn"],
  ["healthy bowls Park Slope Brooklyn NY", "grain_bowl", "broad", "Brooklyn"],
  ["healthy bowls Brooklyn Heights NY", "grain_bowl", "broad", "Brooklyn"],
  ["healthy bowls DUMBO Brooklyn NY", "grain_bowl", "broad", "Brooklyn"],
  ["healthy bowls Greenpoint Brooklyn NY", "grain_bowl", "broad", "Brooklyn"],
  ["healthy bowls Bushwick Brooklyn NY", "grain_bowl", "broad", "Brooklyn"],
  ["healthy bowls Midtown Manhattan NY", "grain_bowl", "broad", "Manhattan"],
  ["healthy bowls Financial District Manhattan NY", "grain_bowl", "broad", "Manhattan"],
  ["healthy bowls Flatiron Manhattan NY", "grain_bowl", "broad", "Manhattan"],
  ["healthy bowls Soho Manhattan NY", "grain_bowl", "broad", "Manhattan"],
  ["healthy bowls Upper West Side Manhattan NY", "grain_bowl", "broad", "Manhattan"],
  ["healthy bowls Upper East Side Manhattan NY", "grain_bowl", "broad", "Manhattan"],
  ["healthy bowls Lower East Side Manhattan NY", "grain_bowl", "broad", "Manhattan"],
  ["hot food deli Midtown Manhattan NY", "hot_bar", "broad", "Manhattan"],
  ["hot food deli Financial District Manhattan NY", "hot_bar", "broad", "Manhattan"],
  ["hot food deli Williamsburg Brooklyn NY", "hot_bar", "broad", "Brooklyn"],
  ["hot food deli Downtown Brooklyn NY", "hot_bar", "broad", "Brooklyn"],
  ["halal cart Midtown Manhattan NY", "halal_over_rice", "broad", "Manhattan"],
  ["halal cart Financial District Manhattan NY", "halal_over_rice", "broad", "Manhattan"],
  ["halal cart Downtown Brooklyn NY", "halal_over_rice", "broad", "Brooklyn"],
  ["poke bowl Williamsburg Brooklyn NY", "poke_bowl", "broad", "Brooklyn"],
  ["poke bowl Midtown Manhattan NY", "poke_bowl", "broad", "Manhattan"],
  ["poke bowl Financial District Manhattan NY", "poke_bowl", "broad", "Manhattan"],
];

const boroughs = [
  {
    name: "Manhattan",
    text: "Manhattan NY",
    bbox: { minLat: 40.68, maxLat: 40.89, minLng: -74.03, maxLng: -73.91 },
  },
  {
    name: "Brooklyn",
    text: "Brooklyn NY",
    bbox: { minLat: 40.56, maxLat: 40.74, minLng: -74.05, maxLng: -73.83 },
  },
];

const queries = [];
for (const [term, category, slopClass] of brandQueries) {
  for (const borough of boroughs) {
    queries.push({
      term,
      textQuery: `${term} ${borough.text}`,
      category,
      slopClass,
      boroughHint: borough.name,
      maxPages: 3,
    });
  }
}
for (const [term, category, slopClass] of categoryQueries) {
  for (const borough of boroughs) {
    queries.push({
      term,
      textQuery: `${term} ${borough.text}`,
      category,
      slopClass,
      boroughHint: borough.name,
      maxPages: 2,
    });
  }
}
for (const [textQuery, category, slopClass, boroughHint] of neighborhoodQueries) {
  queries.push({
    term: textQuery,
    textQuery,
    category,
    slopClass,
    boroughHint,
    maxPages: 2,
  });
}

function slug(input) {
  return input.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function callMaps(body) {
  const output = execFileSync(
    "npx",
    [
      "agentcash@latest",
      "fetch",
      endpoint,
      "-m",
      "POST",
      "-b",
      JSON.stringify(body),
      "--max-amount",
      "0.05",
      "--payment-network",
      "base",
      "--format",
      "json",
    ],
    { encoding: "utf8", maxBuffer: 1024 * 1024 * 10 },
  );
  if (!output.trim()) {
    throw new Error("AgentCash returned empty output");
  }
  return JSON.parse(output);
}

function boroughFor(place, fallback) {
  const address = place.formattedAddress ?? "";
  if (/\bBrooklyn,\s*NY\b/i.test(address)) return "Brooklyn";
  if (/\bNew York,\s*NY\s*10[012]\d{2}\b/i.test(address)) return "Manhattan";
  if (/\bNew York,\s*NY\b/i.test(address)) return "Manhattan";
  if (address) return null;

  const lat = place.location?.latitude;
  const lng = place.location?.longitude;
  if (typeof lat !== "number" || typeof lng !== "number") return fallback;
  for (const borough of boroughs) {
    const { bbox } = borough;
    if (lat >= bbox.minLat && lat <= bbox.maxLat && lng >= bbox.minLng && lng <= bbox.maxLng) {
      return borough.name;
    }
  }
  return null;
}

function inScope(place) {
  return Boolean(boroughFor(place));
}

const raw = [];
const byId = new Map();
let paidCalls = 0;

function addPlaces(query, result) {
    for (const place of result.data?.places ?? []) {
      if (!place.id || !inScope(place)) continue;
      const existing = byId.get(place.id);
      const sourceQuery = query.textQuery;
      if (existing) {
        existing.sourceQueries.push(sourceQuery);
        existing.sourceTerms = [...new Set([...existing.sourceTerms, query.term])];
        if (existing.slopClass !== "strict" && query.slopClass === "strict") {
          existing.slopClass = "strict";
          existing.category = query.category;
        }
        continue;
      }

      byId.set(place.id, {
        id: place.id,
        name: place.displayName?.text ?? null,
        brand: brandQueries.some(([brand]) => brand.toLowerCase() === (place.displayName?.text ?? "").toLowerCase())
          ? place.displayName.text
          : null,
        category: query.category,
        slopClass: query.slopClass,
        borough: boroughFor(place, query.boroughHint),
        address: place.formattedAddress ?? null,
        lat: place.location?.latitude ?? null,
        lng: place.location?.longitude ?? null,
        primaryType: place.primaryType ?? null,
        types: place.types ?? [],
        googleMapsUri: place.googleMapsUri ?? null,
        rating: place.rating ?? null,
        reviewCount: place.userRatingCount ?? null,
        sourceTerms: [query.term],
        sourceQueries: [sourceQuery],
      });
    }
}

if (process.env.SLOP_FROM_RAW === "1") {
  for (const file of readdirSync(rawDir).filter((name) => name.endsWith(".json")).sort()) {
    const item = JSON.parse(readFileSync(join(rawDir, file), "utf8"));
    raw.push({ query: item.query, result: item.result });
    addPlaces(item.query, item.result);
  }
} else {
  for (const query of queries) {
    let pageToken;
    for (let page = 1; page <= query.maxPages; page += 1) {
      const body = {
        textQuery: query.textQuery,
        excludeFields: ["photos"],
        maxResultCount: 5,
        languageCode: "en",
      };
      if (pageToken) body.pageToken = pageToken;

      const key = `${slug(query.textQuery)}-p${page}.json`;
      console.log(`Fetching ${query.textQuery} page ${page}`);
      let result;
      try {
        const rawPath = join(rawDir, key);
        if (existsSync(rawPath)) {
          result = JSON.parse(readFileSync(rawPath, "utf8")).result;
        } else {
          result = callMaps(body);
          paidCalls += 1;
          writeFileSync(rawPath, JSON.stringify({ query, body, result }, null, 2));
        }
      } catch (error) {
        console.error(`Failed ${query.textQuery} page ${page}: ${error.message}`);
        break;
      }

      raw.push({ query, result });
      addPlaces(query, result);

      pageToken = result.data?.nextPageToken;
      if (!pageToken) break;
    }
  }
}

const places = [...byId.values()].sort((a, b) => {
  const boroughCompare = a.borough.localeCompare(b.borough);
  if (boroughCompare) return boroughCompare;
  return (a.name ?? "").localeCompare(b.name ?? "");
});

const payload = {
  generatedAt: new Date().toISOString(),
  source: "stableenrich_google_maps_text_search_partial",
  scope: {
    geography: ["Manhattan", "Brooklyn"],
    slopDefinition: "Broad slop: bowl-first restaurants plus hot bars, halal-over-rice, prepared-food delis, and category matches discoverable via Google Maps.",
    caveat: "Informal carts and bodega hot bars are not perfectly enumerable in Google Maps; this dataset is a strong discoverable first pass, not a legal/commercial directory.",
  },
  stats: {
    queryCount: queries.length,
    buildMode: process.env.SLOP_FROM_RAW === "1" ? "from_raw" : "fetch",
    paidCalls: process.env.SLOP_FROM_RAW === "1" ? raw.length : paidCalls,
    paidCallsThisRun: paidCalls,
    rawResponseCount: raw.length,
    placeCount: places.length,
    byBorough: places.reduce((acc, place) => {
      acc[place.borough] = (acc[place.borough] ?? 0) + 1;
      return acc;
    }, {}),
  },
  places,
};

writeFileSync(join(root, "data", "slop-places.json"), JSON.stringify(payload, null, 2));
writeFileSync(join(root, "data", "queries.json"), JSON.stringify(queries, null, 2));
console.log(`Wrote ${places.length} places from ${paidCalls} paid calls.`);
