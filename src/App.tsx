import { useEffect, useMemo, useRef, useState } from "react";
import maplibregl, { Map as MapLibreMap, MapLayerMouseEvent, MapGeoJSONFeature } from "maplibre-gl";
import { ExternalLink, Filter, LocateFixed, MapPin, Search, X } from "lucide-react";

type SlopPlace = {
  id: string;
  name: string | null;
  brand: string | null;
  category: string;
  slopClass: "strict" | "broad";
  borough: "Manhattan" | "Brooklyn";
  address: string | null;
  lat: number;
  lng: number;
  primaryType: string | null;
  types: string[];
  googleMapsUri: string | null;
  rating: number | null;
  reviewCount: number | null;
  sourceTerms: string[];
  sourceQueries: string[];
};

type SlopDataset = {
  generatedAt: string;
  stats: {
    placeCount: number;
    byBorough: Record<string, number>;
  };
  places: SlopPlace[];
};

type CategoryMeta = {
  label: string;
  color: string;
};

const categories: Record<string, CategoryMeta> = {
  salad_grain_bowl: { label: "Salad & grain", color: "#2f7d5b" },
  mexican_bowl: { label: "Mexican", color: "#c45a2f" },
  mediterranean_bowl: { label: "Mediterranean", color: "#2f6f9f" },
  halal_over_rice: { label: "Halal over rice", color: "#9a6a20" },
  hot_bar: { label: "Hot bar", color: "#7a5aa6" },
  poke_bowl: { label: "Poke", color: "#2b8c96" },
  acai_bowl: { label: "Acai", color: "#8a4f8f" },
  korean_bowl: { label: "Korean", color: "#b24757" },
  bodega_hot_bar: { label: "Bodega hot food", color: "#687076" },
  american_market_bowl: { label: "Market bowl", color: "#5f7f3b" },
  middle_eastern_bowl: { label: "Middle Eastern", color: "#b07434" },
  indian_bowl: { label: "Indian", color: "#d06a2d" },
  rice_bowl: { label: "Rice bowl", color: "#5a6eb1" },
  grain_bowl: { label: "Grain bowl", color: "#66824b" },
  chicken_bowl: { label: "Chicken", color: "#9b5d39" },
  stir_fry_bowl: { label: "Stir fry", color: "#477a78" },
  global_bowl: { label: "Global bowl", color: "#4f6682" },
};

const mapStyle: maplibregl.StyleSpecification = {
  version: 8,
  glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
  sources: {
    carto: {
      type: "raster",
      tiles: [
        "https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
        "https://b.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
        "https://c.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
      ],
      tileSize: 256,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    },
  },
  layers: [
    {
      id: "carto",
      type: "raster",
      source: "carto",
      minzoom: 0,
      maxzoom: 20,
    },
  ],
};

function getCategory(place: SlopPlace): CategoryMeta {
  return categories[place.category] ?? { label: place.category.replaceAll("_", " "), color: "#59636e" };
}

function toGeoJson(places: SlopPlace[], brandedOnly = false) {
  return {
    type: "FeatureCollection" as const,
    features: places
      .filter((place) => !brandedOnly || brandKeyFor(place))
      .map((place) => ({
        type: "Feature" as const,
        geometry: {
          type: "Point" as const,
          coordinates: [place.lng, place.lat],
        },
        properties: {
          id: place.id,
          name: place.name ?? "Unnamed place",
          labelText: labelFor(place),
          brandKey: brandKeyFor(place) ?? "",
          badgeKey: badgeKeyFor(place),
          category: place.category,
          categoryLabel: getCategory(place).label,
          color: getCategory(place).color,
          borough: place.borough,
          slopClass: place.slopClass,
          address: place.address ?? "",
        },
      })),
  };
}

const brandLogos: Record<string, { label: string; domain: string; match: RegExp }> = {
  cava: { label: "CAVA", domain: "cava.com", match: /\bcava\b/i },
  chipotle: { label: "Chipotle", domain: "chipotle.com", match: /\bchipotle\b/i },
  sweetgreen: { label: "sweetgreen", domain: "sweetgreen.com", match: /\bsweetgreen\b/i },
  chopt: { label: "Chopt", domain: "choptsalad.com", match: /\bchopt\b/i },
  justsalad: { label: "Just Salad", domain: "justsalad.com", match: /\bjust salad\b/i },
  naya: { label: "NAYA", domain: "eatnaya.com", match: /\bnaya\b/i },
  dig: { label: "Dig", domain: "diginn.com", match: /\bdig( inn)?\b/i },
  inday: { label: "INDAY", domain: "indayallday.com", match: /\binday\b/i },
  thisbowl: { label: "THISBOWL", domain: "thisbowl.com", match: /\bthisbowl\b/i },
  pokeworks: { label: "Pokeworks", domain: "pokeworks.com", match: /\bpokeworks\b/i },
  playabowls: { label: "Playa Bowls", domain: "playabowls.com", match: /\bplaya bowls?\b/i },
  qdoba: { label: "QDOBA", domain: "qdoba.com", match: /\bqdoba\b/i },
  dostoros: { label: "Dos Toros", domain: "dostoros.com", match: /\bdos toros\b/i },
  honeygrow: { label: "honeygrow", domain: "honeygrow.com", match: /\bhoneygrow\b/i },
  littlebeet: { label: "Little Beet", domain: "thelittlebeet.com", match: /\blittle beet\b/i },
  fieldsgood: { label: "Fields Good Chicken", domain: "fieldsgoodchicken.com", match: /\bfields good chicken\b/i },
  freshco: { label: "fresh&co", domain: "freshandco.com", match: /\bfresh\s*&?\s*co\b/i },
  taim: { label: "taïm", domain: "taimfalafel.com", match: /\bta[iï]m\b/i },
  halalguys: { label: "The Halal Guys", domain: "thehalalguys.com", match: /\bhalal guys\b/i },
  wholefoods: { label: "Whole Foods", domain: "wholefoodsmarket.com", match: /\bwhole foods\b/i },
  bibibop: { label: "BIBIBOP", domain: "bibibop.com", match: /\bbibibop\b/i },
  moonbowls: { label: "moonbowls", domain: "moonbowls.com", match: /\bmoonbowls\b/i },
  bayabar: { label: "Baya Bar", domain: "bayabar.com", match: /\bbaya bar\b/i },
  glaze: { label: "Glaze", domain: "glaze.com", match: /\bglaze\b/i },
  joju: { label: "JoJu", domain: "jojuny.com", match: /\bjoju\b/i },
  tacomahal: { label: "Taco Mahal", domain: "tacomahalnyc.com", match: /\btaco mahal\b/i },
  puravida: { label: "Pura Vida", domain: "puravidamiami.com", match: /\bpura vida\b/i },
  lebotaniste: { label: "Le Botaniste", domain: "lebotaniste.us", match: /\ble botaniste\b/i },
  hummuspita: { label: "Hummus & Pita", domain: "hummusandpita.com", match: /\bhummus.*pita\b/i },
  mamouns: { label: "Mamoun's", domain: "mamouns.com", match: /\bmamoun/i },
  wonder: { label: "Wonder", domain: "wonder.com", match: /\bwonder\b/i },
  chefkatsu: { label: "Chef Katsu", domain: "chef-katsu-brooklyn.square.site", match: /\bchef katsu\b/i },
  nurish: { label: "Nûrish", domain: "nurishbk.com", match: /\bn[uû]rish\b/i },
  silverrice: { label: "Silver Rice", domain: "www.silverrice.com", match: /\bsilver rice\b/i },
  elbarrio: { label: "El Barrio", domain: "elbarriobk.com", match: /\bel barrio\b/i },
  foodgarden: { label: "Food Garden", domain: "foodgardenmarket.com", match: /\bfood garden\b/i },
};

function brandKeyFor(place: SlopPlace) {
  const name = place.name ?? "";
  return Object.entries(brandLogos).find(([, brand]) => brand.match.test(name))?.[0] ?? null;
}

function badgeKeyFor(place: SlopPlace) {
  return `place-${place.id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

function labelFor(place: SlopPlace) {
  const brand = place.brand || place.name || "";
  const brandKey = brandKeyFor(place);
  if (brandKey) return brandLogos[brandKey].label;
  const normalized = brand
    .replace(/ - Healthy Salads, Wraps, and Bowls/gi, "")
    .replace(/Creative Salad Co\./gi, "")
    .replace(/Mexican Grill/gi, "")
    .replace(/ - Burritos, Bowls, and Tacos/gi, "")
    .trim();
  return normalized.length > 34 ? `${normalized.slice(0, 31).trim()}...` : normalized;
}

function makeBadge(label: string, color: string) {
  const pixelRatio = 2;
  const fontSize = 13;
  const paddingX = 11;
  const dot = 10;
  const gap = 8;
  const canvas = document.createElement("canvas");
  const measure = canvas.getContext("2d");
  if (!measure) return null;
  measure.font = `700 ${fontSize}px Inter, Arial, sans-serif`;
  const textWidth = Math.ceil(measure.measureText(label).width);
  const width = Math.min(210, paddingX * 2 + dot + gap + textWidth);
  const height = 32;
  canvas.width = width * pixelRatio;
  canvas.height = height * pixelRatio;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.scale(pixelRatio, pixelRatio);
  ctx.fillStyle = "rgba(255,255,255,0.97)";
  ctx.strokeStyle = "rgba(31,45,57,0.28)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(0.5, 0.5, width - 1, height - 1, 7);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(paddingX + dot / 2, height / 2, dot / 2, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.font = `700 ${fontSize}px Inter, Arial, sans-serif`;
  ctx.fillStyle = "#17212b";
  ctx.textBaseline = "middle";
  ctx.fillText(label, paddingX + dot + gap, height / 2 + 0.5, width - paddingX * 2 - dot - gap);
  return { image: ctx.getImageData(0, 0, canvas.width, canvas.height), pixelRatio };
}

function getFeatureId(feature: MapGeoJSONFeature | undefined) {
  const id = feature?.properties?.id;
  return typeof id === "string" ? id : null;
}

export function App() {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const placesByIdRef = useRef<globalThis.Map<string, SlopPlace>>(new globalThis.Map());
  const [dataset, setDataset] = useState<SlopDataset | null>(null);
  const [query, setQuery] = useState("");
  const [boroughs, setBoroughs] = useState<Set<string>>(new Set(["Manhattan", "Brooklyn"]));
  const [activeCategories, setActiveCategories] = useState<Set<string>>(new Set());
  const [classFilter, setClassFilter] = useState<"all" | "strict" | "broad">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    fetch("/slop-places.json")
      .then((response) => response.json())
      .then((data: SlopDataset) => setDataset(data));
  }, []);

  const allCategoryKeys = useMemo(() => {
    const keys = new Set(dataset?.places.map((place) => place.category) ?? []);
    return [...keys].sort((a, b) => getCategory({ category: a } as SlopPlace).label.localeCompare(getCategory({ category: b } as SlopPlace).label));
  }, [dataset]);

  useEffect(() => {
    if (allCategoryKeys.length > 0 && activeCategories.size === 0) {
      setActiveCategories(new Set(allCategoryKeys));
    }
  }, [allCategoryKeys, activeCategories.size]);

  const filteredPlaces = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return (dataset?.places ?? []).filter((place) => {
      if (!boroughs.has(place.borough)) return false;
      if (!activeCategories.has(place.category)) return false;
      if (classFilter !== "all" && place.slopClass !== classFilter) return false;
      if (!normalizedQuery) return true;
      const haystack = [place.name, place.address, place.borough, getCategory(place).label, place.sourceTerms.join(" ")]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [activeCategories, boroughs, classFilter, dataset, query]);

  const selectedPlace = useMemo(
    () => filteredPlaces.find((place) => place.id === selectedId) ?? dataset?.places.find((place) => place.id === selectedId) ?? null,
    [dataset, filteredPlaces, selectedId],
  );

  useEffect(() => {
    placesByIdRef.current = new globalThis.Map((dataset?.places ?? []).map((place) => [place.id, place]));
  }, [dataset]);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: mapStyle,
      center: [-73.974, 40.721],
      zoom: 11.25,
      minZoom: 9,
      attributionControl: { compact: true },
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: false }), "bottom-right");
    mapRef.current = map;

    map.on("load", async () => {
      for (const [key, logo] of Object.entries(brandLogos)) {
        await map.loadImage(`/logos/${key}.png`).then(
          (image) => {
            if (!map.hasImage(key)) map.addImage(key, image.data);
          },
          () => undefined,
        );
      }
      for (const place of dataset?.places ?? []) {
        if (brandKeyFor(place)) continue;
        const badge = makeBadge(labelFor(place), getCategory(place).color);
        const key = badgeKeyFor(place);
        if (badge && !map.hasImage(key)) {
          map.addImage(key, badge.image, { pixelRatio: badge.pixelRatio });
        }
      }

      map.addSource("places", {
        type: "geojson",
        data: toGeoJson([]),
        cluster: true,
        clusterMaxZoom: 9,
        clusterRadius: 20,
      });
      map.addSource("brand-places", {
        type: "geojson",
        data: toGeoJson([], true),
        cluster: false,
      });

      map.addLayer({
        id: "clusters",
        type: "circle",
        source: "places",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": ["step", ["get", "point_count"], "#ffffff", 20, "#eef3f7", 60, "#e2e9ef"],
          "circle-radius": ["step", ["get", "point_count"], 18, 20, 23, 60, 29],
          "circle-stroke-width": 1.5,
          "circle-stroke-color": "#23313d",
        },
      });

      map.addLayer({
        id: "cluster-count",
        type: "symbol",
        source: "places",
        filter: ["has", "point_count"],
        layout: {
          "text-field": ["get", "point_count_abbreviated"],
          "text-size": 12,
          "text-font": ["Noto Sans Regular"],
        },
        paint: {
          "text-color": "#17212b",
        },
      });

      map.addLayer({
        id: "brand-logos-under-clusters",
        type: "symbol",
        source: "brand-places",
        minzoom: 9,
        maxzoom: 11.4,
        filter: ["!=", ["get", "brandKey"], ""],
        layout: {
          "icon-image": ["get", "brandKey"],
          "icon-size": [
            "case",
            ["==", ["get", "brandKey"], "naya"],
            0.1,
            ["==", ["get", "brandKey"], "freshco"],
            0.12,
            0.68,
          ],
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
        },
      });

      map.addLayer({
        id: "unclustered",
        type: "circle",
        source: "places",
        filter: ["all", ["!", ["has", "point_count"]], ["==", ["get", "brandKey"], ""]],
        minzoom: 13,
        paint: {
          "circle-color": ["get", "color"],
          "circle-radius": ["case", ["==", ["get", "id"], selectedId ?? ""], 12, 8],
          "circle-stroke-width": ["case", ["==", ["get", "id"], selectedId ?? ""], 3, 2],
          "circle-stroke-color": "#ffffff",
        },
      });

      map.addLayer({
        id: "brand-logos",
        type: "symbol",
        source: "brand-places",
        minzoom: 9,
        filter: ["!=", ["get", "brandKey"], ""],
        layout: {
          "icon-image": ["get", "brandKey"],
          "icon-size": [
            "case",
            ["==", ["get", "brandKey"], "naya"],
            0.12,
            ["==", ["get", "brandKey"], "freshco"],
            0.14,
            0.8,
          ],
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
        },
      });

      map.addLayer({
        id: "brand-labels",
        type: "symbol",
        source: "brand-places",
        minzoom: 14.2,
        filter: ["!=", ["get", "brandKey"], ""],
        layout: {
          "text-field": ["get", "labelText"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 14.2, 12, 16, 15],
          "text-offset": ["literal", [0, 1.45]],
          "text-anchor": "top",
          "text-font": ["Noto Sans Regular"],
          "text-allow-overlap": false,
          "text-ignore-placement": false,
        },
        paint: {
          "text-color": "#1e2a35",
          "text-halo-color": "#ffffff",
          "text-halo-width": 1.7,
        },
      });

      map.addLayer({
        id: "generic-badges",
        type: "symbol",
        source: "places",
        minzoom: 14.6,
        filter: ["all", ["!", ["has", "point_count"]], ["==", ["get", "brandKey"], ""]],
        layout: {
          "icon-image": ["get", "badgeKey"],
          "icon-size": ["interpolate", ["linear"], ["zoom"], 14.6, 0.72, 16, 0.94],
          "icon-allow-overlap": false,
          "icon-ignore-placement": false,
        },
      });

      map.on("click", "clusters", (event) => {
        const features = map.queryRenderedFeatures(event.point, { layers: ["clusters"] });
        const clusterId = features[0]?.properties?.cluster_id;
        const source = map.getSource("places") as maplibregl.GeoJSONSource;
        if (typeof clusterId !== "number") return;
        source.getClusterExpansionZoom(clusterId).then((zoom) => {
          map.easeTo({ center: (features[0].geometry as GeoJSON.Point).coordinates as [number, number], zoom });
        });
      });

      const onPlaceClick = (event: MapLayerMouseEvent) => {
        const id = getFeatureId(event.features?.[0]);
        if (!id) return;
        setSelectedId(id);
        setPanelOpen(true);
        const place = placesByIdRef.current.get(id);
        if (place) {
          map.easeTo({ center: [place.lng, place.lat], zoom: Math.max(map.getZoom(), 14.6), duration: 500 });
        }
      };

      map.on("click", "unclustered", onPlaceClick);
      map.on("click", "brand-logos", onPlaceClick);
      map.on("click", "brand-logos-under-clusters", onPlaceClick);
      map.on("click", "generic-badges", onPlaceClick);

      for (const layer of ["clusters", "unclustered", "brand-logos", "brand-logos-under-clusters", "generic-badges"]) {
        map.on("mouseenter", layer, () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", layer, () => {
          map.getCanvas().style.cursor = "";
        });
      }
      setMapReady(true);
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const source = map.getSource("places") as maplibregl.GeoJSONSource | undefined;
    source?.setData(toGeoJson(filteredPlaces));
    const brandSource = map.getSource("brand-places") as maplibregl.GeoJSONSource | undefined;
    brandSource?.setData(toGeoJson(filteredPlaces, true));
  }, [filteredPlaces, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !dataset) return;
    for (const place of dataset.places) {
      if (brandKeyFor(place)) continue;
      const key = badgeKeyFor(place);
      if (map.hasImage(key)) continue;
      const badge = makeBadge(labelFor(place), getCategory(place).color);
      if (badge) map.addImage(key, badge.image, { pixelRatio: badge.pixelRatio });
    }
  }, [dataset, mapReady]);

  useEffect(() => {
    if (!mapReady || filteredPlaces.length === 0) return;
    fitToResults();
  }, [dataset?.generatedAt, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getLayer("unclustered")) return;
    map.setPaintProperty("unclustered", "circle-radius", ["case", ["==", ["get", "id"], selectedId ?? ""], 9, 6]);
    map.setPaintProperty("unclustered", "circle-stroke-width", ["case", ["==", ["get", "id"], selectedId ?? ""], 3, 1.5]);
  }, [selectedId]);

  function toggleSetValue(setter: (next: Set<string>) => void, current: Set<string>, value: string) {
    const next = new Set(current);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    setter(next);
  }

  function selectPlace(place: SlopPlace) {
    setSelectedId(place.id);
    setPanelOpen(true);
    mapRef.current?.easeTo({ center: [place.lng, place.lat], zoom: 15, duration: 650 });
  }

  function fitToResults() {
    const map = mapRef.current;
    if (!map || filteredPlaces.length === 0) return;
    const bounds = new maplibregl.LngLatBounds();
    filteredPlaces.forEach((place) => bounds.extend([place.lng, place.lat]));
    map.fitBounds(bounds, { padding: { top: 80, bottom: 80, left: 420, right: 80 }, maxZoom: 14 });
  }

  return (
    <main className="app">
      <aside className="sidebar" aria-label="Slop Map controls">
        <div className="brand">
          <div>
            <p className="eyebrow">Manhattan & Brooklyn</p>
            <h1>Slop Map NYC</h1>
          </div>
          <button className="icon-button mobile-filter" type="button" onClick={() => setPanelOpen(false)} aria-label="Close details">
            <Filter size={18} />
          </button>
        </div>

        <label className="search">
          <Search size={17} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search places, areas, categories" />
        </label>

        <div className="summary">
          <strong>{filteredPlaces.length.toLocaleString()}</strong>
          <span>of {dataset?.stats.placeCount.toLocaleString() ?? "..."} places shown</span>
          <button type="button" onClick={fitToResults}>
            <LocateFixed size={15} />
            Fit map
          </button>
        </div>

        <section className="filter-section">
          <h2>Borough</h2>
          <div className="segmented">
            {["Manhattan", "Brooklyn"].map((borough) => (
              <button
                className={boroughs.has(borough) ? "active" : ""}
                key={borough}
                type="button"
                onClick={() => toggleSetValue(setBoroughs, boroughs, borough)}
              >
                {borough}
              </button>
            ))}
          </div>
        </section>

        <section className="filter-section">
          <h2>Class</h2>
          <div className="segmented">
            {(["all", "strict", "broad"] as const).map((value) => (
              <button className={classFilter === value ? "active" : ""} key={value} type="button" onClick={() => setClassFilter(value)}>
                {value === "all" ? "All" : value[0].toUpperCase() + value.slice(1)}
              </button>
            ))}
          </div>
        </section>

        <section className="filter-section categories">
          <div className="section-header">
            <h2>Categories</h2>
            <button type="button" onClick={() => setActiveCategories(new Set(allCategoryKeys))}>
              All
            </button>
          </div>
          <div className="category-grid">
            {allCategoryKeys.map((category) => {
              const meta = categories[category];
              return (
                <button
                  className={activeCategories.has(category) ? "category active" : "category"}
                  key={category}
                  type="button"
                  onClick={() => toggleSetValue(setActiveCategories, activeCategories, category)}
                >
                  <span style={{ backgroundColor: meta?.color ?? "#59636e" }} />
                  {meta?.label ?? category}
                </button>
              );
            })}
          </div>
        </section>

        <section className="results" aria-label="Filtered places">
          {filteredPlaces.slice(0, 220).map((place) => (
            <button className={selectedId === place.id ? "result active" : "result"} key={place.id} type="button" onClick={() => selectPlace(place)}>
              <span className="result-dot" style={{ backgroundColor: getCategory(place).color }} />
              <span>
                <strong>{place.name}</strong>
                <small>{getCategory(place).label} · {place.borough}</small>
              </span>
            </button>
          ))}
          {filteredPlaces.length > 220 ? <p className="result-limit">Showing first 220 results. Use search or filters to narrow.</p> : null}
        </section>
      </aside>

      <section className="map-wrap">
        <div ref={mapContainerRef} className="map" />
        <div className="mobile-bar">
          <div>
            <strong>Slop Map NYC</strong>
            <span>{filteredPlaces.length.toLocaleString()} places</span>
          </div>
          <button type="button" onClick={fitToResults}>
            Fit
          </button>
        </div>
      </section>

      <PlaceDetails place={selectedPlace} open={panelOpen && Boolean(selectedPlace)} onClose={() => setPanelOpen(false)} />
    </main>
  );
}

function PlaceDetails({ place, open, onClose }: { place: SlopPlace | null; open: boolean; onClose: () => void }) {
  if (!place) return null;
  const mapsUrl = place.googleMapsUri ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.name ?? ""} ${place.address ?? ""}`)}`;

  return (
    <aside className={open ? "details open" : "details"} aria-label="Place details">
      <button className="close" type="button" onClick={onClose} aria-label="Close details">
        <X size={18} />
      </button>
      <div className="details-top">
        <span className="detail-dot" style={{ backgroundColor: getCategory(place).color }} />
        <p>{getCategory(place).label}</p>
      </div>
      <h2>{place.name}</h2>
      <div className="address">
        <MapPin size={16} />
        <span>{place.address}</span>
      </div>
      <dl>
        <div>
          <dt>Borough</dt>
          <dd>{place.borough}</dd>
        </div>
        <div>
          <dt>Class</dt>
          <dd>{place.slopClass === "strict" ? "Strict match" : "Broad match"}</dd>
        </div>
        <div>
          <dt>Source</dt>
          <dd>{place.sourceTerms.join(", ")}</dd>
        </div>
        {place.primaryType ? (
          <div>
            <dt>Maps type</dt>
            <dd>{place.primaryType.replaceAll("_", " ")}</dd>
          </div>
        ) : null}
      </dl>
      <a className="maps-link" href={mapsUrl} target="_blank" rel="noreferrer">
        Open in Google Maps
        <ExternalLink size={15} />
      </a>
    </aside>
  );
}
