import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getPost, updatePost, schedulePost, publishPost, deletePost } from '../lib/api.js';
import { format } from 'date-fns';

const card = { background:'#0f172a', border:'1px solid #1e293b', borderRadius:14, padding:22, marginBottom:18 };
const BADGE = { draft:['#60a5fa','rgba(37,99,235,.2)'], scheduled:['#fbbf24','rgba(245,158,11,.2)'], published:['#4ade80','rgba(22,163,74,.2)'], generating:['#a78bfa','rgba(139,92,246,.2)'], failed:['#f87171','rgba(220,38,38,.2)'] };
const btn = (c='blue') => ({
  padding:'9px 18px', borderRadius:10, fontSize:13, fontWeight:600, cursor:'pointer', border:'none',
  background: c==='blue'?'#2563eb':c==='green'?'rgba(22,163,74,.2)':c==='yellow'?'rgba(245,158,11,.2)':'rgba(220,38,38,.2)',
  color: c==='blue'?'#fff':c==='green'?'#4ade80':c==='yellow'?'#fbbf24':'#f87171',
  borderWidth: c!=='blue'?1:0, borderStyle:'solid',
  borderColor: c==='green'?'rgba(22,163,74,.4)':c==='yellow'?'rgba(245,158,11,.4)':'rgba(220,38,38,.4)',
});

export default function PostDetail() {
  const { id } = useParams();
  const nav     = useNavigate();
  const [post, setPost]     = useState(null);
  const [tab, setTab]       = useState('linkedin');
  const [editing, setEdit]  = useState(false);
  const [liText, setLiText] = useState('');
  const [mdText, setMdText] = useState('');
  const [schedVal, setSched]= useState('');
  const [msg, setMsg]       = useState('');
  const [loading, setLoad]  = useState(true);

  useEffect(() => { load(); }, [id]);

  async function load() {
    try {
      const { data } = await getPost(id);
      setPost(data);
      setLiText(data.linkedin_content?.post || '');
      setMdText(data.medium_content?.body || '');
      if (!data.platforms?.includes('linkedin') && data.platforms?.includes('medium')) setTab('medium');
    } catch { nav('/history'); }
    finally { setLoad(false); }
  }

  async function save() {
    const u = {};
    if (post.linkedin_content) u.linkedin_content = { ...post.linkedin_content, post: liText };
    if (post.medium_content)   u.medium_content   = { ...post.medium_content, body: mdText };
    await updatePost(id, u); setEdit(false); flash('Saved'); load();
  }

  async function sched() {
    if (!schedVal) return;
    try { await schedulePost(id, new Date(schedVal).toISOString()); flash('Scheduled 📅'); load(); }
    catch(e) { flash('Error: ' + (e.response?.data?.error||e.message)); }
  }

  async function publish() {
    if (!confirm('Publish now?')) return;
    await publishPost(id); flash('Published'); load();
  }

  async function del() {
    if (!confirm('Delete?')) return;
    await deletePost(id); nav('/history');
  }

  function flash(m) { setMsg(m); setTimeout(()=>setMsg(''), 3000); }

  if (loading) return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:300, color:'#475569' }}>Loading…</div>;
  if (!post) return null;

  const [bc, bbg] = BADGE[post.status] || BADGE.draft;

  const tabBtn = (t, label) => (
    <button onClick={()=>setTab(t)} style={{ padding:'7px 16px', borderRadius:8, fontSize:13, fontWeight:600, cursor:'pointer', border:'none', background:tab===t?'#2563eb':'transparent', color:tab===t?'#fff':'#64748b' }}>{label}</button>
  );

  return (
    <div>
      <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:22 }}>
        <button onClick={()=>nav(-1)} style={{ background:'#1e293b', border:'none', color:'#94a3b8', padding:'6px 12px', borderRadius:8, cursor:'pointer', fontSize:13 }}>← Back</button>
        <h1 style={{ flex:1, fontSize:20, fontWeight:800, color:'#f1f5f9', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{post.topic}</h1>
        <span style={{ padding:'3px 12px', borderRadius:20, fontSize:12, fontWeight:600, color:bc, background:bbg }}>{post.status}</span>
        {post.via && <span style={{ fontSize:11, color:'#475569' }}>via {post.via}</span>}
      </div>

      {msg && <div style={{ background:'rgba(22,163,74,.12)', border:'1px solid rgba(22,163,74,.3)', borderRadius:10, padding:'9px 14px', fontSize:13, color:'#4ade80', marginBottom:14 }}>{msg}</div>}

      <div style={{ display:'grid', gridTemplateColumns:'1fr 300px', gap:18, alignItems:'start' }}>
        <div>
          <div style={card}>
            <div style={{ display:'flex', gap:8, marginBottom:18, background:'#1e293b', padding:4, borderRadius:10, width:'fit-content' }}>
              {post.platforms?.includes('linkedin') && tabBtn('linkedin', ' LinkedIn')}
              {post.platforms?.includes('medium')   && tabBtn('medium',   ' Medium')}
            </div>

            {tab==='linkedin' && post.linkedin_content && (
              <div>
                <div style={{ fontSize:12, color:'#64748b', marginBottom:8 }}>Hook: <em style={{ color:'#94a3b8' }}>{post.linkedin_content.hook}</em></div>
                {editing
                  ? <textarea style={{ width:'100%', background:'#1e293b', border:'1px solid #334155', borderRadius:10, padding:'12px 14px', fontSize:13, color:'#f1f5f9', outline:'none', resize:'vertical', minHeight:220, fontFamily:'inherit' }} value={liText} onChange={e=>setLiText(e.target.value)} />
                  : <div style={{ background:'#1e293b', border:'1px solid #334155', borderRadius:10, padding:'14px 16px', fontSize:14, color:'#e2e8f0', whiteSpace:'pre-wrap', lineHeight:1.7 }}>{post.linkedin_content.post}</div>
                }
                <div style={{ marginTop:10, display:'flex', gap:6, flexWrap:'wrap' }}>
                  {(post.linkedin_content.hashtags||[]).map(h=>(
                    <span key={h} style={{ padding:'3px 10px', borderRadius:20, background:'rgba(0,119,181,.15)', color:'#38bdf8', fontSize:12 }}>{h.startsWith('#')?h:'#'+h}</span>
                  ))}
                </div>
              </div>
            )}

            {tab==='medium' && post.medium_content && (
              <div>
                <div style={{ fontSize:20, fontWeight:800, color:'#f1f5f9', marginBottom:4 }}>{post.medium_content.title}</div>
                <div style={{ fontSize:13, color:'#64748b', marginBottom:12 }}>{post.medium_content.subtitle}</div>
                {editing
                  ? <textarea style={{ width:'100%', background:'#1e293b', border:'1px solid #334155', borderRadius:10, padding:'12px 14px', fontSize:13, color:'#f1f5f9', outline:'none', resize:'vertical', minHeight:300, fontFamily:'monospace' }} value={mdText} onChange={e=>setMdText(e.target.value)} />
                  : <div style={{ background:'#1e293b', border:'1px solid #334155', borderRadius:10, padding:'14px 16px', fontSize:13, color:'#cbd5e1', whiteSpace:'pre-wrap', lineHeight:1.8, maxHeight:380, overflowY:'auto' }}>{post.medium_content.body}</div>
                }
                <div style={{ marginTop:10, display:'flex', gap:6, flexWrap:'wrap' }}>
                  {(post.medium_content.tags||[]).map(t=>(
                    <span key={t} style={{ padding:'3px 10px', borderRadius:20, background:'rgba(0,171,108,.15)', color:'#34d399', fontSize:12 }}>{t}</span>
                  ))}
                </div>
              </div>
            )}

            {post.status==='draft' && (
              <div style={{ marginTop:16, display:'flex', gap:10 }}>
                {editing
                  ? <><button onClick={save} style={btn('blue')}>💾 Save</button><button onClick={()=>setEdit(false)} style={{ ...btn('red'), background:'transparent' }}>Cancel</button></>
                  : <button onClick={()=>setEdit(true)} style={{ ...btn('blue'), background:'#1e293b', color:'#94a3b8', border:'1px solid #334155' }}>✏️ Edit</button>
                }
              </div>
            )}
          </div>

          {post.meta && Object.keys(post.meta).length > 0 && (
            <div style={card}>
              <div style={{ fontSize:11, fontWeight:700, color:'#475569', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:12 }}>Metadata</div>
              <div style={{ display:'flex', gap:20, flexWrap:'wrap', fontSize:13, color:'#94a3b8' }}>
                {post.meta.reading_time_minutes && <span>⏱ {post.meta.reading_time_minutes} min read</span>}
                {post.meta.seo_score           && <span>📈 SEO {post.meta.seo_score}/100</span>}
                {post.meta.tone                && <span>🎭 {post.meta.tone}</span>}
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div>
          {['draft','scheduled'].includes(post.status) && (
            <div style={card}>
              <div style={{ fontSize:11, fontWeight:700, color:'#475569', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:14 }}>Publish</div>
              <button onClick={publish} style={{ ...btn('green'), width:'100%', marginBottom:14 }}>🚀 Publish Now</button>
              <div style={{ fontSize:11, color:'#475569', textAlign:'center', marginBottom:10 }}>— or schedule —</div>
              <input type="datetime-local" min={new Date().toISOString().slice(0,16)}
                style={{ width:'100%', background:'#1e293b', border:'1px solid #334155', borderRadius:8, padding:'8px 12px', fontSize:13, color:'#f1f5f9', outline:'none', marginBottom:10, cursor:'pointer' }}
                value={schedVal} onChange={e=>setSched(e.target.value)} />
              <button onClick={sched} disabled={!schedVal} style={{ ...btn('yellow'), width:'100%', opacity:schedVal?1:.5 }}>📅 Schedule</button>
              {post.scheduled_at && <div style={{ marginTop:10, fontSize:11, color:'#64748b' }}>Scheduled: {format(new Date(post.scheduled_at),'MMM d, yyyy h:mm a')}</div>}
            </div>
          )}

          <div style={card}>
            <div style={{ fontSize:11, fontWeight:700, color:'#475569', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:12 }}>Details</div>
            <div style={{ fontSize:13, color:'#64748b', lineHeight:2.1 }}>
              <div> {(post.platforms||[]).join(', ')}</div>
              <div> {post.tone}</div>
              <div> {format(new Date(post.created_at),'MMM d, yyyy')}</div>
              {post.published_at && <div> {format(new Date(post.published_at),'MMM d, yyyy')}</div>}
            </div>
          </div>

          <button onClick={del} style={{ ...btn('red'), width:'100%' }}>🗑 Delete Post</button>
        </div>
      </div>
    </div>
  );
}
