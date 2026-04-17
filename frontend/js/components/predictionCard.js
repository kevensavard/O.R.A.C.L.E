'use strict';

const PredictionCard = (() => {

  function getConfidenceTier(conf) {
    if (conf >= 75) return 'critical';
    if (conf >= 50) return 'high';
    if (conf >= 25) return 'moderate';
    return 'low';
  }

  function getCategoryLabel(cat) {
    const labels = {
      geopolitical: 'GEO / CONFLICT',
      economic:     'ECO / STABILITY',
      climate:      'ENV / CLIMATE',
      social:       'SOC / CULTURAL',
      health:       'HEALTH / BIO',
    };
    return labels[cat] || (cat || 'INTEL').toUpperCase();
  }

  function getConfStatusLabel(tier) {
    const map = { critical: 'CRITICAL', high: 'ELEVATED', moderate: 'MONITORING', low: 'LIMITED' };
    return map[tier] || (tier ? tier.toUpperCase() : 'UNKNOWN');
  }

  function getConfidenceClass(conf) {
    if (conf >= 50) return '';         // red/critical (default)
    if (conf >= 25) return 'moderate';
    return 'low';
  }

  function getArrow(delta) {
    if (!delta || delta === 0) return { char: '→', cls: 'flat' };
    return delta > 0 ? { char: '↑', cls: 'up' } : { char: '↓', cls: 'down' };
  }

  function formatDelta(delta, hours = 24) {
    if (!delta || delta === 0) return '';
    const sign = delta > 0 ? '+' : '';
    return `${sign}${delta.toFixed(1)}% in last ${hours}h`;
  }

  function buildSparklineSVG(history) {
    if (!history || history.length < 2) {
      return `<svg class="sparkline-svg" viewBox="0 0 80 24" preserveAspectRatio="none"></svg>`;
    }

    const values = history.slice(-30).map(h => h.confidence || 0);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = Math.max(max - min, 1);

    const W = 80, H = 24;
    const points = values.map((v, i) => {
      const x = (i / (values.length - 1)) * W;
      const y = H - ((v - min) / range) * (H - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    return `
      <svg class="sparkline-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
        <polyline
          points="${points.join(' ')}"
          fill="none"
          stroke="var(--amber)"
          stroke-width="1.5"
          stroke-linejoin="round"
          stroke-linecap="round"
        />
      </svg>
    `;
  }

  function buildTopCardHTML(prediction) {
    const conf    = prediction.confidence || 0;
    const cls     = getConfidenceClass(conf);
    const tier    = getConfidenceTier(conf);
    const delta   = prediction.confidence_24h_delta || 0;
    const sign    = delta > 0 ? '+' : '';
    const locs    = (prediction.locations || []).filter(l => l !== 'WORLDWIDE');
    const cits    = prediction.citations || [];
    const history = prediction.confidence_history || [];
    const catLabel = getCategoryLabel(prediction.category);
    const statusLabel = getConfStatusLabel(tier);
    const riverCls = cls;

    let signalText = 'MONITORING ACTIVE SIGNALS\u2026';
    if (history.length > 0) {
      const last = history[history.length - 1];
      if (last.eventTitle) {
        const lastDelta = last.delta || 0;
        const lastSign  = lastDelta > 0 ? '+' : '';
        signalText = `${escapeHTML(last.eventTitle.slice(0, 60))} \u2192 ${lastSign}${lastDelta.toFixed(1)}%`;
      }
    }

    return `
      <div class="pred-top-card" data-id="${prediction.id}">
        <div class="pred-top-glow"></div>
        <span class="dog-ear-badge ${prediction.category || 'default'}" style="margin-bottom:8px">${escapeHTML(catLabel)}</span>
        <div class="pred-top-category">${escapeHTML((locs[0] || 'GLOBAL').toUpperCase())} \u00b7 ${escapeHTML(prediction.timeframe || '')}</div>
        <div class="pred-top-title">${escapeHTML(prediction.title || '')}</div>
        <div class="confidence-river">
          <div class="confidence-river-fill ${riverCls}" style="width:${conf}%"></div>
        </div>
        <div class="pred-top-conf-row">
          <div class="pred-top-conf-num ${cls}" data-confidence="${conf}">${Math.round(conf)}<span style="font-size:0.45em">%</span></div>
          <div class="pred-top-conf-meta">
            <div class="pred-top-conf-label">CONFIDENCE_LVL</div>
            <div class="pred-top-conf-delta">${statusLabel}</div>
            <div style="font-size:8px;color:var(--text-muted);margin-top:2px">${delta >= 0 ? '\u2191' : '\u2193'} ${sign}${Math.abs(delta).toFixed(1)}% this week</div>
          </div>
        </div>
        <div class="pred-top-tags">
          <span class="tag">BASED ON ${cits.length} SOURCES</span>
          <span class="tag">UPDATED ${relativeTime(prediction.updated_at).toUpperCase()}</span>
        </div>
        <div class="pred-top-signal">
          <div class="pred-top-signal-label">LATEST SIGNAL</div>
          <div class="pred-top-signal-text">${signalText}</div>
        </div>
        <div class="pred-top-hint">\u25b8 CLICK FOR FULL INTELLIGENCE BRIEF</div>
      </div>
    `;
  }

  function buildSecondaryCardHTML(prediction) {
    const conf    = prediction.confidence || 0;
    const cls     = getConfidenceClass(conf);
    const tier    = getConfidenceTier(conf);
    const cits    = prediction.citations || [];
    const history = prediction.confidence_history || [];
    const locs    = (prediction.locations || []).filter(l => l !== 'WORLDWIDE');
    const catLabel = getCategoryLabel(prediction.category);
    const statusLabel = getConfStatusLabel(tier);

    const latestCit = cits.length > 0 ? cits[cits.length - 1] : null;

    return `
      <div class="pred-secondary" data-id="${prediction.id}">
        <div class="pred-secondary-main" onclick="PredictionCard._toggleDetail(this.closest('.pred-secondary'))">
          <span class="dog-ear-badge ${prediction.category || 'default'}" style="font-size:7px;padding:1px 6px 1px 4px">${escapeHTML(catLabel)}</span>
          <div class="pred-secondary-conf-row">
            <div class="pred-secondary-conf ${cls}">${Math.round(conf)}<span style="font-size:0.5em">%</span></div>
            <div class="pred-secondary-info">
              <div class="pred-secondary-title">${escapeHTML(prediction.title || '')}</div>
              <div class="pred-secondary-meta">${escapeHTML(prediction.timeframe || '')}${locs.length ? ' \u00b7 ' + escapeHTML(locs[0]) : ''}</div>
              <div class="pred-secondary-bar">
                <div class="pred-secondary-bar-fill ${cls}" style="width:${conf}%"></div>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:7px;color:var(--text-muted);margin-top:2px;letter-spacing:0.1em">
                <span>CONFIDENCE_LVL</span>
                <span class="conf-status-label ${tier}">${statusLabel}</span>
              </div>
            </div>
          </div>
        </div>
        <div class="pred-secondary-detail">
          ${latestCit ? `<div class="pred-detail-citation">${escapeHTML((latestCit.reasoning || '').slice(0, 120))}</div>` : ''}
          <div class="pred-detail-open-btn" data-open-id="${prediction.id}" style="margin-top:8px;font-size:8px;color:var(--text-muted);letter-spacing:1px;cursor:pointer">&#9658; FULL BRIEF &rarr;</div>
        </div>
      </div>
    `;
  }

  function buildCitationsHTML(citations) {
    if (!citations || citations.length === 0) return '';

    const count = citations.length;
    const items = citations.slice(0, 5).map(c => `
      <div class="citation-item">
        <div class="citation-source">${escapeHTML(c.source_url || 'Source')}</div>
        <div class="citation-reasoning">${escapeHTML(c.reasoning || '')}</div>
        ${c.historical_precedent
          ? `<div class="citation-historical">${escapeHTML(c.historical_precedent)}</div>`
          : ''
        }
      </div>
    `).join('');

    return `
      <div class="citations-section">
        <button class="citations-toggle" onclick="this.classList.toggle('open'); this.nextElementSibling.classList.toggle('open')">
          <span class="toggle-arrow">▶</span>
          BASED ON ${count} SOURCE${count !== 1 ? 'S' : ''}
        </button>
        <div class="citations-list">${items}</div>
      </div>
    `;
  }

  function renderLocationTags(locations) {
    if (!locations || locations.length === 0) return '';
    return locations
      .filter(l => l !== 'WORLDWIDE')
      .slice(0, 4)
      .map(l => `<span class="location-tag">${escapeHTML(l)}</span>`)
      .join('');
  }

  function relativeTime(isoString) {
    if (!isoString) return 'unknown';
    const diff = Date.now() - new Date(isoString).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  }

  function parseTimeframeDays(tf) {
    if (!tf) return 9999;
    const s = tf.toLowerCase();
    const n = parseFloat(s) || 1;
    if (s.includes('day'))   return n;
    if (s.includes('week'))  return n * 7;
    if (s.includes('month')) return n * 30;
    if (s.includes('year'))  return n * 365;
    return 9999;
  }

  function getFreshnessBadge(createdAt, updatedAt) {
    const now = Date.now();
    const createdMs  = createdAt  ? new Date(createdAt).getTime()  : 0;
    const updatedMs  = updatedAt  ? new Date(updatedAt).getTime()  : 0;
    const createdAgo = now - createdMs;
    const updatedAgo = now - updatedMs;

    if (createdAgo < 24 * 3600 * 1000) {
      return '<span class="freshness-badge new">NEW</span>';
    }
    if (updatedAgo < 4 * 3600 * 1000) {
      return '<span class="freshness-badge updated">UPDATED</span>';
    }
    if (updatedAgo > 7 * 24 * 3600 * 1000) {
      return '<span class="freshness-badge stale">STALE</span>';
    }
    return '';
  }

  function buildCardHTML(prediction) {
    const conf    = prediction.confidence || 0;
    const tier    = getConfidenceTier(conf);
    const delta   = prediction.confidence_24h_delta || 0;
    const history = prediction.confidence_history || [];
    const cits    = prediction.citations || [];
    const locs    = prediction.locations || [];
    const tfDays  = parseTimeframeDays(prediction.timeframe);
    const noEvidence = cits.length === 0;
    const freshBadge = getFreshnessBadge(prediction.created_at, prediction.updated_at);
    const catLabel = getCategoryLabel(prediction.category);
    const statusLabel = getConfStatusLabel(tier);

    return `
      <div class="prediction-card${noEvidence ? ' no-evidence' : ''}" data-id="${prediction.id}" data-locations='${JSON.stringify(locs)}' data-tf="${tfDays}">
        ${freshBadge ? `<div style="position:absolute;top:6px;right:6px">${freshBadge}</div>` : ''}

        <span class="dog-ear-badge ${prediction.category || 'default'}">${escapeHTML(catLabel)}</span>

        <div class="card-title">${escapeHTML(prediction.title || '')}</div>
        ${prediction.timeframe ? `<div class="card-timeframe">⏱ ${escapeHTML(prediction.timeframe)}</div>` : ''}

        ${noEvidence ? `
          <div class="card-no-evidence-warn">
            ⚠ AWAITING EVIDENCE
          </div>
        ` : ''}

        <div class="confidence-section">
          <div class="confidence-number ${tier}" data-confidence="${conf}">${Math.round(conf)}<span style="font-size:0.4em">%</span></div>
        </div>

        <div class="confidence-bar-track">
          <div class="confidence-bar-fill ${tier}${noEvidence ? ' unverified' : ''}" style="width:${conf}%"></div>
        </div>

        <div class="conf-status-row">
          <span>CONFIDENCE_LVL</span>
          <span class="conf-status-label ${tier}">${statusLabel}</span>
        </div>

        ${history.length >= 2 ? `
          <div class="sparkline-wrapper">${buildSparklineSVG(history)}</div>
        ` : ''}

        <div class="card-sources-btn">
          BASED ON ${cits.length} SOURCE${cits.length !== 1 ? 'S' : ''} →
        </div>
      </div>
    `;
  }

  function animateNumber(el, from, to, duration) {
    const start = performance.now();
    const tick = (now) => {
      const p     = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(from + (to - from) * eased) + '%';
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function updateCard(predictionId, newConf, oldConf, delta) {
    const card = document.querySelector(`.prediction-card[data-id="${predictionId}"]`);
    if (!card) return;

    const tier      = getConfidenceTier(newConf);
    const numEl     = card.querySelector('.confidence-number');
    const barEl     = card.querySelector('.confidence-bar-fill');
    const arrowEl   = card.querySelector('.confidence-arrow');
    const deltaEl   = card.querySelector('.confidence-delta-badge');

    // Animate confidence number
    if (numEl) {
      const from = parseFloat(numEl.dataset.confidence) || oldConf;
      numEl.dataset.confidence = newConf;
      numEl.className = `confidence-number ${tier}`;
      animateNumber(numEl, from, newConf, 600);
    }

    // Animate bar
    if (barEl) {
      barEl.className = `confidence-bar-fill ${tier}`;
      barEl.style.width = `${newConf}%`;
    }

    // Arrow
    const arrow = getArrow(delta);
    if (arrowEl) {
      arrowEl.className = `confidence-arrow ${arrow.cls}`;
      arrowEl.textContent = arrow.char;
    }

    // Delta badge
    if (deltaEl) {
      deltaEl.className = `confidence-delta-badge ${arrow.cls} visible`;
      deltaEl.textContent = formatDelta(delta, 2);
    }

    // Border flash
    card.classList.remove('card-flash');
    void card.offsetWidth; // reflow
    card.classList.add('card-flash');

    // Extra glow for big moves
    if (Math.abs(delta) >= 5) {
      card.style.boxShadow = delta > 0
        ? 'var(--glow-rising)'
        : 'var(--glow-falling)';
      setTimeout(() => { card.style.boxShadow = ''; }, 1200);
    }
  }

  function escapeHTML(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function _toggleDetail(cardEl) {
    if (!cardEl) return;
    const detail = cardEl.querySelector('.pred-secondary-detail');
    if (detail) detail.classList.toggle('open');
  }

  document.addEventListener('click', function(e) {
    const btn = e.target.closest('.pred-detail-open-btn');
    if (btn) {
      const id = btn.dataset.openId;
      if (id) PredictionCard._openModal(id);
    }
  });

  function _openModal(id) {
    if (id && typeof PredictionModal !== 'undefined') PredictionModal.open(id);
  }

  function render(predictions) {
    const topSlot = document.getElementById('predictions-top');
    const grid    = document.getElementById('predictions-grid');
    if (!topSlot || !grid) return;

    // Sort by confidence descending
    const sorted = [...predictions].sort((a, b) => (b.confidence || 0) - (a.confidence || 0));

    // Top prediction — dominant card
    if (sorted.length > 0) {
      topSlot.innerHTML = buildTopCardHTML(sorted[0]);
      topSlot.querySelector('.pred-top-card')?.addEventListener('click', () => {
        _openModal(sorted[0].id);
      });
    }

    // Grid — compact 2-column cards
    grid.innerHTML = sorted.slice(1).map(buildCardHTML).join('');
    grid.querySelectorAll('.prediction-card').forEach((el, i) => {
      el.addEventListener('click', () => _openModal(sorted[i + 1].id));
    });

    // Update count
    const countEl = document.getElementById('predictions-count');
    if (countEl) countEl.textContent = `${predictions.length} PREDICTIONS`;
  }

  return { render, updateCard, buildCardHTML, animateNumber, _toggleDetail, _openModal };
})();
