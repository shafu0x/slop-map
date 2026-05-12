# slop-map

Interactive MapLibre map of Manhattan and Brooklyn bowl spots, hot bars, carts, and prepared lunch places.

## Development

```bash
npm install
npm run dev
```

## Data

The normalized dataset is in `data/slop-places.json` and is copied to `public/slop-places.json` for the frontend.

Refresh from cached raw API responses:

```bash
SLOP_FROM_RAW=1 npm run fetch:places
cp data/slop-places.json public/slop-places.json
```
