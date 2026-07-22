// mcstorage — tiny persistence server for the Storage Room Master Plan page.
// GET  /api  -> returns the saved layout JSON (or {} if none yet)   [open, no password]
// POST /api  -> saves the layout JSON to disk                        [requires the save password]
// Everything else is served from ./public (the drag-and-drop page).
//
// Config via environment:
//   MCSTORAGE_PASS  save password (REQUIRED — the POST route rejects until you set it)
//   PORT            listen port (default 8087)
//   MCSTORAGE_FILE  where the layout is stored (default ./data/layout.json)

const express = require('express');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8087;
const PASS = process.env.MCSTORAGE_PASS || '';
const DATA = process.env.MCSTORAGE_FILE || path.join(__dirname, 'data', 'layout.json');

fs.mkdirSync(path.dirname(DATA), { recursive: true });

const app = express();
app.use(express.json({ limit: '4mb' }));

// --- load current layout (public read) ---
app.get('/api', (req, res) => {
  try {
    if (fs.existsSync(DATA)) return res.type('application/json').send(fs.readFileSync(DATA, 'utf8'));
  } catch (e) { /* fall through to empty */ }
  res.json({});
});

// --- save layout (password required) ---
app.post('/api', (req, res) => {
  if (!PASS) return res.status(503).json({ error: 'server has no MCSTORAGE_PASS set' });
  if ((req.get('x-mcstorage-pass') || '') !== PASS) return res.status(401).json({ error: 'bad password' });
  const b = req.body;
  if (!b || typeof b !== 'object' || !Array.isArray(b.layout)) return res.status(400).json({ error: 'bad body' });
  try {
    fs.writeFileSync(DATA, JSON.stringify(b));
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'write failed' });
  }
});

// --- static page ---
app.use(express.static(path.join(__dirname, 'public')));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.listen(PORT, () => {
  console.log(`mcstorage listening on :${PORT}  (data: ${DATA})`);
  if (!PASS) console.warn('WARNING: MCSTORAGE_PASS is not set — saving is disabled until you set it.');
});
