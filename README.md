# Atlas — your world, your way

A responsive, installable travel map for collecting places you love and destinations you dream about.

## Try it

Open `index.html` in a browser with an internet connection, or publish this repository with GitHub Pages/Netlify. The map uses Leaflet and OpenStreetMap. Search and nearby discovery use the public Nominatim and Overpass services.

## Features

- Explore the world map, search cities and places, zoom and use the scale control.
- Save a pin as a place you love or a travel wishlist destination; add notes and edit/remove pins.
- Switch between day and night map styles.
- Find nearby mapped restaurants, cafes, attractions, museums, and more after saving a place.
- Find your current location (with browser permission).
- Export and import a JSON backup; pins are stored locally in your browser.
- Responsive phone and desktop layout, with a web app manifest and service worker for adding to a Home Screen.

## Privacy and limitations

Places are stored only in this browser on this device. They are not public and do not sync between devices. The app and map tiles need an internet connection; the service worker caches the app shell, but not map data. Search and nearby discovery send the searched term or selected coordinates to OpenStreetMap Foundation's public Nominatim and Overpass services. Please use those community services considerately. To support many users or a production service, configure a dedicated geocoding/places provider and follow its usage terms.

For iPhone installation, publish the app on HTTPS, open the URL in Safari, tap Share, then **Add to Home Screen**.
