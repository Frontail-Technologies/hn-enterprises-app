import { PIN_STYLE, pinSvg, type PinKind } from "./mapPins";

/**
 * Leaflet page shown in a WebView. The app drives it with
 * `window.hnMap.setPoints(points, stageKey, showDone, showPending)`,
 * `window.hnMap.showMe(lat, lng)` and `window.hnMap.fitAll()`, and it posts
 * `{ type: "select", id }` back when a pin is tapped.
 */
export function buildCustomerMapHtml() {
  // Each pin is one shared picture (an <img> the WebView decodes once), not a full SVG with its
  // own gradients copied into every marker: hundreds of inline SVGs made the map hang.
  const url = (kind: PinKind) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(pinSvg(kind))}`;
  const pins: Record<PinKind, string> = { customer: url("customer"), done: url("done"), pending: url("pending") };
  const colors = { customer: PIN_STYLE.customer.color, done: PIN_STYLE.done.color, pending: PIN_STYLE.pending.color };
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<style>
  html, body, #map { margin: 0; padding: 0; height: 100%; width: 100%; background: #eef0f3; }
  .leaflet-control-attribution { font-size: 9px; }
  .label { display: inline-block; max-width: 150px; overflow: hidden; text-overflow: ellipsis; pointer-events: none;
    white-space: nowrap; padding: 2px 7px; border-left: 3px solid; border-radius: 6px; background: rgba(255,255,255,.96);
    color: #0f172a; font: 600 11px/1.4 -apple-system, Roboto, sans-serif; box-shadow: 0 2px 6px rgba(15,23,42,.18); }
  .cluster { display: flex; align-items: center; justify-content: center; border-radius: 50%; background: #f97316; color: #fff;
    font: 700 13px/1 -apple-system, Roboto, sans-serif; border: 3px solid rgba(255,255,255,.92);
    box-shadow: 0 0 0 4px rgba(249,115,22,.3), 0 3px 8px rgba(15,23,42,.25); box-sizing: border-box; }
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
  // One <img> per pin; the same three icons are shared by every marker.
  var ICONS = {};
  Object.keys(PINS).forEach(function (kind) { ICONS[kind] = L.icon({ iconUrl: PINS[kind], iconSize: [34, 46], iconAnchor: [17, 43] }); });
  // As the admin panel's map: pins close together on screen are one round badge with how many
  // (tap: zoom in); from SPREAD_ZOOM every pin shows, pins on the very same spot fanned out in a
  // ring. Only what is on screen is drawn, and names (zoom 16+) only where they hit nothing.
  var SPREAD_ZOOM = 18, CLUSTER_PX = 52, LABEL_ZOOM = 16;
  map.createPane('labels').style.zIndex = 590;
  var labels = L.layerGroup().addTo(map);
  var all = [];
  var me = null;
  var lastPoints = [];
  var queued = false;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function post(msg) { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(msg)); }
  function overlaps(a, b) { return a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1; }
  function clusterIcon(count) {
    var size = count < 10 ? 34 : count < 100 ? 40 : 46;
    return L.divIcon({ className: '', html: '<div class="cluster" style="width:' + size + 'px;height:' + size + 'px">' + count + '</div>', iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
  }

  function render() {
    queued = false;
    var zoom = map.getZoom();
    var view = map.getBounds().pad(0.25);
    var visible = all.filter(function (p) { return view.contains([p.lat, p.lng]); });
    var items = [];
    if (zoom >= SPREAD_ZOOM) {
      var bySpot = {};
      visible.forEach(function (p) { var k = p.lat.toFixed(6) + ',' + p.lng.toFixed(6); (bySpot[k] = bySpot[k] || []).push(p); });
      Object.keys(bySpot).forEach(function (k) {
        var group = bySpot[k];
        group.forEach(function (p, i) {
          if (group.length === 1) { items.push({ pin: p, at: L.latLng(p.lat, p.lng) }); return; }
          var c = map.project([p.lat, p.lng], zoom), a = (2 * Math.PI * i) / group.length;
          items.push({ pin: p, at: map.unproject(c.add(L.point(Math.cos(a) * 28, Math.sin(a) * 28)), zoom) });
        });
      });
    } else {
      // Greedy by distance on screen, looked up in a grid of CLUSTER_PX cells.
      var groups = [], cells = {};
      visible.forEach(function (p) {
        var at = map.project([p.lat, p.lng], zoom);
        var cx = Math.floor(at.x / CLUSTER_PX), cy = Math.floor(at.y / CLUSTER_PX), found = null;
        for (var dx = -1; dx <= 1 && !found; dx++) for (var dy = -1; dy <= 1 && !found; dy++) {
          (cells[(cx + dx) + ':' + (cy + dy)] || []).some(function (g) { if (g.at.distanceTo(at) < CLUSTER_PX) { found = g; return true; } return false; });
        }
        if (found) { found.points.push(p); return; }
        var g = { at: at, points: [p] };
        groups.push(g);
        (cells[cx + ':' + cy] = cells[cx + ':' + cy] || []).push(g);
      });
      groups.forEach(function (g) {
        if (g.points.length === 1) { items.push({ pin: g.points[0], at: L.latLng(g.points[0].lat, g.points[0].lng) }); return; }
        var lat = 0, lng = 0;
        g.points.forEach(function (p) { lat += p.lat; lng += p.lng; });
        items.push({ cluster: g.points, at: L.latLng(lat / g.points.length, lng / g.points.length) });
      });
    }

    // Built off the map and added in one go, so the page lays out once.
    map.removeLayer(markers);
    markers = L.layerGroup();
    var taken = [];
    items.forEach(function (item) {
      var s = map.latLngToContainerPoint(item.at);
      if (item.cluster) {
        var pts = item.cluster;
        L.marker(item.at, { icon: clusterIcon(pts.length), keyboard: false }).on('click', function () {
          var b = L.latLngBounds(pts.map(function (p) { return [p.lat, p.lng]; }));
          if (b.getNorthEast().equals(b.getSouthWest())) map.setView(b.getCenter(), SPREAD_ZOOM);
          else map.fitBounds(b, { padding: [60, 60], maxZoom: SPREAD_ZOOM });
        }).addTo(markers);
        taken.push({ x1: s.x - 23, x2: s.x + 23, y1: s.y - 23, y2: s.y + 23 });
      } else {
        var p = item.pin;
        L.marker(item.at, { icon: ICONS[p.kind], keyboard: false }).on('click', function () { post({ type: 'select', id: p.id }); }).addTo(markers);
        taken.push({ x1: s.x - 15, x2: s.x + 15, y1: s.y - 43, y2: s.y });
      }
    });
    markers.addTo(map);

    labels.clearLayers();
    if (zoom < LABEL_ZOOM) return;
    items.forEach(function (item) {
      if (!item.pin || !item.pin.name) return;
      var s = map.latLngToContainerPoint(item.at);
      var w = Math.min(150, item.pin.name.length * 6.6 + 18);
      var box = { x1: s.x + 13, x2: s.x + 13 + w, y1: s.y - 35, y2: s.y - 15 };
      var own = { x1: s.x - 15, x2: s.x + 15, y1: s.y - 43, y2: s.y };
      if (taken.some(function (t) { return !(t.x1 === own.x1 && t.y1 === own.y1) && overlaps(box, t); })) return;
      taken.push(box);
      var html = '<span class="label" style="border-color:' + COLORS[item.pin.kind] + '">' + esc(item.pin.name) + '</span>';
      L.marker(item.at, { icon: L.divIcon({ className: '', html: html, iconSize: null, iconAnchor: [-13, 35] }), interactive: false, keyboard: false, pane: 'labels' }).addTo(labels);
    });
  }
  function queueRender() { if (queued) return; queued = true; requestAnimationFrame(render); }
  map.on('zoomend moveend', queueRender);

  window.hnMap = {
    setPoints: function (points, stageKey, showDone, showPending, fit) {
      all = [];
      lastPoints = [];
      points.forEach(function (p) {
        // One bad location must not stop the other pins.
        if (typeof p.lat !== 'number' || typeof p.lng !== 'number' || !isFinite(p.lat + p.lng)) return;
        var done = stageKey ? p.done.indexOf(stageKey) >= 0 : false;
        if (stageKey && ((done && !showDone) || (!done && !showPending))) return;
        var kind = !stageKey ? 'customer' : done ? 'done' : 'pending';
        all.push({ id: p.id, lat: p.lat, lng: p.lng, kind: kind, name: p.name || p.bpNo || '' });
        lastPoints.push([p.lat, p.lng]);
      });
      if (fit) window.hnMap.fitAll();
      render();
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
  post({ type: 'ready' });
</script>
</body>
</html>`;
}
