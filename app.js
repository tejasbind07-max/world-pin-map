const STORAGE_KEY = 'atlas.saved-places.v1';
const THEME_KEY = 'atlas.map-theme.v1';
const map = L.map('map', { zoomControl: false, worldCopyJump: true, minZoom: 2 }).setView([-25.2744, 133.7751], 4);
L.control.zoom({ position: 'bottomright' }).addTo(map);
const scale = L.control.scale({ position: 'bottomleft', imperial: false, metric: true, maxWidth: 120 }).addTo(map);
const lightTiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' });
const darkTiles = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', { maxZoom: 20, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>' });
let darkMode = localStorage.getItem(THEME_KEY) === 'dark';
let places = loadPlaces();
let activeFilter = 'all';
let markerLayers = new Map();
let selectedCoords = null;
let toastTimer;
let searchTimer;

function loadPlaces() {
  try { const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); return Array.isArray(data) ? data.filter(p => p && typeof p.id === 'string' && Number.isFinite(p.lat) && Number.isFinite(p.lng)) : []; }
  catch { return []; }
}
function persist() { localStorage.setItem(STORAGE_KEY, JSON.stringify(places)); renderPlaces(); }
function setTheme(dark) {
  darkMode = dark;
  document.body.classList.toggle('dark-mode', dark);
  localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
  const button = document.getElementById('theme-toggle');
  button.innerHTML = `<span aria-hidden="true">${dark ? '☀' : '☾'}</span>`;
  button.title = dark ? 'Switch to day map' : 'Switch to night map';
  button.setAttribute('aria-label', button.title);
  if (map.hasLayer(lightTiles)) map.removeLayer(lightTiles);
  if (map.hasLayer(darkTiles)) map.removeLayer(darkTiles);
  (dark ? darkTiles : lightTiles).addTo(map);
}
function safeText(value) { return String(value || '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
function createIcon(type) {
  const char = type === 'wishlist' ? '✦' : '♥';
  return L.divIcon({ className: '', html: `<div class="marker-pin ${type}"><span>${char}</span></div>`, iconSize: [32, 38], iconAnchor: [16, 36], popupAnchor: [0, -34] });
}
function updateMarkers() {
  markerLayers.forEach(layer => map.removeLayer(layer)); markerLayers.clear();
  places.forEach(place => {
    const marker = L.marker([place.lat, place.lng], { icon: createIcon(place.type) }).addTo(map);
    const note = place.notes ? `<div class="popup-note">${safeText(place.notes)}</div>` : '';
    const label = place.type === 'wishlist' ? 'On my wishlist' : 'Loved it';
    marker.bindPopup(`<div class="popup-title">${safeText(place.name)}</div>${note}<span class="popup-type">${label}</span>`);
    marker.on('click', () => { document.querySelectorAll('.place-item').forEach(el => el.classList.toggle('focused', el.dataset.id === place.id)); });
    markerLayers.set(place.id, marker);
  });
}
function renderPlaces() {
  const list = document.getElementById('place-list');
  const favorites = places.filter(p => p.type === 'favorite').length;
  const wishlist = places.filter(p => p.type === 'wishlist').length;
  document.getElementById('count-all').textContent = places.length;
  document.getElementById('count-favorite').textContent = favorites;
  document.getElementById('count-wishlist').textContent = wishlist;
  document.getElementById('mobile-count').textContent = places.length;
  const visible = activeFilter === 'all' ? places : places.filter(p => p.type === activeFilter);
  document.getElementById('list-title').textContent = activeFilter === 'wishlist' ? 'PLACES TO DREAM ABOUT' : activeFilter === 'favorite' ? 'PLACES YOU LOVE' : 'YOUR PLACES';
  list.replaceChildren();
  if (!visible.length) {
    const empty = document.createElement('div'); empty.className = 'empty-state';
    const icon = document.createElement('div'); icon.className = 'empty-icon'; icon.textContent = activeFilter === 'wishlist' ? '✦' : '⌖';
    const title = document.createElement('strong'); title.textContent = activeFilter === 'wishlist' ? 'Dream a little.' : activeFilter === 'favorite' ? 'Find your somewhere.' : 'Your story starts here.';
    const copy = document.createElement('p'); copy.textContent = activeFilter === 'wishlist' ? 'Pin the places you hope to see one day.' : 'Tap anywhere on the map to save a place that matters.';
    empty.append(icon,title,copy); list.append(empty); return;
  }
  [...visible].reverse().forEach(place => {
    const item = document.createElement('article'); item.className = 'place-item'; item.dataset.id = place.id;
    const marker = document.createElement('span'); marker.className = `place-marker ${place.type}`; marker.textContent = place.type === 'wishlist' ? '✦' : '♥';
    const copy = document.createElement('div'); copy.className = 'place-copy';
    const name = document.createElement('strong'); name.textContent = place.name;
    const notes = document.createElement('p'); notes.textContent = place.notes || (place.type === 'wishlist' ? 'A place to look forward to.' : 'A memory worth keeping.');
    const date = document.createElement('small'); date.textContent = place.type === 'wishlist' ? 'ON YOUR WISHLIST' : 'A PLACE YOU LOVE';
    copy.append(name,notes,date);
    const more = document.createElement('button'); more.className = 'place-more'; more.type='button'; more.textContent='···'; more.title='Edit or remove place'; more.setAttribute('aria-label',`Edit or remove ${place.name}`);
    more.addEventListener('click', e => { e.stopPropagation(); const choice = window.prompt(`For “${place.name}”, type edit or delete:`); if (choice?.toLowerCase() === 'edit') openEditor(place); else if (choice?.toLowerCase() === 'delete' && window.confirm(`Remove “${place.name}” from your atlas?`)) { places=places.filter(p=>p.id!==place.id); persist(); updateMarkers(); showToast('Place removed from your atlas.'); } });
    item.append(marker,copy,more);
    item.addEventListener('click', () => { map.flyTo([place.lat,place.lng], Math.max(map.getZoom(),13), {duration:.8}); markerLayers.get(place.id)?.openPopup(); if (window.innerWidth <= 640) document.getElementById('sidebar').classList.remove('open'); });
    list.append(item);
  });
}
function showToast(message) { const el=document.getElementById('toast'); el.textContent=message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove('show'),2600); }
function openEditor(place) { openPlaceDialog({lat:place.lat,lng:place.lng},place); }
function openPlaceDialog(coords, place=null) {
  selectedCoords=coords;
  document.getElementById('place-id').value=place?.id || '';
  document.getElementById('place-lat').value=coords.lat;
  document.getElementById('place-lng').value=coords.lng;
  document.getElementById('place-name').value=place?.name || '';
  document.getElementById('place-notes').value=place?.notes || '';
  document.querySelector(`input[name="place-type"][value="${place?.type || 'favorite'}"]`).checked=true;
  document.getElementById('dialog-title').textContent=place ? 'Make it yours.' : 'A place to remember.';
  document.getElementById('dialog-eyebrow').textContent=place ? 'EDIT YOUR ATLAS' : 'ADD TO YOUR ATLAS';
  document.getElementById('save-place').innerHTML=place ? 'Save changes <span>↗</span>' : 'Save to my atlas <span>↗</span>';
  const coordsLabel=`${coords.lat.toFixed(4)}°, ${coords.lng.toFixed(4)}°`;
  document.getElementById('dialog-location').textContent=place?.locationName ? `${place.locationName} · ${coordsLabel}` : coordsLabel;
  document.getElementById('place-dialog').showModal();
  setTimeout(()=>document.getElementById('place-name').focus(),80);
}
map.on('click', event => { if (window.innerWidth <= 640) document.getElementById('sidebar').classList.remove('open'); openPlaceDialog(event.latlng); });
map.on('zoomend moveend', updateScaleText);
function updateScaleText() {
  const px=map.getSize().x/2, center=map.getCenter(), a=map.containerPointToLatLng([map.getSize().x/2, map.getSize().y/2]), b=map.containerPointToLatLng([map.getSize().x/2+px,map.getSize().y/2]);
  const meters=map.distance(a,b); document.getElementById('scale-label').textContent=meters>=1000?`${(meters/1000).toFixed(meters>10000?0:1)} km`:`${Math.round(meters)} m`;
}
document.getElementById('place-form').addEventListener('submit', event => {
  event.preventDefault(); const id=document.getElementById('place-id').value || (crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`);
  const existing=places.find(p=>p.id===id);
  const record={id,name:document.getElementById('place-name').value.trim(),notes:document.getElementById('place-notes').value.trim(),type:document.querySelector('input[name="place-type"]:checked').value,lat:Number(document.getElementById('place-lat').value),lng:Number(document.getElementById('place-lng').value),locationName:existing?.locationName || '',createdAt:existing?.createdAt || new Date().toISOString()};
  if (!record.name) return;
  places=places.filter(p=>p.id!==id); places.push(record); persist(); updateMarkers(); document.getElementById('place-dialog').close(); map.flyTo([record.lat,record.lng],Math.max(map.getZoom(),12),{duration:.7}); showToast(existing?'Your place has been updated.':'Saved to your atlas.');
  loadNearby(record.lat,record.lng,record.name);
});
function closeDialog(){document.getElementById('place-dialog').close()}
document.getElementById('dialog-close').addEventListener('click',closeDialog);
document.getElementById('cancel-place').addEventListener('click',closeDialog);
document.getElementById('theme-toggle').addEventListener('click',()=>setTheme(!darkMode));
document.getElementById('world-view').addEventListener('click',()=>map.flyTo([-5,15],2,{duration:.8}));
document.querySelectorAll('.collection-tab').forEach(tab=>tab.addEventListener('click',()=>{activeFilter=tab.dataset.filter;document.querySelectorAll('.collection-tab').forEach(t=>{const selected=t===tab;t.classList.toggle('active',selected);t.setAttribute('aria-selected',selected)});renderPlaces()}));
document.getElementById('open-sidebar').addEventListener('click',()=>document.getElementById('sidebar').classList.add('open'));
document.getElementById('close-sidebar').addEventListener('click',()=>document.getElementById('sidebar').classList.remove('open'));
document.getElementById('locate-button').addEventListener('click',()=>{if(!navigator.geolocation){showToast('Location is not available in this browser.');return}navigator.geolocation.getCurrentPosition(pos=>map.flyTo([pos.coords.latitude,pos.coords.longitude],13,{duration:1}),()=>showToast('Could not access location. Check your browser permissions.'),{enableHighAccuracy:true,timeout:10000})});

const searchInput=document.getElementById('search-input'), searchResults=document.getElementById('search-results');
document.getElementById('search-form').addEventListener('submit',e=>{e.preventDefault();searchPlaces(searchInput.value.trim())});
searchInput.addEventListener('input',()=>{clearTimeout(searchTimer);const q=searchInput.value.trim();if(q.length<3){searchResults.hidden=true;return}searchTimer=setTimeout(()=>searchPlaces(q),500)});
async function searchPlaces(query) {
  if(!query)return; searchResults.hidden=false;searchResults.replaceChildren();const loading=document.createElement('div');loading.className='search-empty';loading.textContent='Finding places…';searchResults.append(loading);
  try {const response=await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(query)}`,{headers:{'Accept-Language':navigator.language||'en'}});if(!response.ok)throw new Error('Search unavailable');const results=await response.json();searchResults.replaceChildren();if(!results.length){const empty=document.createElement('div');empty.className='search-empty';empty.textContent='No places found. Try another search.';searchResults.append(empty);return}
    results.forEach(result=>{const button=document.createElement('button');button.type='button';button.className='search-result';const name=document.createElement('strong');name.textContent=result.name||result.display_name.split(',')[0];const detail=document.createElement('small');detail.textContent=result.display_name;button.append(name,detail);button.addEventListener('click',()=>{const lat=Number(result.lat),lng=Number(result.lon);map.flyTo([lat,lng],Math.max(11,Number(result.type==='country'?5:12)),{duration:.8});searchResults.hidden=true;searchInput.value='';if(result.type==='city'||result.type==='town'||result.type==='village'||result.type==='country'){const title=result.name||result.display_name.split(',')[0];openPlaceDialog({lat,lng},{lat,lng,name:title,notes:'',type:'wishlist',locationName:result.display_name})}});searchResults.append(button)});
  }catch{searchResults.replaceChildren();const error=document.createElement('div');error.className='search-empty';error.textContent='Search could not connect. Please try again.';searchResults.append(error)}
}
document.addEventListener('click',event=>{if(!event.target.closest('.search-form')&&!event.target.closest('.search-results'))searchResults.hidden=true});

async function loadNearby(lat,lng,placeName='this spot') {
  const card=document.getElementById('nearby-card'), list=document.getElementById('nearby-list');card.hidden=false;document.getElementById('nearby-subtitle').textContent=`A few ideas around ${placeName}.`;list.replaceChildren();const loading=document.createElement('div');loading.className='nearby-row';loading.textContent='Looking around…';list.append(loading);
  const query=`[out:json][timeout:12];(node["amenity"~"restaurant|cafe|bar|fast_food|museum|arts_centre|marketplace"](around:1300,${lat},${lng});way["amenity"~"restaurant|cafe|bar|fast_food|museum|arts_centre|marketplace"](around:1300,${lat},${lng});node["tourism"~"attraction|museum|viewpoint|gallery|artwork"](around:1300,${lat},${lng});way["tourism"~"attraction|museum|viewpoint|gallery|artwork"](around:1300,${lat},${lng}););out center tags 12;`;
  try{const response=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:`data=${encodeURIComponent(query)}`});if(!response.ok)throw new Error();const data=await response.json();list.replaceChildren();const candidates=(data.elements||[]).filter(item=>item.tags?.name).slice(0,8);if(!candidates.length){const empty=document.createElement('div');empty.className='nearby-row';empty.textContent='No mapped places nearby yet. Try another pin or explore the map.';list.append(empty);return}
    candidates.forEach(item=>{const itemLat=Number(item.lat??item.center?.lat),itemLng=Number(item.lon??item.center?.lon),tags=item.tags;const type=tags.amenity||tags.tourism||'place';const row=document.createElement('div');row.className='nearby-row';const emoji=document.createElement('span');emoji.className='nearby-emoji';emoji.textContent=/restaurant|fast_food|marketplace/.test(type)?'🍽':/cafe/.test(type)?'☕':/museum|gallery|artwork/.test(type)?'🏛':/viewpoint|attraction/.test(type)?'✧':'⌖';const copy=document.createElement('div');const name=document.createElement('strong');name.textContent=tags.name;const meta=document.createElement('small');meta.textContent=type.replaceAll('_',' ');copy.append(name,meta);const button=document.createElement('button');button.type='button';button.textContent='View';button.addEventListener('click',()=>{map.flyTo([itemLat,itemLng],16,{duration:.7});L.popup().setLatLng([itemLat,itemLng]).setContent(`<div class="popup-title">${safeText(tags.name)}</div><div class="popup-note">${safeText(type.replaceAll('_',' '))} · OpenStreetMap</div>`).openOn(map)});row.append(emoji,copy,button);list.append(row)});
  }catch{list.replaceChildren();const empty=document.createElement('div');empty.className='nearby-row';empty.textContent='Nearby suggestions are taking a rest. Please try again in a moment.';list.append(empty)}
}
document.getElementById('close-nearby').addEventListener('click',()=>document.getElementById('nearby-card').hidden=true);

document.getElementById('export-button').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({app:'Atlas',version:1,places},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='my-atlas-places.json';a.click();URL.revokeObjectURL(url);showToast('Your atlas backup is ready.')});
document.getElementById('import-button').addEventListener('click',()=>document.getElementById('import-input').click());
document.getElementById('import-input').addEventListener('change',async event=>{const file=event.target.files?.[0];if(!file)return;try{const data=JSON.parse(await file.text());const imported=Array.isArray(data)?data:data.places;if(!Array.isArray(imported))throw new Error();const valid=imported.filter(p=>p&&typeof p.name==='string'&&Number.isFinite(Number(p.lat))&&Number.isFinite(Number(p.lng))).map(p=>({...p,id:typeof p.id==='string'?p.id:(crypto.randomUUID?.()||`${Date.now()}-${Math.random()}`),type:p.type==='wishlist'?'wishlist':'favorite',lat:Number(p.lat),lng:Number(p.lng)}));const ids=new Set(places.map(p=>p.id));places.push(...valid.filter(p=>!ids.has(p.id)));persist();updateMarkers();showToast(`Imported ${valid.length} place${valid.length===1?'':'s'}.`)}catch{showToast('That file does not look like an Atlas backup.')}event.target.value=''});

setTheme(darkMode);renderPlaces();updateMarkers();updateScaleText();
if('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./service-worker.js').catch(()=>{});
