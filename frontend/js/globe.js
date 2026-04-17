'use strict';

const LOCATIONS = {
  'WORLDWIDE':      { lat: 0,    lng: 0,      label: 'Worldwide' },
  'UNITED STATES':  { lat: 39.5, lng: -98.3,  label: 'United States' },
  'CANADA':         { lat: 56.1, lng: -106.3, label: 'Canada' },
  'CHINA':          { lat: 35.9, lng: 104.2,  label: 'China' },
  'RUSSIA':         { lat: 61.5, lng: 105.3,  label: 'Russia' },
  'MIDDLE EAST':    { lat: 29.3, lng: 42.5,   label: 'Middle East' },
  'EUROPE':         { lat: 54.5, lng: 15.2,   label: 'Europe' },
  'UKRAINE':        { lat: 48.4, lng: 31.2,   label: 'Ukraine' },
  'IRAN':           { lat: 32.4, lng: 53.7,   label: 'Iran' },
  'TAIWAN':         { lat: 23.7, lng: 121.0,  label: 'Taiwan' },
  'NORTH KOREA':    { lat: 40.3, lng: 127.5,  label: 'North Korea' },
  'ISRAEL':         { lat: 31.0, lng: 34.9,   label: 'Israel' },
  'ASIA':           { lat: 34.0, lng: 100.6,  label: 'Asia' },
  'AFRICA':         { lat: 8.8,  lng: 26.8,   label: 'Africa' },
  'LATIN AMERICA':  { lat: -8.8, lng: -55.5,  label: 'Latin America' },
};

// Save globe.gl constructor before we overwrite the Globe name below
const _GlobeLib = window.Globe;

const Globe = (() => {
  let g = null; // globe.gl instance
  let onLocationSelect = null;
  let hotspotsMap = new Map(); // locationKey → { lat, lng, color, radius, maxConf }
  let dimmedActive = false;
  let activeLocationKey = null;

  // ── helpers ─────────────────────────────────────────────────────────────

  function confidenceColor(conf) {
    if (conf >= 75) return '#ff6b6b';
    if (conf >= 50) return '#f59e0b';
    if (conf >= 25) return '#ffc174';
    return '#b4c5ff';
  }

  function confidenceRadius(conf) {
    if (conf >= 75) return 1.2;
    if (conf >= 50) return 1.0;
    if (conf >= 25) return 0.8;
    return 0.6;
  }

  function pointsArray() {
    return Array.from(hotspotsMap.entries()).map(([key, d]) => ({
      location: key, lat: d.lat, lng: d.lng,
      color: d.color, radius: d.radius, maxConf: d.maxConf,
    }));
  }

  function refreshPoints() {
    if (!g) return;
    g.pointsData(pointsArray());
  }

  // ── init ─────────────────────────────────────────────────────────────────

  function init(onLocationSelectCb) {
    onLocationSelect = onLocationSelectCb;
    const container = document.getElementById('globe-canvas');
    if (!container || !_GlobeLib) {
      console.error('[globe] Container or Globe.GL not found');
      return;
    }

    g = _GlobeLib()
      .globeImageUrl('//cdn.jsdelivr.net/npm/three-globe/example/img/earth-night.jpg')
      .bumpImageUrl('//cdn.jsdelivr.net/npm/three-globe/example/img/earth-topology.png')
      .backgroundColor('rgba(0,0,0,0)')
      .showAtmosphere(true)
      .atmosphereColor('#1a4a8a')
      .atmosphereAltitude(0.14)
      // Points layer
      .pointsData([])
      .pointColor(d => dimmedActive && d.location !== activeLocationKey
        ? 'rgba(100,116,139,0.2)'
        : d.color)
      .pointAltitude(0.025)
      .pointRadius(d => d.radius)
      .pointResolution(16)
      .pointsMerge(false)
      .onPointClick(d => selectLocation(d.location))
      .pointLabel(d =>
        `<div style="font-family:'IBM Plex Mono',monospace;font-size:10px;` +
        `color:#ffc174;background:#0a0e14cc;padding:3px 8px;` +
        `border:1px solid rgba(245,158,11,0.3);letter-spacing:0.1em">${d.location}</div>`)
      // Rings layer for flash effects
      .ringsData([])
      .ringColor(() => '#fde68a')
      .ringMaxRadius(3.5)
      .ringPropagationSpeed(2)
      .ringRepeatPeriod(900)
      (container);

    g.controls().autoRotate      = true;
    g.controls().autoRotateSpeed = 0.25;
    g.controls().enableZoom      = false;
    g.controls().enablePan       = false;

    g.pointOfView({ lat: 20, lng: 10, altitude: 2.5 });

    // Coordinate overlays
    const tlEl = document.getElementById('globe-coords-tl');
    const brEl = document.getElementById('globe-coords-br');
    if (tlEl) tlEl.innerHTML = 'LAT: 34.05° N<br>LONG: 118.24° W<br>ALT: 24,000 KM';
    if (brEl) brEl.innerHTML = 'SCAN_RATE: 124.5 Hz<br>DATA_THROUGHPUT: 1.2 PB/S<br>OBJECTS: 4,219';

    bindSearchInput();
    bindLocationPills();

    window.addEventListener('resize', () => {
      if (!g) return;
      g.width(container.clientWidth).height(container.clientHeight);
    });
  }

  // ── hotspots ─────────────────────────────────────────────────────────────

  function buildHotspotsFromPredictions(predictions) {
    const byLocation = new Map();
    predictions.forEach(p => {
      (p.locations || []).forEach(loc => {
        if (loc === 'WORLDWIDE' || !LOCATIONS[loc]) return;
        if (!byLocation.has(loc)) byLocation.set(loc, []);
        byLocation.get(loc).push(p);
      });
    });

    hotspotsMap.clear();
    byLocation.forEach((preds, loc) => {
      const maxConf = Math.max(...preds.map(p => p.confidence || 0));
      const coords  = LOCATIONS[loc];
      hotspotsMap.set(loc, {
        lat: coords.lat, lng: coords.lng,
        color: confidenceColor(maxConf),
        radius: confidenceRadius(maxConf),
        maxConf,
      });
    });

    refreshPoints();
  }

  function createHotspot(locationKey, predictions) {
    if (locationKey === 'WORLDWIDE' || !LOCATIONS[locationKey]) return;
    const maxConf = Math.max(...predictions.map(p => p.confidence || 0), 0);
    const coords  = LOCATIONS[locationKey];
    hotspotsMap.set(locationKey, {
      lat: coords.lat, lng: coords.lng,
      color: confidenceColor(maxConf),
      radius: confidenceRadius(maxConf),
      maxConf,
    });
    refreshPoints();
  }

  function updateHotspot(locationKey, newConf) {
    const existing = hotspotsMap.get(locationKey);
    if (!existing) return;
    existing.color  = confidenceColor(newConf);
    existing.radius = confidenceRadius(newConf);
    existing.maxConf = newConf;
    refreshPoints();
  }

  function flashHotspot(locationKey) {
    if (!g || !hotspotsMap.has(locationKey)) return;
    const d = hotspotsMap.get(locationKey);
    g.ringsData([{ lat: d.lat, lng: d.lng }]);
    setTimeout(() => { if (g) g.ringsData([]); }, 2700);
  }

  function dimOtherHotspots(activeLocation) {
    dimmedActive     = true;
    activeLocationKey = activeLocation;
    refreshPoints();
  }

  function resetHotspotOpacity() {
    dimmedActive     = false;
    activeLocationKey = null;
    refreshPoints();
  }

  // ── location selection ────────────────────────────────────────────────────

  function selectLocation(locationKey) {
    if (!LOCATIONS[locationKey]) return;
    updateViewingLabel(locationKey);
    updateActivePill(locationKey);
    if (typeof onLocationSelect === 'function') onLocationSelect(locationKey);

    if (!g) return;

    if (locationKey === 'WORLDWIDE') {
      g.controls().autoRotate = true;
      g.controls().enabled = false;
      g.pointOfView({ lat: 20, lng: 10, altitude: 2.5 }, 1000);
      setTimeout(() => { if (g) g.controls().enabled = true; }, 1050);
      return;
    }

    const loc = LOCATIONS[locationKey];
    // Disable OrbitControls during animation so it doesn't override pointOfView
    g.controls().autoRotate = false;
    g.controls().enabled = false;
    g.pointOfView({ lat: loc.lat, lng: loc.lng, altitude: 2.0 }, 1000);
    setTimeout(() => { if (g) g.controls().enabled = true; }, 1050);
  }

  // ── UI helpers ────────────────────────────────────────────────────────────

  function updateViewingLabel(locationKey) {
    const el = document.getElementById('globe-viewing-label');
    if (!el) return;
    if (locationKey === 'WORLDWIDE') {
      el.textContent = '';
      el.classList.remove('visible');
    } else {
      el.textContent = `VIEWING: ${LOCATIONS[locationKey]?.label?.toUpperCase() || locationKey}`;
      el.classList.add('visible');
    }
  }

  function updateActivePill(locationKey) {
    document.querySelectorAll('.location-pill').forEach(p => {
      p.classList.toggle('active', p.dataset.location === locationKey);
    });
  }

  function bindSearchInput() {
    const input    = document.getElementById('location-search');
    const dropdown = document.getElementById('location-autocomplete');
    const clearBtn = document.getElementById('location-search-clear');
    if (!input || !dropdown) return;

    input.addEventListener('input', () => {
      const q = input.value.toUpperCase().trim();
      if (!q) { dropdown.innerHTML = ''; return; }
      const matches = Object.keys(LOCATIONS).filter(k =>
        k.includes(q) || LOCATIONS[k].label.toUpperCase().includes(q)
      ).slice(0, 8);
      dropdown.innerHTML = matches.length
        ? matches.map(k =>
            `<div class="autocomplete-item" data-location="${k}">${LOCATIONS[k].label}</div>`
          ).join('')
        : '<div class="autocomplete-item" style="color:var(--text-muted);cursor:default">No locations match</div>';
    });

    dropdown.addEventListener('click', e => {
      const item = e.target.closest('.autocomplete-item');
      if (!item || !item.dataset.location) return;
      input.value = LOCATIONS[item.dataset.location]?.label || item.dataset.location;
      dropdown.innerHTML = '';
      selectLocation(item.dataset.location);
    });

    clearBtn?.addEventListener('click', () => {
      input.value = ''; dropdown.innerHTML = '';
      selectLocation('WORLDWIDE');
    });

    document.addEventListener('click', e => {
      if (!input.contains(e.target) && !dropdown.contains(e.target)) dropdown.innerHTML = '';
    });
  }

  function bindLocationPills() {
    document.addEventListener('click', e => {
      const pill = e.target.closest('.location-pill');
      if (pill && pill.dataset.location) selectLocation(pill.dataset.location);
    });
  }

  // ── public API ────────────────────────────────────────────────────────────

  return {
    init,
    createHotspot,
    buildHotspotsFromPredictions,
    updateHotspot,
    flashHotspot,
    selectLocation,
    dimOtherHotspots,
    resetHotspotOpacity,
    LOCATIONS,
  };
})();
