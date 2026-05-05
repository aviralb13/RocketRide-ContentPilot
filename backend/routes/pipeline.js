const express = require('express');
const fs   = require('fs');
const path = require('path');
const router = express.Router();
const { checkHealth } = require('../services/rocketride');
const { getDb, all } = require('../services/db');

router.get('/status', async (req, res) => res.json(await checkHealth()));

router.get('/definition', (req, res) => {
  try {
    res.json(JSON.parse(fs.readFileSync(
      path.join(__dirname, '..', 'pipelines', 'content_generator.pipe'), 'utf8')));
  } catch { res.status(500).json({ error: 'Pipeline file not found' }); }
});

router.get('/runs', async (req, res) => {
  await getDb();
  const runs = all(`SELECT pr.*, p.topic, p.tone, p.platforms
    FROM pipeline_runs pr LEFT JOIN posts p ON pr.post_id=p.id
    ORDER BY pr.started_at DESC LIMIT 50`);
  res.json({ runs });
});

module.exports = router;
