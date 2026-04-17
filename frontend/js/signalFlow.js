'use strict';

const SignalFlow = (() => {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  let svgEl = null;

  function getSvg() {
    if (!svgEl) svgEl = document.getElementById('signal-flow-svg');
    return svgEl;
  }

  function center(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  function drawLine(x1, y1, x2, y2, duration, fadeDelay, color) {
    const svg = getSvg();
    if (!svg) return null;

    const dx  = x2 - x1;
    const dy  = y2 - y1;
    const len = Math.sqrt(dx * dx + dy * dy);

    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('x1', x1);
    line.setAttribute('y1', y1);
    line.setAttribute('x2', x2);
    line.setAttribute('y2', y2);
    line.setAttribute('stroke', color || '#d4a832');
    line.setAttribute('stroke-width', '1.5');
    line.setAttribute('stroke-linecap', 'round');
    line.setAttribute('stroke-dasharray', len);
    line.setAttribute('stroke-dashoffset', len);
    line.style.opacity = '0.8';
    line.style.transition = `stroke-dashoffset ${duration}ms cubic-bezier(0.4,0,0.2,1)`;
    svg.appendChild(line);

    requestAnimationFrame(() => {
      line.style.strokeDashoffset = '0';
    });

    setTimeout(() => {
      line.style.transition = 'opacity 400ms ease';
      line.style.opacity = '0';
      setTimeout(() => { if (line.parentNode) line.parentNode.removeChild(line); }, 450);
    }, fadeDelay);

    return line;
  }

  function drawPulse(cx, cy, color) {
    const svg = getSvg();
    if (!svg) return;

    const circle = document.createElementNS(SVG_NS, 'circle');
    circle.setAttribute('cx', cx);
    circle.setAttribute('cy', cy);
    circle.setAttribute('r', 4);
    circle.setAttribute('fill', color || '#d4a832');
    circle.style.opacity = '0.9';
    circle.style.transition = 'r 300ms ease, opacity 300ms ease';
    svg.appendChild(circle);

    requestAnimationFrame(() => {
      circle.setAttribute('r', 12);
      circle.style.opacity = '0';
    });

    setTimeout(() => { if (circle.parentNode) circle.parentNode.removeChild(circle); }, 350);
  }

  function animateEvent(signalCardEl, regionKey, predictionId, delta) {
    const globeCanvas = document.getElementById('globe-canvas');
    const predCard    = predictionId
      ? document.querySelector(`.pred-secondary[data-id="${predictionId}"], .pred-top-card[data-id="${predictionId}"]`)
      : null;

    if (!signalCardEl || !globeCanvas) return;

    const color = (delta > 0) ? '#d4a832' : (delta < 0) ? '#5090c8' : '#d4a832';

    const signalCenter = center(signalCardEl);
    const globeCenter  = center(globeCanvas);

    drawLine(
      signalCenter.x, signalCenter.y,
      globeCenter.x,  globeCenter.y,
      400, 1400, color
    );

    setTimeout(() => {
      drawPulse(globeCenter.x, globeCenter.y, color);
      if (regionKey && typeof Globe !== 'undefined') {
        Globe.flashHotspot(regionKey);
      }
    }, 300);

    if (predCard) {
      setTimeout(() => {
        const predCenter = center(predCard);
        drawLine(
          globeCenter.x, globeCenter.y,
          predCenter.x,  predCenter.y,
          400, 800, color
        );
        setTimeout(() => {
          drawPulse(predCenter.x, predCenter.y, color);
          predCard.style.transition = 'border-color 0.1s, box-shadow 0.1s';
          predCard.style.borderColor = color;
          predCard.style.boxShadow   = `0 0 12px ${color}55`;
          setTimeout(() => {
            predCard.style.borderColor = '';
            predCard.style.boxShadow   = '';
          }, 600);
        }, 350);
      }, 600);
    }
  }

  return { animateEvent };
})();
