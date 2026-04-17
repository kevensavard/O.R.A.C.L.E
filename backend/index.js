'use strict';
require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const {
  getActivePredictions,
  getRecentEvents,
  getBreakingEvents,
  getPredictionById,
  getPredictionHistory,
  getGlobalStats,
  getAccuracy,
  supabase,
} = require('./db/supabase');

const { setIO, setSupabase } = require('./processing/predictor');
const { checkACLED } = require('./processing/historian');
const { startScheduler } = require('./scheduler');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

const PORT = process.env.PORT || 3001;

// Static files
app.use(express.static(path.join(__dirname, '../frontend')));
app.use(express.json());

// --- REST Endpoints ---

app.get('/api/predictions', async (req, res) => {
  try {
    const data = await getActivePredictions();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/predictions/:id', async (req, res) => {
  try {
    const data = await getPredictionById(req.params.id);
    if (!data) return res.status(404).json({ error: 'Not found' });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/predictions/:id/history', async (req, res) => {
  try {
    const data = await getPredictionHistory(req.params.id);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/events', async (req, res) => {
  try {
    const data = await getRecentEvents(50);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/events/breaking', async (req, res) => {
  try {
    const data = await getBreakingEvents();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/stats', async (req, res) => {
  try {
    const data = await getGlobalStats();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/accuracy', async (req, res) => {
  try {
    const data = await getAccuracy();
    res.json(data || { score: null, sampleSize: 0 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- WebSocket ---

io.on('connection', async (socket) => {
  console.log(`[ws] Client connected: ${socket.id}`);

  try {
    const [predictions, events, stats, accuracy] = await Promise.all([
      getActivePredictions(),
      getRecentEvents(50),
      getGlobalStats(),
      getAccuracy(),
    ]);

    socket.emit('init', { predictions, events, stats, accuracy });
  } catch (err) {
    console.error('[ws] init payload failed:', err.message);
    socket.emit('init', { predictions: [], events: [], stats: [], accuracy: null });
  }

  socket.on('disconnect', () => {
    console.log(`[ws] Client disconnected: ${socket.id}`);
  });
});

// Expose io to other modules
module.exports.io = io;

// --- Startup ---

async function start() {
  // Wire dependencies
  setIO(io);
  setSupabase(supabase);

  // Check ACLED availability (non-blocking)
  checkACLED().catch(() => {});

  // Start cron scheduler
  startScheduler(io);

  server.listen(PORT, () => {
    console.log(`\n[oracle] Server running on http://localhost:${PORT}`);
    console.log(`[oracle] WebSocket ready`);
    console.log(`[oracle] NODE_ENV=${process.env.NODE_ENV || 'development'}\n`);
  });
}

start().catch(err => {
  console.error('[oracle] Fatal startup error:', err);
  process.exit(1);
});
