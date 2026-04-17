'use strict';

const OracleWS = (() => {
  let socket = null;
  let onInitCb = null;
  let onEventNewCb = null;
  let onPredictionUpdatedCb = null;
  let onBreakingAlertCb = null;
  let onStatsUpdatedCb = null;

  function connect(url) {
    if (typeof io === 'undefined') {
      console.error('[ws] socket.io not loaded');
      return;
    }

    socket = io(url || window.location.origin);

    socket.on('connect', () => {
      console.log('[ws] Connected:', socket.id);
    });

    socket.on('disconnect', () => {
      console.log('[ws] Disconnected');
    });

    socket.on('init', (data) => {
      console.log('[ws] init received:', data.predictions?.length, 'predictions,', data.events?.length, 'events');
      if (onInitCb) onInitCb(data);
    });

    socket.on('event:new', (event) => {
      console.log('[ws] event:new:', event.title);
      if (onEventNewCb) onEventNewCb(event);
    });

    socket.on('prediction:updated', (update) => {
      console.log(`[ws] prediction:updated: ${update.predictionId} ${update.oldConfidence}% → ${update.newConfidence}%`);
      if (onPredictionUpdatedCb) onPredictionUpdatedCb(update);
    });

    socket.on('breaking:alert', (event) => {
      console.log('[ws] breaking:alert:', event.title);
      if (onBreakingAlertCb) onBreakingAlertCb(event);
    });

    socket.on('stats:updated', (stats) => {
      if (onStatsUpdatedCb) onStatsUpdatedCb(stats);
    });
  }

  return {
    connect,
    onInit:               (cb) => { onInitCb = cb; },
    onEventNew:           (cb) => { onEventNewCb = cb; },
    onPredictionUpdated:  (cb) => { onPredictionUpdatedCb = cb; },
    onBreakingAlert:      (cb) => { onBreakingAlertCb = cb; },
    onStatsUpdated:       (cb) => { onStatsUpdatedCb = cb; },
  };
})();
