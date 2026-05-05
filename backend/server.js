require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const { getDb }         = require('./services/db');
const { startScheduler } = require('./services/scheduler');

const app  = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: '*' }));
app.use(express.json());
app.use((req, _, next) => { console.log(`${req.method} ${req.path}`); next(); });

app.use('/api/posts',    require('./routes/posts'));
app.use('/api/pipeline', require('./routes/pipeline'));
app.get('/health', (_, res) => res.json({ ok: true }));
app.use((_, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, _, res, __) => res.status(500).json({ error: err.message }));

(async () => {
  await getDb();
  console.log('[DB] Ready');
  startScheduler();
  app.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════╗
║   ContentPilot Backend  →  :${PORT}          ║
╚══════════════════════════════════════════╝
  RocketRide : ${process.env.ROCKETRIDE_URI || 'http://localhost:5565'}
  API Key    : ${process.env.ROCKETRIDE_APIKEY || 'MYAPIKEY'}
  Simulation : ${process.env.USE_SIMULATION === 'true' ? 'ON' : 'OFF'}
`);
  });
})();
