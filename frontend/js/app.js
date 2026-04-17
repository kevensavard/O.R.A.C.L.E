'use strict';

let predictions = [];
let currentLocation = 'WORLDWIDE';
let currentTimeframe = 'ALL';

// ── Ambient background canvas ────────────────────────────────────────────────
function initAmbientBg() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H, particles;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function makeParticles() {
    particles = Array.from({ length: 45 }, () => ({
      x:  Math.random() * W,
      y:  Math.random() * H,
      r:  Math.random() * 1.2 + 0.3,
      vx: (Math.random() - 0.5) * 0.14,
      vy: (Math.random() - 0.5) * 0.14,
      a:  Math.random() * 0.35 + 0.08,
    }));
  }

  function tick() {
    ctx.clearRect(0, 0, W, H);
    for (const p of particles) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(212,168,50,${p.a})`;
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }

  resize(); makeParticles(); tick();
  window.addEventListener('resize', () => { resize(); makeParticles(); });
}

// ── Spotlight entrance animation ─────────────────────────────────────────────
function runEntranceAnimation() {
  const header      = document.getElementById('oracle-header');
  const eventsPanel = document.getElementById('events-panel');
  const globePanel  = document.getElementById('globe-panel');
  const predsPanel  = document.getElementById('predictions-panel');
  const footer      = document.getElementById('stats-bar');

  if (header)      header.classList.add('entrance-hidden-top');
  if (eventsPanel) eventsPanel.classList.add('entrance-hidden-left');
  if (globePanel)  globePanel.style.opacity = '0';
  if (predsPanel)  predsPanel.classList.add('entrance-hidden-right');
  if (footer)      footer.classList.add('entrance-hidden-bottom');

  requestAnimationFrame(() => {
    if (globePanel) {
      globePanel.style.transition = 'opacity 1.2s ease';
      globePanel.style.opacity = '1';
    }
  });

  setTimeout(() => {
    if (header) header.classList.add('entrance-reveal');
  }, 200);

  setTimeout(() => {
    if (eventsPanel) eventsPanel.classList.add('entrance-reveal');
    if (predsPanel)  predsPanel.classList.add('entrance-reveal');
  }, 400);

  setTimeout(() => {
    if (footer) footer.classList.add('entrance-reveal');
  }, 600);
}

// ── UTC Clock ────────────────────────────────────────────────────────────────
function startClock() {
  const el = document.getElementById('utc-clock');
  if (!el) return;
  const tick = () => {
    const now = new Date();
    el.textContent = `UTC ${now.toUTCString().slice(17, 25)}`;
  };
  tick();
  setInterval(tick, 1000);
}

// ── Location filter — dramatic animation ─────────────────────────────────────
let filterAnimating = false;

function filterPredictions(location) {
  currentLocation = location;

  // Dim/reset globe hotspots based on filter
  if (typeof Globe !== 'undefined') {
    if (location === 'WORLDWIDE') {
      Globe.resetHotspotOpacity();
    } else {
      Globe.dimOtherHotspots(location);
    }
  }

  // Update location badge
  const badge = document.getElementById('location-filter-badge');
  if (badge) {
    if (location === 'WORLDWIDE') {
      badge.classList.add('hidden');
    } else {
      badge.textContent = `${Globe.LOCATIONS[location]?.label || location}  ×`;
      badge.classList.remove('hidden');
    }
  }

  applyFilters();
}

function updateCountLabel(location, matchCount, total) {
  const countEl = document.getElementById('predictions-count');
  if (!countEl) return;
  if (location === 'WORLDWIDE') {
    countEl.textContent = `${total} PREDICTIONS`;
  } else {
    countEl.textContent = `${matchCount} OF ${total} MATCH`;
  }
}

function showLocationEmptyState(location, matchCount) {
  const existing = document.getElementById('location-empty-state');
  if (existing) existing.remove();

  if (location === 'WORLDWIDE' || matchCount > 0) return;

  const grid = document.getElementById('predictions-grid');
  if (!grid) return;

  const locLabel = Globe.LOCATIONS[location]?.label || location;
  const el = document.createElement('div');
  el.id = 'location-empty-state';
  el.innerHTML = `
    <div style="
      grid-column: 1 / -1;
      display: flex; flex-direction: column; align-items: center;
      padding: 48px 24px; gap: 12px; text-align: center;
    ">
      <div style="font-size: 28px; opacity: 0.2">◎</div>
      <div style="font-size: 12px; color: var(--text-muted); letter-spacing: 0.15em">
        NO TRACKED PREDICTIONS FOR ${locLabel.toUpperCase()}
      </div>
      <div style="font-size: 10px; color: var(--text-muted); max-width: 280px; line-height: 1.6; opacity: 0.7">
        All current predictions are still visible (dimmed). Oracle tracks events with
        global or multi-regional impact — ${locLabel} may be affected by predictions
        tagged to a broader region.
      </div>
      <button onclick="Globe.selectLocation('WORLDWIDE')" style="
        margin-top: 8px; background: none;
        border: 1px solid var(--border-amber); border-radius: 2px;
        color: var(--amber); font-family: 'IBM Plex Mono', monospace;
        font-size: 10px; padding: 5px 14px; cursor: pointer;
        letter-spacing: 0.1em;
      ">SHOW ALL PREDICTIONS</button>
    </div>
  `;
  grid.appendChild(el);
}

// Clear filter badge click
document.addEventListener('click', e => {
  if (e.target.id === 'location-filter-badge' || e.target.closest('#location-filter-badge')) {
    Globe.selectLocation('WORLDWIDE');
  }
});

// ── Timeframe filter ──────────────────────────────────────────────────────────
document.addEventListener('click', e => {
  const tab = e.target.closest('.tf-tab');
  if (!tab) return;
  currentTimeframe = tab.dataset.tf;
  document.querySelectorAll('.tf-tab').forEach(t => t.classList.toggle('active', t === tab));
  applyFilters();
});

function cardMatchesTimeframe(card) {
  if (currentTimeframe === 'ALL') return true;
  const tf = parseInt(card.dataset.tf, 10) || 9999;
  const limit = parseInt(currentTimeframe, 10);
  // bucket logic: show cards whose timeframe is within this bucket
  if (limit === 30)   return tf <= 30;
  if (limit === 90)   return tf > 30  && tf <= 90;
  if (limit === 365)  return tf > 90  && tf <= 365;
  if (limit === 730)  return tf > 365 && tf <= 730;
  if (limit === 9999) return tf > 730;
  return true;
}

function cardMatchesLocation(card, location) {
  if (location === 'WORLDWIDE') return true;
  let locs = [];
  try { locs = JSON.parse(card.dataset.locations || '[]'); } catch {}
  return locs.includes(location);
}

function applyFilters() {
  if (filterAnimating) return;
  const grid  = document.getElementById('predictions-grid');
  const cards = Array.from(document.querySelectorAll('.prediction-card'));
  if (!cards.length) return;

  const matching    = [];
  const nonMatching = [];
  cards.forEach(card => {
    const locOk = cardMatchesLocation(card, currentLocation);
    const tfOk  = cardMatchesTimeframe(card);
    (locOk && tfOk ? matching : nonMatching).push(card);
  });

  filterAnimating = true;
  nonMatching.forEach((card, i) => {
    card.style.transition = `opacity 200ms ease ${i * 15}ms, transform 200ms ease ${i * 15}ms`;
    card.style.transform  = 'translateY(-20px) scale(0.92)';
    card.style.opacity    = '0';
  });

  const phase1 = 200 + nonMatching.length * 15 + 50;
  setTimeout(() => {
    nonMatching.forEach(card => { card.style.display = 'none'; });
    matching.forEach((card, i) => {
      card.style.display    = '';
      card.style.transition = 'none';
      card.style.transform  = 'translateY(30px) scale(0.95)';
      card.style.opacity    = '0';
      void card.offsetWidth;
      const delay = i * 50;
      card.style.transition = `opacity 350ms cubic-bezier(0.16,1,0.3,1) ${delay}ms, transform 350ms cubic-bezier(0.16,1,0.3,1) ${delay}ms`;
      card.style.transform  = 'translateY(0) scale(1)';
      card.style.opacity    = '1';
    });
    setTimeout(() => { filterAnimating = false; }, 350 + matching.length * 50);
    updateCountLabel(currentLocation, matching.length, cards.length);
    if (currentLocation !== 'WORLDWIDE' || currentTimeframe !== 'ALL') {
      showLocationEmptyState(currentLocation, matching.length);
    } else {
      const empty = document.getElementById('location-empty-state');
      if (empty) empty.remove();
    }
  }, phase1);
}

// ── WebSocket callbacks ───────────────────────────────────────────────────────

OracleWS.onInit((data) => {
  predictions = data.predictions || [];
  PredictionCard.render(predictions);
  EventFeed.init(data.events || []);
  StatsBar.render(data.stats || [], data.accuracy);
  Globe.buildHotspotsFromPredictions(predictions);

  // Show connection status
  const countEl = document.getElementById('predictions-count');
  if (countEl) countEl.textContent = `${predictions.length} PREDICTIONS`;
});

OracleWS.onEventNew((event) => {
  EventFeed.prepend(event);
});

OracleWS.onPredictionUpdated((update) => {
  const { predictionId, oldConfidence, newConfidence, delta } = update;
  PredictionCard.updateCard(predictionId, newConfidence, oldConfidence, delta);

  const pred = predictions.find(p => p.id === predictionId);
  if (pred) {
    pred.confidence = newConfidence;
    (pred.locations || []).forEach(loc => {
      if (loc !== 'WORLDWIDE') {
        Globe.flashHotspot(loc);
        Globe.updateHotspot(loc, newConfidence);
      }
    });
  }
});

OracleWS.onBreakingAlert((event) => {
  EventFeed.flashBreaking(event.id);
  (event.entities?.locations || []).forEach(loc => {
    const key = loc.toUpperCase();
    if (Globe.LOCATIONS[key]) Globe.flashHotspot(key);
  });
});

OracleWS.onStatsUpdated((stats) => {
  StatsBar.update(stats, null);
});

// ── Init ─────────────────────────────────────────────────────────────────────
function init() {
  startClock();
  initAmbientBg();

  // Wait one frame so layout is computed, then init globe
  requestAnimationFrame(() => {
    Globe.init((locationKey) => {
      currentLocation = locationKey;
      filterPredictions(locationKey);
    });
    runEntranceAnimation();
  });

  OracleWS.connect();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
