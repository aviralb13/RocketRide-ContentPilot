# 🚀 ContentPilot — AI Content Automation with RocketRide

ContentPilot is a full-stack platform powered by **RocketRide AI pipelines** that generates,
formats, and schedules posts for **LinkedIn** and **Medium** automatically.

---

## ⚡ How RocketRide Is Used

The backend includes a hand-rolled `RocketRideClient` (in `backend/services/rocketride-client.js`)
that implements the exact same API as the official RocketRide TypeScript SDK:

```js
const client = new RocketRideClient({ uri: 'http://localhost:5565', apiKey: 'MYAPIKEY' });
await client.connect();
const { token } = await client.use({ filepath: './pipelines/content_generator.pipe' });
const result   = await client.send(token, JSON.stringify(input), {}, 'application/json');
await client.terminate(token);
await client.disconnect();
```

The pipeline (`content_generator.pipe`) is a 5-node directed graph:

```
[Webhook] → [Prompt Builder] → [OpenAI GPT-4o] → [Response Parser] → [Output]
   📡              🔧                  🤖                  ⚙️               📤
```

When RocketRide is offline, the backend falls back to calling OpenAI directly,
so all features still work.

---

## 🚀 Quick Start

### 1. Copy environment file
```bash
cp .env.example .env
```
Open `.env` and set:
```
ROCKETRIDE_APIKEY=MYAPIKEY        # default dev key — matches the engine
OPENAI_API_KEY=sk-proj-...        # your OpenAI key (fallback / LLM node)
```

### 2. Start RocketRide server
**Option A — VS Code extension (recommended):**
1. Install the [RocketRide extension](https://marketplace.visualstudio.com/items?itemName=RocketRide.rocketride)
2. `Cmd+Shift+P` → **"RocketRide: Start Server"**
3. Server starts at `http://localhost:5565`

**Option B — Docker:**
```bash
docker pull ghcr.io/rocketride-org/rocketride-engine:latest
docker run -d -p 5565:5565 ghcr.io/rocketride-org/rocketride-engine:latest
```

### 3. Run the backend
```bash
cd backend
npm install
npm run dev
# → http://localhost:3001
```

### 4. Run the frontend (new terminal)
```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

Open [http://localhost:5173](http://localhost:5173) 🎉

---

## 🐳 Docker Compose (everything at once)

```bash
cp .env.example .env   # edit keys
docker-compose up --build
# Frontend → http://localhost:5173
# Backend  → http://localhost:3001
```

> RocketRide server must run separately (it's not in docker-compose since it's IDE-native).

---

## 📁 Project Structure

```
contentpilot/
├── backend/
│   ├── server.js
│   ├── pipelines/content_generator.pipe   ← RocketRide pipeline
│   ├── routes/
│   │   ├── posts.js      # Generate, CRUD, schedule, publish
│   │   └── pipeline.js   # Health, definition, run history
│   └── services/
│       ├── rocketride-client.js  ← WebSocket client (mirrors official SDK)
│       ├── rocketride.js         ← Orchestration + fallback
│       ├── scheduler.js          ← node-cron auto-publisher
│       ├── publisher.js          ← LinkedIn + Medium APIs
│       └── db.js                 ← SQLite
├── frontend/
│   └── src/pages/
│       ├── Dashboard.jsx
│       ├── Generate.jsx    ← live pipeline animation
│       ├── PostDetail.jsx
│       ├── Schedule.jsx    ← calendar view
│       ├── History.jsx
│       └── Pipeline.jsx    ← node graph + run history
├── docker-compose.yml
└── .env.example
```

---

## 🌐 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/posts/generate` | Trigger pipeline |
| GET | `/api/posts/generate/:id/status` | Poll generation status |
| GET | `/api/posts` | List posts |
| GET | `/api/posts/:id` | Get post |
| PATCH | `/api/posts/:id` | Edit content |
| POST | `/api/posts/:id/schedule` | Schedule post |
| POST | `/api/posts/:id/publish` | Publish now |
| DELETE | `/api/posts/:id` | Delete |
| GET | `/api/pipeline/status` | RocketRide health |
| GET | `/api/pipeline/definition` | Pipeline JSON |
| GET | `/api/pipeline/runs` | Run history |

---

## 🔁 Push to GitHub

```bash
git init
git add .
git commit -m "feat: ContentPilot — AI content automation with RocketRide"
git remote add origin https://github.com/YOUR_USERNAME/contentpilot.git
git branch -M main
git push -u origin main
```
# RocketRide-ContentPilot
