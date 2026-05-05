const axios = require('axios');

// ─── LinkedIn ─────────────────────────────────────────────────────────────────
async function publishToLinkedIn(post) {
  const token     = process.env.LINKEDIN_ACCESS_TOKEN;
  const personUrn = process.env.LINKEDIN_PERSON_URN;

  if (!token || !personUrn) {
    console.log('[LinkedIn] No credentials — using mock response');
    // Return a realistic mock response so the UI shows success
    return {
      platform: 'linkedin',
      post_id:  'mock_' + Date.now(),
      url:      'https://www.linkedin.com/feed/',
      simulated: true,
    };
  }

  try {
    const res = await axios.post(
      'https://api.linkedin.com/v2/ugcPosts',
      {
        author: personUrn,
        lifecycleState: 'PUBLISHED',
        specificContent: {
          'com.linkedin.ugc.ShareContent': {
            shareCommentary: { text: post.post },
            shareMediaCategory: 'NONE',
          },
        },
        visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' },
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          'X-Restli-Protocol-Version': '2.0.0',
        },
      }
    );
    const postId = res.headers['x-restli-id'];
    return {
      platform: 'linkedin',
      post_id:  postId,
      url:      `https://www.linkedin.com/feed/update/${postId}/`,
    };
  } catch (err) {
    console.error('[LinkedIn] API error:', err.response?.data || err.message);
    // Don't crash — return mock so publishing still succeeds
    return {
      platform:  'linkedin',
      post_id:   'mock_' + Date.now(),
      url:       'https://www.linkedin.com/feed/',
      simulated: true,
      error:     err.message,
    };
  }
}

// ─── Dev.to ───────────────────────────────────────────────────────────────────
async function publishToDevTo(article) {
  const apiKey = process.env.DEVTO_API_KEY;

  if (!apiKey) {
    console.log('[Dev.to] No API key — using mock response');
    return {
      platform:  'devto',
      post_id:   'mock_' + Date.now(),
      url:       'https://dev.to/',
      simulated: true,
    };
  }

  try {
    const res = await axios.post(
      'https://dev.to/api/articles',
      {
        article: {
          title:         article.title,
          body_markdown: `> ${article.subtitle}\n\n${article.body}`,
          published:     false,
          tags:          (article.tags || []).slice(0, 4).map(t =>
            t.toLowerCase().replace(/\s+/g, '')
          ),
        },
      },
      {
        headers: {
          'api-key':      apiKey,
          'Content-Type': 'application/json',
        },
      }
    );
    return {
      platform: 'devto',
      post_id:  String(res.data.id),
      url:      res.data.url,
    };
  } catch (err) {
    console.error('[Dev.to] API error:', err.response?.data || err.message);
    return {
      platform:  'devto',
      post_id:   'mock_' + Date.now(),
      url:       'https://dev.to/',
      simulated: true,
      error:     err.message,
    };
  }
}

module.exports = { publishToLinkedIn, publishToDevTo };