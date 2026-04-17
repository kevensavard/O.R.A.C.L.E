'use strict';

const PredictionModal = (() => {

  // ── helpers ────────────────────────────────────────────────────────────────
  function getConfidenceTier(c) {
    if (c >= 75) return { cls: 'critical', label: 'HIGH CONFIDENCE' };
    if (c >= 50) return { cls: 'high',     label: 'ELEVATED' };
    if (c >= 25) return { cls: 'moderate', label: 'MODERATE' };
    return              { cls: 'low',      label: 'LIMITED EVIDENCE' };
  }

  function relTime(iso) {
    if (!iso) return '—';
    const m = Math.floor((Date.now() - new Date(iso)) / 60000);
    if (m < 1)  return 'just now';
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  }

  function esc(s) {
    return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  function getCitType(url) {
    if (!url) return { key: 'intel', label: '[INTEL]' };
    const u = url.toLowerCase();
    if (u.includes('satellite') || u.includes('orbital') || u.includes('sat.')) return { key: 'sat',    label: '[SATELLITE]' };
    if (u.includes('sigint') || u.includes('intercept'))                        return { key: 'sigint', label: '[SIGINT]' };
    if (u.includes('diplomat') || u.includes('state.gov') || u.includes('un.')) return { key: 'dipl',   label: '[DIPLOMATIC]' };
    if (u.includes('humint') || u.includes('agent'))                            return { key: 'humint', label: '[HUMINT]' };
    if (u.includes('osint') || u.includes('social') || u.includes('open'))      return { key: 'osint',  label: '[OSINT]' };
    return { key: 'intel', label: '[INTEL]' };
  }

  function getRiskProfile(category, conf) {
    const c = conf;
    const profiles = {
      geopolitical: [
        { label: 'MILITARY_ESCALATION',   pct: Math.min(c + 5, 99), fill: 'danger' },
        { label: 'POLITICAL_INSTABILITY', pct: Math.round(c * 0.78), fill: 'amber' },
        { label: 'ECONOMIC_VOLATILITY',   pct: Math.round(c * 0.52), fill: 'blue'  },
      ],
      economic: [
        { label: 'ECONOMIC_VOLATILITY',  pct: Math.min(c + 4, 99),  fill: 'amber'  },
        { label: 'TRADE_DISRUPTION',     pct: Math.round(c * 0.80), fill: 'danger' },
        { label: 'CURRENCY_INSTABILITY', pct: Math.round(c * 0.55), fill: 'blue'  },
      ],
      climate: [
        { label: 'CLIMATE_THREAT',        pct: Math.min(c + 3, 99),  fill: 'green' },
        { label: 'ECOLOGICAL_DISRUPTION', pct: Math.round(c * 0.75), fill: 'amber' },
        { label: 'ECONOMIC_IMPACT',       pct: Math.round(c * 0.50), fill: 'blue'  },
      ],
      social: [
        { label: 'SOCIAL_DISRUPTION', pct: Math.min(c + 4, 99),  fill: 'purple' },
        { label: 'POLITICAL_UNREST',  pct: Math.round(c * 0.80), fill: 'amber'  },
        { label: 'SECURITY_THREAT',   pct: Math.round(c * 0.45), fill: 'danger' },
      ],
      health: [
        { label: 'HEALTH_CRISIS',      pct: Math.min(c + 3, 99),  fill: 'danger' },
        { label: 'SOCIAL_DISRUPTION',  pct: Math.round(c * 0.70), fill: 'amber'  },
        { label: 'ECONOMIC_IMPACT',    pct: Math.round(c * 0.50), fill: 'blue'   },
      ],
    };
    return profiles[category] || [
      { label: 'PRIMARY_RISK',   pct: c,                     fill: 'amber'  },
      { label: 'SECONDARY_RISK', pct: Math.round(c * 0.70), fill: 'blue'   },
      { label: 'TERTIARY_RISK',  pct: Math.round(c * 0.45), fill: 'danger' },
    ];
  }

  function buildAIJustification(prediction) {
    const cits    = prediction.citations || [];
    const signals = (() => {
      let s = prediction.key_signals;
      if (typeof s === 'string') { try { s = JSON.parse(s); } catch (e) { s = []; } }
      return s || [];
    })();

    const reasonings = cits
      .slice(0, 2)
      .map(c => c.reasoning ? esc(c.reasoning) : '')
      .filter(Boolean);

    if (reasonings.length > 0) {
      return reasonings.join('<br><br>');
    }

    const conf  = prediction.confidence || 0;
    const delta = prediction.confidence_24h_delta || 0;
    const sign  = delta > 0 ? '+' : '';
    const sigTxt = signals.length > 0
      ? ' Key signals tracked: ' + signals.slice(0, 4).map(function(s) { return esc(String(s)); }).join(', ') + '.'
      : '';
    return 'Oracle engine analysis indicates ' + conf.toFixed(1) + '% probability for: ' + esc(prediction.title || 'this event') + '. Confidence has moved ' + sign + delta.toFixed(1) + '% in the last 24 hours.' + sigTxt;
  }

  function buildSourceCitations(citations) {
    if (!citations || citations.length === 0) {
      return '<div class="modal-no-data">No source citations recorded yet.</div>';
    }
    return citations.slice(0, 12).map(function(c) {
      const cit  = getCitType(c.source_url || '');
      const name = c.source_url
        ? c.source_url.replace(/^https?:\/\//, '').split('/')[0].toUpperCase().slice(0, 22)
        : (c.reasoning || '').slice(0, 18).toUpperCase();
      return '<div class="pm-ta-cit-row">' +
        '<span class="pm-ta-cit-type ' + cit.key + '">' + esc(cit.label) + '</span>' +
        '<span class="pm-ta-cit-name">' + esc(name) + '</span>' +
        '<span class="pm-ta-cit-icon">&#9635;</span>' +
        '</div>';
    }).join('');
  }

  function buildRiskProfile(prediction) {
    const conf  = prediction.confidence || 0;
    const risks = getRiskProfile(prediction.category, conf);
    return risks.map(function(r) {
      return '<div class="pm-ta-risk-row">' +
        '<div class="pm-ta-risk-label-row">' +
          '<span>' + esc(r.label) + '</span>' +
          '<span>' + r.pct + '%</span>' +
        '</div>' +
        '<div class="pm-ta-risk-track">' +
          '<div class="pm-ta-risk-fill ' + r.fill + '" style="width:' + r.pct + '%"></div>' +
        '</div>' +
        '</div>';
    }).join('');
  }

  // ── full sparkline (wider version for modal) ───────────────────────────────
  function buildSparkline(history, W = 560, H = 60) {
    if (!history || history.length < 2) return '';
    const vals = history.slice(-60).map(h => h.confidence || 0);
    const min  = Math.min(...vals);
    const max  = Math.max(...vals);
    const rng  = Math.max(max - min, 1);

    const pts = vals.map((v, i) => {
      const x = (i / (vals.length - 1)) * W;
      const y = H - 4 - ((v - min) / rng) * (H - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    // Filled area under line
    const first = pts[0], last = pts[pts.length - 1];
    const lx    = parseFloat(last.split(',')[0]);
    const fx    = parseFloat(first.split(',')[0]);

    return `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:${H}px;display:block">
        <defs>
          <linearGradient id="spkGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stop-color="#d4a832" stop-opacity="0.25"/>
            <stop offset="100%" stop-color="#d4a832" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <polygon
          points="${pts.join(' ')} ${lx},${H} ${fx},${H}"
          fill="url(#spkGrad)"
        />
        <polyline
          points="${pts.join(' ')}"
          fill="none"
          stroke="#d4a832"
          stroke-width="2"
          stroke-linejoin="round"
          stroke-linecap="round"
        />
      </svg>
    `;
  }

  // ── citations section ──────────────────────────────────────────────────────
  function buildCitations(citations) {
    if (!citations || citations.length === 0) {
      return `<div class="modal-no-data">No citations recorded yet — predictions update as new events are processed.</div>`;
    }
    return citations.slice(0, 10).map(c => {
      const delta = c.delta || 0;
      const sign  = delta > 0 ? '+' : '';
      const cls   = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
      return `
        <div class="modal-citation">
          <div class="modal-citation-header">
            <span class="modal-citation-delta ${cls}">${sign}${delta.toFixed(1)}%</span>
            <span class="modal-citation-from">${c.confidence_before?.toFixed(0)}% → ${c.confidence_after?.toFixed(0)}%</span>
            <span class="modal-citation-time">${relTime(c.cited_at)}</span>
          </div>
          <div class="modal-citation-reasoning">${esc(c.reasoning)}</div>
          ${c.source_url ? `<a class="modal-citation-url" href="${esc(c.source_url)}" target="_blank" rel="noopener">${esc(c.source_url.replace(/^https?:\/\//, '').slice(0, 60))}…</a>` : ''}
          ${c.historical_precedent ? `<div class="modal-citation-precedent">Historical: ${esc(c.historical_precedent)}</div>` : ''}
        </div>
      `;
    }).join('');
  }

  // ── history triggers ───────────────────────────────────────────────────────
  function buildTriggers(history) {
    const withEvent = (history || []).filter(h => h.eventTitle && h.delta).slice(-8).reverse();
    if (!withEvent.length) return `<div class="modal-no-data">No update triggers recorded yet.</div>`;
    return withEvent.map(h => {
      const sign = h.delta > 0 ? '+' : '';
      const cls  = h.delta > 0 ? 'up' : 'down';
      return `
        <div class="modal-trigger">
          <span class="modal-trigger-delta ${cls}">${sign}${h.delta.toFixed(1)}%</span>
          <span class="modal-trigger-title">${esc(h.eventTitle)}</span>
          <span class="modal-trigger-time">${relTime(new Date(h.ts))}</span>
        </div>
      `;
    }).join('');
  }

  // ── key signals ────────────────────────────────────────────────────────────
  function buildSignals(keySignals) {
    let signals = keySignals;
    if (typeof signals === 'string') {
      try { signals = JSON.parse(signals); } catch { signals = []; }
    }
    if (!signals || !signals.length) return '';
    return `
      <div class="modal-section">
        <div class="modal-section-title">KEY SIGNALS TRACKED</div>
        <div class="modal-signals">
          ${signals.map(s => `<span class="modal-signal-pill">${esc(s)}</span>`).join('')}
        </div>
      </div>
    `;
  }

  // ── main render ────────────────────────────────────────────────────────────
  function buildHTML(prediction) {
    const conf    = prediction.confidence || 0;
    const tierObj   = getConfidenceTier(conf);
    const tier      = tierObj.cls;
    const tierLabel = tierObj.label || tier.toUpperCase();
    const delta   = prediction.confidence_24h_delta || 0;
    const cits    = prediction.citations || [];
    const sign    = delta > 0 ? '+' : '';
    const deltaCls = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';

    const refSlug = (prediction.title || 'PREDICTION')
      .toUpperCase()
      .replace(/[^A-Z0-9 ]/g, '')
      .replace(/ +/g, '_')
      .slice(0, 28);

    const shortId    = (prediction.id || '').slice(0, 8).toUpperCase();
    const isCritical = conf >= 75;
    const aiText     = buildAIJustification(prediction);

    return `
      <div class="pm-overlay" id="pm-overlay">
        <div class="pm-modal" id="pm-modal">

          <!-- Header -->
          <div class="pm-ta-header">
            <div class="pm-ta-header-left">
              <span class="pm-ta-icon">&#9649;</span>
              <span class="pm-ta-title">PREDICTION_ANALYSIS_MODAL // REF: ${esc(refSlug)}</span>
            </div>
            <div class="pm-ta-header-right">
              <span class="pm-ta-live">LIVE_FEED</span>
              <span class="pm-ta-id">ID: ${esc(shortId)}</span>
              <button class="pm-close" id="pm-close" title="Close">&#x2715;</button>
            </div>
          </div>

          <!-- 7/5 body -->
          <div class="pm-ta-body">

            <!-- LEFT: AI justification + citations -->
            <div class="pm-ta-col-left">

              <div class="pm-ta-section-label">&#9672; &nbsp;01 // AI JUSTIFICATION</div>
              <div class="pm-ta-ai-block">
                <div class="pm-ta-ai-watermark">ENCRYPTED_PATH_SECURE</div>
                <div class="pm-ta-ai-text">${aiText}</div>
              </div>

              <div class="pm-ta-section-label">&#9672; &nbsp;02 // SOURCE_CITATIONS</div>
              <div class="pm-ta-cit-grid">
                ${buildSourceCitations(cits)}
              </div>

            </div>

            <!-- RIGHT: risk profile + alert -->
            <div class="pm-ta-col-right">

              <div class="pm-ta-section-label">&#9672; &nbsp;03 // RISK_PROFILE_ANALYSIS</div>
              <div class="pm-ta-risk-section">
                ${buildRiskProfile(prediction)}
              </div>

              ${isCritical ? `
                <div class="pm-ta-alert">
                  <div class="pm-ta-alert-icon">!</div>
                  <div>
                    <div class="pm-ta-alert-title">CRITICAL_ALERT</div>
                    <div class="pm-ta-alert-sub">HIGH CONFIDENCE — VERIFY WITHIN 120 MIN</div>
                  </div>
                </div>
              ` : ''}

              <!-- Confidence summary -->
              <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border-subtle)">
                <div class="pm-ta-section-label" style="margin-bottom:8px">&#9672; &nbsp;CONFIDENCE_SUMMARY</div>
                <div style="display:flex;align-items:baseline;gap:8px;margin-bottom:6px">
                  <span class="pm-conf-number ${tier}" style="font-size:36px">${Math.round(conf)}%</span>
                  <div>
                    <div class="pm-conf-tier ${tier}" style="font-size:9px;letter-spacing:0.15em">${esc(tierLabel)}</div>
                    <div class="pm-conf-delta ${deltaCls}" style="font-size:10px">${sign}${delta.toFixed(1)}% in 24h</div>
                  </div>
                </div>
                <div class="pm-conf-bar-track">
                  <div class="pm-conf-bar-fill ${tier}" style="width:${conf}%"></div>
                </div>
              </div>

              <!-- Metadata -->
              <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border-subtle)">
                <div class="pm-ta-section-label" style="margin-bottom:8px">&#9672; &nbsp;METADATA</div>
                <div class="pm-meta-grid">
                  <span class="pm-meta-key">STATUS</span>
                  <span class="pm-meta-val">${esc((prediction.status || 'ACTIVE').toUpperCase())}</span>
                  <span class="pm-meta-key">UPDATED</span>
                  <span class="pm-meta-val">${relTime(prediction.updated_at)}</span>
                  <span class="pm-meta-key">CREATED</span>
                  <span class="pm-meta-val">${relTime(prediction.created_at)}</span>
                  <span class="pm-meta-key">24H DRIFT</span>
                  <span class="pm-meta-val">${sign}${delta.toFixed(1)}%</span>
                </div>
              </div>

            </div>
          </div>

          <!-- Footer -->
          <div class="pm-ta-footer">
            <button class="btn-ta-ghost">EXPORT_DATAPACK</button>
            <button class="btn-ta-solid" id="pm-close-btn">[ CLOSE_TERMINAL ]</button>
          </div>
          <div class="pm-ta-footer-decor">AUTHORITY_LEVEL_CLEARANCE_01 // SECURE_LINE_ACTIVE</div>

        </div>
      </div>
    `;
  }

  // ── open / close ───────────────────────────────────────────────────────────
  async function open(predictionId) {
    // Show loading overlay immediately
    const loading = document.createElement('div');
    loading.id = 'pm-loading';
    loading.innerHTML = `
      <div class="pm-overlay" style="display:flex;align-items:center;justify-content:center">
        <div style="color:var(--amber);font-family:'IBM Plex Mono',monospace;letter-spacing:0.2em;font-size:12px">
          LOADING INTELLIGENCE BRIEF...
        </div>
      </div>
    `;
    document.body.appendChild(loading);

    try {
      const resp = await fetch(`/api/predictions/${predictionId}`);
      const prediction = await resp.json();

      loading.remove();
      const wrapper = document.createElement('div');
      wrapper.innerHTML = buildHTML(prediction);
      document.body.appendChild(wrapper.firstElementChild);

      // Animate in
      requestAnimationFrame(() => {
        const modal = document.getElementById('pm-modal');
        if (modal) modal.classList.add('pm-modal-visible');
      });

      // Close handlers
      document.getElementById('pm-close')?.addEventListener('click', close);
      document.getElementById('pm-close-btn')?.addEventListener('click', close);
      document.getElementById('pm-overlay')?.addEventListener('click', e => {
        if (e.target.id === 'pm-overlay') close();
      });

      document.removeEventListener('keydown', onKeyDown);
      document.addEventListener('keydown', onKeyDown);
    } catch (err) {
      loading.remove();
      console.error('[modal] Failed to load prediction:', err);
    }
  }

  function close() {
    const overlay = document.getElementById('pm-overlay');
    if (!overlay) return;
    const modal = document.getElementById('pm-modal');
    if (modal) modal.classList.remove('pm-modal-visible');
    setTimeout(() => { overlay.remove(); }, 300);
    document.removeEventListener('keydown', onKeyDown);
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') close();
  }

  return { open, close };
})();
