import { PIN_STYLE, pinSvg, type PinKind } from "./mapPins";

/**
 * Leaflet page shown in a WebView. The app drives it with
 * `window.hnMap.setPoints(points, stageKey, showDone, showPending)`,
 * `window.hnMap.showMe(lat, lng)` and `window.hnMap.fitAll()`, and it posts
 * `{ type: "select", id }` back when a pin is tapped.
 */
export function buildCustomerMapHtml() {
  const pins: Record<PinKind, string> = { customer: pinSvg("customer"), done: pinSvg("done"), pending: pinSvg("pending") };
  const colors = { customer: PIN_STYLE.customer.color, done: PIN_STYLE.done.color, pending: PIN_STYLE.pending.color };
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<style>
  html, body, #map { margin: 0; padding: 0; height: 100%; width: 100%; background: #eef0f3; }
  .leaflet-control-attribution { font-size: 9px; }
  .pin { position: relative; }
  .pin svg { overflow: visible; }
  .label { display: none; position: absolute; left: 30px; top: 8px; max-width: 150px; overflow: hidden; text-overflow: ellipsis;
    white-space: nowrap; padding: 2px 7px; border-left: 3px solid; border-radius: 6px; background: rgba(255,255,255,.96);
    color: #0f172a; font: 600 11px/1.4 -apple-system, Roboto, sans-serif; box-shadow: 0 2px 6px rgba(15,23,42,.18); }
  .show-labels .label { display: block; }
  .me { width: 16px; height: 16px; border-radius: 50%; background: #2563eb; border: 3px solid #fff; box-shadow: 0 0 0 6px rgba(37,99,235,.2); }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
  var PINS = ${JSON.stringify(pins)};
  var COLORS = ${JSON.stringify(colors)};
  var ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services';
  // Shown when there are no pins to fit. The map itself moves and zooms freely.
  var INDIA = L.latLngBounds([5.5, 67.5], [37.8, 98]);
  var map = L.map('map', { zoomControl: false, minZoom: 3, maxZoom: 19, worldCopyJump: true }).fitBounds(INDIA);
  // Pins that arrived before the WebView had its size: fit them once it does.
  var refit = false;
  map.on('resize', function () { if (refit) window.hnMap.fitAll(); });
  var layers = {
    clean: L.layerGroup([
      L.tileLayer(ESRI + '/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', { maxNativeZoom: 16, maxZoom: 19, attribution: 'Esri, OpenStreetMap' }),
      L.tileLayer(ESRI + '/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', { maxNativeZoom: 16, maxZoom: 19 })
    ]),
    street: L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: 'OpenStreetMap' }),
    satellite: L.tileLayer(ESRI + '/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Esri' })
  };
  var current = 'clean';
  layers.clean.addTo(map);
  var markers = L.layerGroup().addTo(map);
  var me = null;
  var lastPoints = [];

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function post(msg) { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(msg)); }
  function updateLabels() { document.getElementById('map').classList.toggle('show-labels', map.getZoom() >= 15); }
  map.on('zoomend', updateLabels);

  window.hnMap = {
    setPoints: function (points, stageKey, showDone, showPending, fit) {
      markers.clearLayers();
      lastPoints = [];
      points.forEach(function (p) {
        // One bad location must not stop the other pins.
        if (typeof p.lat !== 'number' || typeof p.lng !== 'number' || !isFinite(p.lat + p.lng)) return;
        var done = stageKey ? p.done.indexOf(stageKey) >= 0 : false;
        if (stageKey && ((done && !showDone) || (!done && !showPending))) return;
        var kind = !stageKey ? 'customer' : done ? 'done' : 'pending';
        var name = p.name || p.bpNo || '';
        var html = '<div class="pin">' + PINS[kind] + (name ? '<span class="label" style="border-color:' + COLORS[kind] + '">' + esc(name) + '</span>' : '') + '</div>';
        var icon = L.divIcon({ className: '', html: html, iconSize: [34, 46], iconAnchor: [17, 43] });
        L.marker([p.lat, p.lng], { icon: icon }).on('click', function () { post({ type: 'select', id: p.id }); }).addTo(markers);
        lastPoints.push([p.lat, p.lng]);
      });
      if (fit) window.hnMap.fitAll();
    },
    fitAll: function () {
      var size = map.getSize();
      refit = !size.x || !size.y;
      if (refit) return;
      if (lastPoints.length) map.fitBounds(lastPoints, { padding: [48, 48], maxZoom: 17 });
      else map.fitBounds(INDIA);
    },
    showMe: function (lat, lng) {
      if (me) me.setLatLng([lat, lng]);
      else me = L.marker([lat, lng], { icon: L.divIcon({ className: '', html: '<div class="me"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }), zIndexOffset: 1000 }).addTo(map);
      map.setView([lat, lng], Math.max(map.getZoom(), 16));
    },
    setLayer: function (name) {
      if (!layers[name] || name === current) return;
      map.removeLayer(layers[current]);
      layers[name].addTo(map);
      current = name;
    },
    focus: function (lat, lng) { map.setView([lat, lng], Math.max(map.getZoom(), 17)); }
  };
  updateLabels();
  post({ type: 'ready' });
</script>
</body>
</html>`;
}
