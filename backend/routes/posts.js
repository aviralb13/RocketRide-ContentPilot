const express = require('express');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();
const { getDb, run, get, all } = require('../services/db');
const { generateContent } = require('../services/rocketride');
const { publishPost } = require('../services/scheduler');

// ─── Generate ─────────────────────────────────────────────────────────────────
router.post('/generate', async (req, res) => {
  const { topic, tone = 'professional', platforms = ['linkedin', 'medium'], keywords = [] } = req.body;
  if (!topic || topic.trim().length < 3) return res.status(400).json({ error: 'Topic required (min 3 chars)' });
  if (!platforms.length) return res.status(400).json({ error: 'Select at least one platform' });

  await getDb();
  const postId = uuidv4(), runId = uuidv4();

  run(`INSERT INTO posts (id,topic,tone,platforms,keywords,status) VALUES (?,?,?,?,?,'generating')`,
    [postId, topic.trim(), tone, JSON.stringify(platforms), JSON.stringify(keywords)]);
  run(`INSERT INTO pipeline_runs (id,post_id,status) VALUES (?,?,'running')`, [runId, postId]);

  res.json({ post_id: postId, run_id: runId, status: 'generating' });

  (async () => {
    const start = Date.now();
    try {
      const result = await generateContent({ topic: topic.trim(), tone, platforms, keywords });
      const c = result.content;
      run(`UPDATE posts SET status='draft', linkedin_content=?, medium_content=?, meta=?,
           pipeline_token=?, via=?, updated_at=datetime('now') WHERE id=?`,
        [c.linkedin ? JSON.stringify(c.linkedin) : null,
         c.medium   ? JSON.stringify(c.medium)   : null,
         JSON.stringify(c.meta || {}),
         result.pipeline_token || null, result.via || 'rocketride', postId]);
      run(`UPDATE pipeline_runs SET status='completed', completed_at=datetime('now'), duration_ms=?, via=? WHERE id=?`,
        [Date.now() - start, result.via || 'rocketride', runId]);
    } catch (err) {
      run(`UPDATE posts SET status='failed', error=? WHERE id=?`, [err.message, postId]);
      run(`UPDATE pipeline_runs SET status='failed' WHERE id=?`, [runId]);
    }
  })();
});

// ─── Poll status ──────────────────────────────────────────────────────────────
router.get('/generate/:postId/status', async (req, res) => {
  await getDb();
  const post = get('SELECT id,status,error FROM posts WHERE id=?', [req.params.postId]);
  if (!post) return res.status(404).json({ error: 'Not found' });
  res.json(post);
});

// ─── List ─────────────────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  await getDb();
  const { status, limit = 20, offset = 0 } = req.query;
  let sql = 'SELECT * FROM posts';
  const params = [];
  if (status) { sql += ' WHERE status=?'; params.push(status); }
  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(+limit, +offset);
  res.json({ posts: all(sql, params).map(parse) });
});

// ─── Get one ──────────────────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  await getDb();
  const post = get('SELECT * FROM posts WHERE id=?', [req.params.id]);
  if (!post) return res.status(404).json({ error: 'Not found' });
  res.json(parse(post));
});

// ─── Edit ─────────────────────────────────────────────────────────────────────
router.patch('/:id', async (req, res) => {
  await getDb();
  const { linkedin_content, medium_content } = req.body;
  run(`UPDATE posts SET linkedin_content=COALESCE(?,linkedin_content),
       medium_content=COALESCE(?,medium_content), updated_at=datetime('now') WHERE id=?`,
    [linkedin_content ? JSON.stringify(linkedin_content) : null,
     medium_content   ? JSON.stringify(medium_content)   : null,
     req.params.id]);
  res.json({ success: true });
});

// ─── Schedule ─────────────────────────────────────────────────────────────────
router.post('/:id/schedule', async (req, res) => {
  const { scheduled_at } = req.body;
  if (!scheduled_at) return res.status(400).json({ error: 'scheduled_at required' });
  const d = new Date(scheduled_at);
  if (isNaN(d) || d <= new Date()) return res.status(400).json({ error: 'Must be a future datetime' });
  await getDb();
  run(`UPDATE posts SET status='scheduled', scheduled_at=?, updated_at=datetime('now') WHERE id=?`,
    [scheduled_at, req.params.id]);
  res.json({ success: true, scheduled_at });
});

// ─── Publish now ──────────────────────────────────────────────────────────────
router.post('/:id/publish', async (req, res) => {
  await getDb();
  const post = get('SELECT * FROM posts WHERE id=?', [req.params.id]);
  if (!post) return res.status(404).json({ error: 'Not found' });
  run(`UPDATE posts SET status='scheduled', scheduled_at=? WHERE id=?`,
    [new Date().toISOString(), post.id]);
  await publishPost({ ...post, status: 'scheduled' });
  const updated = get('SELECT status FROM posts WHERE id=?', [post.id]);
  res.json({ success: true, status: updated.status });
});

// ─── Delete ───────────────────────────────────────────────────────────────────
router.delete('/:id', async (req, res) => {
  await getDb();
  run('DELETE FROM posts WHERE id=?', [req.params.id]);
  run('DELETE FROM pipeline_runs WHERE post_id=?', [req.params.id]);
  res.json({ success: true });
});

function parse(p) {
  return { ...p,
    platforms:        JSON.parse(p.platforms        || '[]'),
    keywords:         JSON.parse(p.keywords         || '[]'),
    linkedin_content: p.linkedin_content ? JSON.parse(p.linkedin_content) : null,
    medium_content:   p.medium_content   ? JSON.parse(p.medium_content)   : null,
    meta:             JSON.parse(p.meta             || '{}'),
  };
}

module.exports = router;
