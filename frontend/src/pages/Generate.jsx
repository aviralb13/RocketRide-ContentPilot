import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { generateContent, pollStatus } from '../lib/api.js';

const TONES     = ['professional','casual','inspirational','educational','humorous','bold'];
const PLATFORMS = ['linkedin','medium'];
const STAGES = [
  { label:'Webhook Source',   desc:'Receiving input',          color:'#3b82f6' },
  { label:'Prompt Builder',   desc:'Constructing AI prompts',  color:'#8b5cf6' },
  { label:'OpenAI GPT-4o',    desc:'Generating content',       color:'#ec4899' },
  { label:'Response Parser',  desc:'Formatting output',        color:'#10b981' },
  { label:'Pipeline Output',  desc:'Content ready!',           color:'#f59e0b' },
];

const inp = { width:'100%', background:'#1e293b', border:'1px solid #334155', borderRadius:10, padding:'10px 14px', fontSize:14, color:'#f1f5f9', outline:'none' };

export default function Generate() {
  const [form, setForm] = useState({ topic:'', tone:'professional', platforms:['linkedin','medium'], keywords:'' });
  const [loading, setLoading] = useState(false);
  const [stage, setStage]     = useState(-1);
  const [error, setError]     = useState('');
  const pollRef  = useRef(null);
  const timerRef = useRef(null);
  const nav = useNavigate();

  useEffect(() => () => { clearInterval(pollRef.current); clearInterval(timerRef.current); }, []);

  function togglePlatform(p) {
    setForm(f => ({ ...f, platforms: f.platforms.includes(p) ? f.platforms.filter(x=>x!==p) : [...f.platforms, p] }));
  }

  function animateStages() {
    let i = 0; setStage(0);
    timerRef.current = setInterval(() => { i++; if (i < STAGES.length-1) setStage(i); }, 1800);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.topic.trim()) return;
    if (!form.platforms.length) { setError('Select at least one platform'); return; }
    setError(''); setLoading(true); setStage(-1);

    try {
      const { data } = await generateContent({
        topic: form.topic.trim(), tone: form.tone, platforms: form.platforms,
        keywords: form.keywords ? form.keywords.split(',').map(k=>k.trim()).filter(Boolean) : [],
      });

      animateStages();

      pollRef.current = setInterval(async () => {
        const { data: s } = await pollStatus(data.post_id);
        if (s.status === 'draft') {
          clearInterval(pollRef.current); clearInterval(timerRef.current);
          setStage(STAGES.length-1);
          setTimeout(() => nav(`/post/${data.post_id}`), 600);
        } else if (s.status === 'failed') {
          clearInterval(pollRef.current); clearInterval(timerRef.current);
          setError('Generation failed: ' + (s.error||'Unknown error'));
          setLoading(false); setStage(-1);
        }
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
      setLoading(false); setStage(-1);
    }
  }

  return (
    <div>
      <h1 style={{ fontSize:24, fontWeight:800, color:'#f1f5f9', marginBottom:4 }}>Generate Content </h1>
      <p style={{ fontSize:14, color:'#64748b', marginBottom:26 }}>Enter a topic and the RocketRide pipeline creates platform-ready content.</p>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 400px', gap:22, alignItems:'start' }}>
        {/* Form */}
        <div style={{ background:'#0f172a', border:'1px solid #1e293b', borderRadius:16, padding:24 }}>
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom:16 }}>
              <label style={{ display:'block', fontSize:11, fontWeight:700, color:'#64748b', textTransform:'uppercase', letterSpacing:'.05em', marginBottom:6 }}>Topic *</label>
              <input style={inp} placeholder="e.g. The future of AI in healthcare" value={form.topic} onChange={e=>setForm(f=>({...f,topic:e.target.value}))} disabled={loading} />
            </div>

            <div style={{ marginBottom:16 }}>
              <label style={{ display:'block', fontSize:11, fontWeight:700, color:'#64748b', textTransform:'uppercase', letterSpacing:'.05em', marginBottom:8 }}>Tone</label>
              <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                {TONES.map(t => (
                  <button key={t} type="button" onClick={()=>setForm(f=>({...f,tone:t}))} disabled={loading}
                    style={{ padding:'5px 14px', borderRadius:20, fontSize:12, fontWeight:500, cursor:'pointer', border:'none', background: form.tone===t ? '#2563eb':'#1e293b', color: form.tone===t ? '#fff':'#94a3b8' }}>
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom:16 }}>
              <label style={{ display:'block', fontSize:11, fontWeight:700, color:'#64748b', textTransform:'uppercase', letterSpacing:'.05em', marginBottom:8 }}>Platforms</label>
              <div style={{ display:'flex', gap:10 }}>
                {PLATFORMS.map(p => {
                  const on = form.platforms.includes(p);
                  const accent = p==='linkedin' ? '#0077b5' : '#00ab6c';
                  return (
                    <button key={p} type="button" onClick={()=>togglePlatform(p)} disabled={loading}
                      style={{ padding:'8px 20px', borderRadius:10, fontSize:13, fontWeight:600, cursor:'pointer', border:`2px solid ${on ? accent :'#334155'}`, background: on ? `${accent}22`:'#1e293b', color: on ? (p==='linkedin'?'#38bdf8':'#34d399') :'#64748b' }}>
                      {p==='linkedin' ? 'LinkedIn' : 'Medium'}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ marginBottom:22 }}>
              <label style={{ display:'block', fontSize:11, fontWeight:700, color:'#64748b', textTransform:'uppercase', letterSpacing:'.05em', marginBottom:6 }}>Keywords (optional, comma-separated)</label>
              <input style={inp} placeholder="AI, productivity, leadership" value={form.keywords} onChange={e=>setForm(f=>({...f,keywords:e.target.value}))} disabled={loading} />
            </div>

            {error && <div style={{ background:'rgba(220,38,38,.1)', border:'1px solid rgba(220,38,38,.3)', borderRadius:8, padding:'10px 14px', fontSize:13, color:'#f87171', marginBottom:14 }}>⚠️ {error}</div>}

            <button type="submit" disabled={loading || !form.topic.trim()}
              style={{ width:'100%', padding:'13px', borderRadius:12, fontSize:15, fontWeight:700, background: loading?'#1e293b':'#2563eb', color: loading?'#475569':'#fff', border:'none', cursor: loading?'not-allowed':'pointer' }}>
              {loading ? 'Generating via RocketRide…' : 'Generate with RocketRide'}
            </button>
          </form>
        </div>

        {/* Pipeline visual */}
        <div style={{ background:'#0f172a', border:'1px solid #1e293b', borderRadius:16, padding:22 }}>
          <div style={{ fontSize:11, fontWeight:700, color:'#475569', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:18 }}>RocketRide Pipeline</div>

          {STAGES.map((s, i) => {
            const isActive = stage===i, isDone = stage>i, pending = stage<i;
            return (
              <div key={i}>
                <div style={{
                  display:'flex', alignItems:'center', gap:12, padding:'10px 14px', borderRadius:12, marginBottom:4,
                  background: isActive?`${s.color}18`:isDone?'rgba(16,185,129,.08)':'#1e293b',
                  border:`1px solid ${isActive?s.color+'50':isDone?'rgba(16,185,129,.25)':'#334155'}`,
                  opacity: pending&&!loading ? 0.45 : 1, transition:'all .4s',
                }}>
                  <span style={{ fontSize:18 }}>{isDone?' ':s.icon}</span>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:13, fontWeight:600, color: isActive?'#f1f5f9':isDone?'#4ade80':'#94a3b8' }}>{s.label}</div>
                    <div style={{ fontSize:11, color:'#475569' }}>{isActive?s.desc:isDone?'Completed':s.desc}</div>
                  </div>
                  {isActive && <div style={{ width:8, height:8, borderRadius:'50%', background:s.color, animation:'pulse 1s ease-in-out infinite' }} />}
                </div>
                {i < STAGES.length-1 && <div style={{ width:2, height:14, background:isDone?'#10b981':'#1e293b', margin:'0 auto 4px', borderRadius:2 }} />}
              </div>
            );
          })}

          {!loading && stage===-1 && (
            <div style={{ marginTop:16, padding:'12px 14px', background:'#1e293b', borderRadius:10, fontSize:12, color:'#475569', lineHeight:1.7 }}>
              <strong style={{ color:'#64748b' }}>How it works:</strong><br/>
              Your topic flows through 5 RocketRide nodes — webhook ingestion → prompt engineering → GPT-4o → JSON parsing → structured output. Uses <code style={{ color:'#94a3b8' }}>ROCKETRIDE_APIKEY</code> to authenticate with your local server.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
