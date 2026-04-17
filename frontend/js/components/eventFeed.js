'use strict';

const EventFeed = (() => {
  const MAX_ITEMS = 50;
  let events = [];
  let activeFilter = 'ALL';
  let totalToday = 0;

  function getAccentClass(event) {
    if (event.is_breaking || event.severity >= 0.85) return 'critical';
    return event.category || 'geo';
  }

  function getThreatLabel(event) {
    if (event.is_breaking || event.severity >= 0.9) return 'CRIT';
    if (event.severity >= 0.7) return 'HIGH';
    if (event.severity >= 0.4) return 'MED';
    return 'LOW';
  }

  function relativeTime(isoString) {
    if (!isoString) return '';
    const diff = Date.now() - new Date(isoString).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  }

  function cardMatchesFilter(event, filter) {
    if (filter === 'ALL') return true;
    if (filter === 'CRITICAL') return event.severity >= 0.7 || event.is_breaking;
    if (filter === 'GEO') return event.category === 'geopolitical';
    if (filter === 'ECO') return event.category === 'economic';
    if (filter === 'CLIMATE') return event.category === 'climate';
    return true;
  }

  function renderCard(event) {
    const accent  = getAccentClass(event);
    const threat  = getThreatLabel(event);
    const breaking = event.is_breaking || event.severity >= 0.85;
    const src = (event.source || 'UNKNOWN').toUpperCase().slice(0, 18);

    return `
      <div class="event-card${breaking ? ' breaking' : ''}" data-id="${event.id}" data-category="${event.category}">
        <div class="ev-source ${accent}">${breaking ? '<span class="ev-breaking">BREAKING</span> ' : ''}SOURCE: ${escapeHTML(src)}</div>
        <div class="ev-text">${escapeHTML(event.title || '')}</div>
        <div class="ev-threat">THREAT_LVL: <span class="ev-threat-val ${accent}">${threat}</span></div>
      </div>
    `;
  }

  function renderList() {
    const list = document.getElementById('events-list');
    if (!list) return;

    const filtered = events.filter(e => cardMatchesFilter(e, activeFilter));
    list.innerHTML = filtered.map(renderCard).join('');

    // Update count badge
    const badge = document.getElementById('events-count-badge');
    if (badge) badge.textContent = events.length;

    // Update header count
    const counter = document.getElementById('event-count');
    if (counter) counter.textContent = `${totalToday} events today`;
  }

  function init(eventList) {
    events = (eventList || []).slice(0, MAX_ITEMS);
    totalToday = events.length;
    renderList();
    bindFilterTabs();
  }

  function prepend(event) {
    // Avoid duplicates
    if (events.some(e => e.id === event.id)) return;
    events.unshift(event);
    if (events.length > MAX_ITEMS) events.pop();
    totalToday++;

    // Prepend card directly for slide-in animation
    if (cardMatchesFilter(event, activeFilter)) {
      const list = document.getElementById('events-list');
      if (list) {
        list.insertAdjacentHTML('afterbegin', renderCard(event));
        // Remove oldest if over limit
        while (list.children.length > MAX_ITEMS) {
          list.removeChild(list.lastElementChild);
        }
      }
    }

    // Update badge
    const badge = document.getElementById('events-count-badge');
    if (badge) badge.textContent = events.length;

    const counter = document.getElementById('event-count');
    if (counter) counter.textContent = `${totalToday} events today`;
  }

  function flashBreaking(eventId) {
    const card = document.querySelector(`.event-card[data-id="${eventId}"]`);
    if (!card) return;
    card.classList.add('breaking');
  }

  function bindFilterTabs() {
    document.querySelectorAll('.filter-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        activeFilter = tab.dataset.filter;
        renderList();
      });
    });
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  return { init, prepend, flashBreaking };
})();
