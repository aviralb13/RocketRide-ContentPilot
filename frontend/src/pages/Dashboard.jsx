import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getPosts, getPipelineStatus } from '../lib/api.js';
import { formatDistanceToNow } from 'date-fns';

const badge = (s) => {
  const m = { draft:['#60a5fa','rgba(37,99,235,.2)'], scheduled:['#fbbf24','rgba(245,158,11,.2)'], published:['#4ade80','rgba(22,163,74,.2)'], generating:['#a78bfa','rgba(139,92,246,.2)'], failed:['#f87171','rgba(220,38,38,.2)'] };
  const [c, bg] = m[s] || m.draft;
  return { color: c, background: bg, padding:'2px 10px', borderRadius:20, fontSize:11, fontWeight:600 };
};

export default function Dashboard() {
  const [posts, setPosts]       = useState([]);
  const [rrOnline, setRrOnline] = useState(null);
  const nav = useNavigate();

  useEffect(() => {
    getPosts({ limit: 10 }).then(r => setPosts(r.data.posts || [])).catch(() => {});
    getPipelineStatus().then(r => setRrOnline(r.data.connected)).catch(() => setRrOnline(false));
  }, []);

  const counts = posts.reduce((a, p) => ({ ...a, [p.status]: (a[p.status]||0)+1 }), {});
  const stats  = [
    { label:'Total', val: posts.length },
    { label:'Published', val: counts.published||0},
    { label:'Scheduled', val: counts.scheduled||0 },
    { label:'Drafts', val: counts.draft||0 },
  ];

  return (
    <div>
      <h1 style={{ fontSize:26, fontWeight:800, color:'#f1f5f9', marginBottom:4 }}>Dashboard</h1>
      <p style={{ fontSize:14, color:'#64748b', marginBottom:28 }}>Generate, schedule, and publish AI content to LinkedIn & Medium</p>

      {/* Stats */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:14, marginBottom:24 }}>
        {stats.map(({ label, val, emoji }) => (
          <div key={label} style={{ background:'#0f172a', border:'1px solid #1e293b', borderRadius:14, padding:'18px 20px' }}>
            <div style={{ fontSize:22, marginBottom:8 }}>{emoji}</div>
            <div style={{ fontSize:30, fontWeight:800, color:'#f1f5f9', lineHeight:1 }}>{val}</div>
            <div style={{ fontSize:12, color:'#64748b', marginTop:4 }}>{label}</div>
          </div>
        ))}
      </div>

      {/* RocketRide banner */}
      <div style={{
        background: rrOnline ? 'rgba(22,163,74,.08)' : rrOnline === false ? 'rgba(245,158,11,.08)' : '#0f172a',
        border: `1px solid ${rrOnline ? 'rgba(22,163,74,.3)' : rrOnline === false ? 'rgba(245,158,11,.3)' : '#1e293b'}`,
        borderRadius:12, padding:'13px 18px', marginBottom:24, display:'flex', alignItems:'center', gap:12
      }}>
        <span style={{ fontSize:20 }}>{rrOnline ? '⚡' : rrOnline === false ? '⚠️' : '🔄'}</span>
        <div>
          <div style={{ fontSize:13, fontWeight:600, color: rrOnline ? '#4ade80' : rrOnline === false ? '#fbbf24' : '#94a3b8' }}>
            RocketRide — {rrOnline ? 'Connected & Running' : rrOnline === false ? 'Offline — Fallback Mode Active' : 'Checking…'}
          </div>
          <div style={{ fontSize:12, color:'#64748b', marginTop:2 }}>
            {rrOnline ? 'Pipelines executing on your local RocketRide server (port 5565)' : rrOnline === false ? 'Using OpenAI direct fallback. Start RocketRide in VS Code to use the full pipeline.' : ''}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div style={{ display:'flex', gap:12, marginBottom:28 }}>
        <button onClick={() => nav('/generate')} style={{ background:'#2563eb', color:'#fff', border:'none', padding:'11px 22px', borderRadius:10, fontSize:13, fontWeight:600, cursor:'pointer' }}>
          ✨ Generate Content
        </button>
        <button onClick={() => nav('/schedule')} style={{ background:'#1e293b', color:'#94a3b8', border:'1px solid #334155', padding:'11px 22px', borderRadius:10, fontSize:13, fontWeight:600, cursor:'pointer' }}>
          📅 View Schedule
        </button>
      </div>

      {/* Recent posts */}
      <div style={{ background:'#0f172a', border:'1px solid #1e293b', borderRadius:14, padding:22 }}>
        <div style={{ fontSize:11, fontWeight:700, color:'#475569', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:16 }}>Recent Posts</div>
        {posts.length === 0 ? (
          <div style={{ textAlign:'center', padding:48, color:'#475569' }}>
            <div style={{ fontSize:40, marginBottom:10 }}>📭</div>
            <div style={{ fontSize:13 }}>No posts yet. Generate your first one!</div>
          </div>
        ) : posts.map(p => (
          <div key={p.id} onClick={() => nav(`/post/${p.id}`)}
            style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 0', borderBottom:'1px solid #1e293b', cursor:'pointer' }}>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontSize:14, fontWeight:500, color:'#e2e8f0', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.topic}</div>
              <div style={{ fontSize:11, color:'#475569', marginTop:2 }}>
                {(Array.isArray(p.platforms) ? p.platforms : []).join(' · ')} · {formatDistanceToNow(new Date(p.created_at))} ago
              </div>
            </div>
            <span style={badge(p.status)}>{p.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
