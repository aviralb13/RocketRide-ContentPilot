const path = require('path');
const axios = require('axios');
const { RocketRideClient } = require('./rocketride-client');

const ROCKETRIDE_URI    = process.env.ROCKETRIDE_URI    || 'http://localhost:5565';
const ROCKETRIDE_APIKEY = process.env.ROCKETRIDE_APIKEY || 'MYAPIKEY';
const PIPELINE_FILE     = path.join(__dirname, '..', 'pipelines', 'content_generator.pipe');

// ── Real RocketRide pipeline ───────────────────────────────────────────────────
async function runContentPipeline(params) {
  const start = Date.now();
  const client = new RocketRideClient({ uri: ROCKETRIDE_URI, apiKey: ROCKETRIDE_APIKEY });
  let token = null;
  try {
    await client.connect();
    const loaded = await client.use({ filepath: PIPELINE_FILE });
    token = loaded.token;
    const result = await client.send(token, JSON.stringify(params), { name: 'input.json' }, 'application/json');
    const raw = result.output || result.data || result;
    let content = typeof raw === 'string' ? JSON.parse(raw.replace(/```json\s*|```\s*/g,'').trim()) : raw?.content || raw;
    return { success: true, content, duration_ms: Date.now()-start, pipeline_token: token };
  } catch (err) {
    return { success: false, error: err.message, duration_ms: Date.now()-start };
  } finally {
    if (token) await client.terminate(token).catch(()=>{});
    await client.disconnect().catch(()=>{});
  }
}

// ── Gemini fallback ────────────────────────────────────────────────────────────
async function callGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 3000 }
      },
      { timeout: 60000 }
    );
    return res.data.candidates[0].content.parts[0].text;
  } catch (err) {
    console.warn('[Gemini] Call failed:', err.response?.data?.error?.message || err.message);
    return null;
  }
}

// ── OpenAI fallback ────────────────────────────────────────────────────────────
async function callOpenAI(prompt) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || !apiKey.startsWith('sk-')) return null;

  try {
    const res = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      { model: 'gpt-4o', temperature: 0.7, max_tokens: 3000,
        messages: [
          { role: 'system', content: 'You are ContentPilot. Always respond with valid JSON only — no markdown, no preamble.' },
          { role: 'user', content: prompt }
        ]
      },
      { headers: { Authorization: `Bearer ${apiKey}` }, timeout: 60000 }
    );
    return res.data.choices[0].message.content;
  } catch (err) {
    console.warn('[OpenAI] Call failed:', err.message);
    return null;
  }
}

// ── Build prompt ───────────────────────────────────────────────────────────────
function buildPrompt(params) {
  const { topic, tone = 'professional', platforms = ['linkedin','medium'], keywords = [] } = params;
  const kwStr = keywords.length ? keywords.join(', ') : 'none';
  return `You are an expert content creator. Generate social media content.

Topic: ${topic}
Tone: ${tone}
Keywords: ${kwStr}
Platforms: ${platforms.join(', ')}

Respond ONLY with valid JSON — no markdown fences, no extra text:
{
  "linkedin": {
    "post": "[LinkedIn post max 3000 chars with emojis and line breaks, ends with hashtags]",
    "hook": "[compelling opening line]",
    "hashtags": ["#Tag1", "#Tag2", "#Tag3"]
  },
  "medium": {
    "title": "[compelling article title]",
    "subtitle": "[one-sentence subtitle]",
    "body": "[full markdown article 600-800 words with ## headings and bullet points]",
    "tags": ["tag1", "tag2", "tag3"]
  },
  "meta": {
    "topic": "${topic}",
    "tone": "${tone}",
    "reading_time_minutes": 4,
    "seo_score": 85
  }
}`;
}

// ── Template fallback (no API key needed) ─────────────────────────────────────
function templateFallback(params) {
  const { topic, tone = 'professional', platforms = ['linkedin','medium'] } = params;
  return {
    linkedin: platforms.includes('linkedin') ? {
      post: `🚀 Let's talk about ${topic}.\n\nIn today's fast-moving landscape, mastering ${topic} is the difference between leading and following.\n\nHere's what most people miss:\n\n✅ It's not just a trend — it's a fundamental shift\n✅ The tools are more accessible than ever\n✅ Early movers are already seeing 3–5x results\n\nI've been deep in ${topic} for months. The insights are game-changing.\n\nDrop a comment if you want to discuss 👇\n\n#${topic.replace(/\s+/g,'')} #Innovation #FutureOfWork #AI #Technology`,
      hook: `🚀 Let's talk about ${topic}.`,
      hashtags: [`#${topic.replace(/\s+/g,'')}`, '#Innovation', '#FutureOfWork', '#AI'],
    } : null,
    medium: platforms.includes('medium') ? {
      title: `The Complete Guide to ${topic}: What You Need to Know in 2026`,
      subtitle: `A practical deep-dive into ${topic} and why it matters for your career.`,
      body: `## Introduction\n\n${topic} is reshaping industries at a pace few anticipated.\n\n## Why ${topic} Matters\n\n- **40% productivity improvement** reported by early adopters\n- **Lower barrier to entry** than ever before\n- **Compounding advantage** for those who start now\n\n## Getting Started\n\n### Step 1 — Assess where you are\nMap your current workflows and identify bottlenecks.\n\n### Step 2 — Start small\nPick one high-impact use case. Prove value, then scale.\n\n### Step 3 — Measure everything\nDefine KPIs before you start. Track weekly.\n\n## Common Mistakes\n\n1. Trying to do too much at once\n2. Ignoring the human element\n3. Skipping the planning phase\n\n## Conclusion\n\n${topic} is not optional anymore. The best time to start was yesterday. The second best time is now.`,
      tags: [topic, 'Technology', 'Innovation', 'Productivity'],
    } : null,
    meta: { topic, tone, reading_time_minutes: 4, seo_score: 82 },
  };
}

// ── Main orchestrator ──────────────────────────────────────────────────────────
async function generateContent(params) {
  const start = Date.now();

  // 1. Try RocketRide pipeline first
  if (process.env.USE_SIMULATION !== 'true') {
    const result = await runContentPipeline(params);
    if (result.success) {
      console.log('[ContentPilot] Generated via RocketRide pipeline');
      return result;
    }
    console.log('[ContentPilot] RocketRide unavailable, trying AI fallback...');
  }

  // 2. Try Gemini
  const prompt = buildPrompt(params);
  const geminiRaw = await callGemini(prompt);
  if (geminiRaw) {
    try {
      const content = JSON.parse(geminiRaw.replace(/```json\s*|```\s*/g,'').trim());
      console.log('[ContentPilot] Generated via Gemini');
      return { success: true, via: 'gemini', content, duration_ms: Date.now()-start, pipeline_token: 'gemini-'+Date.now() };
    } catch (e) {
      console.warn('[Gemini] JSON parse failed:', e.message);
    }
  }

  // 3. Try OpenAI
  const openaiRaw = await callOpenAI(prompt);
  if (openaiRaw) {
    try {
      const content = JSON.parse(openaiRaw.replace(/```json\s*|```\s*/g,'').trim());
      console.log('[ContentPilot] Generated via OpenAI');
      return { success: true, via: 'openai', content, duration_ms: Date.now()-start, pipeline_token: 'openai-'+Date.now() };
    } catch (e) {
      console.warn('[OpenAI] JSON parse failed:', e.message);
    }
  }

  // 4. Template fallback
  console.log('[ContentPilot] Using template fallback');
  return {
    success: true, via: 'template',
    content: templateFallback(params),
    duration_ms: Date.now()-start,
    pipeline_token: 'template-'+Date.now(),
  };
}

// ── Health check ───────────────────────────────────────────────────────────────
async function checkHealth() {
  const client = new RocketRideClient({ uri: ROCKETRIDE_URI, apiKey: ROCKETRIDE_APIKEY });
  try {
    await client.connect();
    await client.disconnect();
    return { connected: true, uri: ROCKETRIDE_URI };
  } catch {
    return { connected: false, uri: ROCKETRIDE_URI };
  }
}

module.exports = { generateContent, checkHealth };
