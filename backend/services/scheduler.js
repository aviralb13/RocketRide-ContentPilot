const cron = require('node-cron');
const { getDb, run, all } = require('./db');
const { publishToLinkedIn, publishToDevTo } = require('./publisher');

let started = false;

function startScheduler() {
  if (started) return;
  started = true;
  console.log('[Scheduler] Started');
  cron.schedule('* * * * *', async () => {
    try {
      await getDb();
      const now  = new Date().toISOString();
      const due  = all(`SELECT * FROM posts WHERE status='scheduled' AND scheduled_at<=?`, [now]);
      for (const post of due) await publishPost(post);
    } catch (e) { console.error('[Scheduler]', e.message); }
  });
}

async function publishPost(post) {
  const platforms = JSON.parse(post.platforms || '[]');
  try {
    if (platforms.includes('linkedin') && post.linkedin_content)
      await publishToLinkedIn(JSON.parse(post.linkedin_content));
    if (platforms.includes('medium') && post.medium_content)
      await publishToDevTo(JSON.parse(post.medium_content));
    run(`UPDATE posts SET status='published', published_at=?, updated_at=datetime('now') WHERE id=?`,
      [new Date().toISOString(), post.id]);
    console.log(`[Scheduler] Published ${post.id}`);
  } catch (err) {
    console.error(`[Scheduler] Failed ${post.id}:`, err.message);
    run(`UPDATE posts SET status='failed', error=?, updated_at=datetime('now') WHERE id=?`,
      [err.message, post.id]);
  }
}

module.exports = { startScheduler, publishPost };
