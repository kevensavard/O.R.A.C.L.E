'use strict';

function blockBar(value, max = 100, width = 10) {
  const filled = Math.round((Math.min(value, max) / max) * width);
  const empty  = width - filled;
  return '█'.repeat(filled) + '░'.repeat(empty);
}

const StatsBar = (() => {
  function render(stats, accuracy) {
    const bar = document.getElementById('stats-bar');
    if (!bar) return;

    const statMap = {};
    (stats || []).forEach(s => { statMap[s.stat_key] = s; });

    const items = [
      { key: 'world_tension',   label: 'WORLD_TENSION' },
      { key: 'economic_stress', label: 'ECO_STRESS' },
      { key: 'climate_index',   label: 'CLIMATE_INDEX' },
      { key: 'social_unrest',   label: 'SOCIAL_UNREST' },
    ];

    let html = '';

    items.forEach((item, i) => {
      const stat  = statMap[item.key];
      const value = stat ? Math.round(stat.value) : 0;

      html += `
        <div class="stat-item">
          <span class="stat-label">${item.label}</span>
          <span class="stat-block-bar">${blockBar(value)}</span>
          <span class="stat-value">${value}</span>
        </div>
      `;

      if (i < items.length - 1) {
        html += '<span class="stat-separator">|</span>';
      }
    });

    if (accuracy && accuracy.score !== null) {
      const pct = (accuracy.score * 100).toFixed(1);
      html += `
        <span class="stat-separator">|</span>
        <div class="stat-item stat-accuracy">
          <span class="stat-accuracy-label">ORACLE ACCURACY:</span>
          <span class="stat-accuracy-value">${pct}%</span>
        </div>
      `;
    }

    bar.innerHTML = html;
  }

  function update(stats, accuracy) {
    render(stats, accuracy);
  }

  return { render, update };
})();
