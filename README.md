# Atlas — your world, your way

Atlas is a responsive, installable travel map for collecting places you love and destinations you dream about.

## Run and publish

Run locally with `python3 -m http.server 8000` and open `http://localhost:8000` (or use the included start scripts). Do not open `index.html` directly as a `file://` page. To deploy, enable GitHub Pages with the included workflow from Settings → Pages → GitHub Actions. Open its HTTPS URL in iPhone Safari and choose Share → Add to Home Screen.

## Features

- World map with mouse-wheel, touch, pinch and on-screen zoom controls; north compass and distance scale.
- Save pins as favorite, visited, or wishlist; add a category, notes and address looked up from the pin location.
- Add multiple photos and videos to a pin's local album and browse them with previous/next controls. The number of media items is limited by available browser/device storage.
- Search places, see nearby mapped restaurants/cafes/attractions, and ask for suggestions near your current location.
- Day/night map style, responsive mobile/desktop layout, and import/export of place data.

## Map data and privacy

The map uses Leaflet with OpenStreetMap map data and a CARTO dark style. Google Maps and Apple Maps tiles are not bundled: they require using their respective products according to their licensing and integration terms. Map details and freshness depend on the map provider and region.

Pins and media are stored locally in the browser on the current device. There is no account, password login, or cross-device syncing in this static version. A password-only login in front-end code would not secure private data; secure sync needs a backend with authentication and private cloud storage. Place data export does not include attached media. Search, reverse geocoding, and nearby discovery send the relevant query or coordinates to public OpenStreetMap community services. Follow their usage policies; a public app with many users should use a dedicated provider and backend.
