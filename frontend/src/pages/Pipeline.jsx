import React, { useEffect, useState } from 'react';
import { getPipelineStatus, getPipelineDefinition, getPipelineRuns } from '../lib/api.js';
import { formatDistanceToNow } from 'date-fns';

const NODES = [
  { x:10,  label:'Webhook',       sub:'Source',         icon:'📡', color:'#3b82f6' },
  { x:190, label:'Prompt Builder',sub:'Python Node',    icon:'🔧', color:'#8b5cf6' },
  { x:370, label:'GPT-4o',        sub:'LLM Node',       icon:'🤖', color:'#ec4899' },
  { x:550, label:'Parser',        sub:'Python Node',    icon:'⚙️', color:'#10b981' },
  { x:730, label:'Output',        sub:'Infrastructure', icon:'📤', color:'#f59e0b' },
];

export default function Pipeline() {
  const [status, setStatus]   = useState(null);
  const [def, setDef]         = useState(null);
  const [runs, setRuns]       = useState([]);

  useEffect(() => {
    getPipelineStatus().then(r=>setStatus(r.data)).catch(()=>setStatus({connected:false}));
    getPipelineDefinition().then(r=>setDef(r.data)).catch(()=>{});
    getPipelineRuns().then(r=>setRuns(r.data.runs||[])).catch(()=>{});
  }, []);

  return (
    <div>
      <h1 style={{ fontSize:24, fontWeight:800, color:'#f1f5f9', marginBottom:4 }}>Pipeline Inspector </h1>
      <p style={{ fontSize:14, color:'#64748b', marginBottom:26 }}>RocketRide pipeline definition and execution history</p>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 340px', gap:22, alignItems:'start' }}>
        <div>
          {/* Status */}
          <div style={{ background:'#0f172a', border:`1px solid ${status?.connected?'rgba(22,163,74,.3)':'rgba(220,38,38,.3)'}`, borderRadius:14, padding:'13px 18px', marginBottom:18, display:'flex', alignItems:'center', gap:12 }}>
            <div style={{ width:10, height:10, borderRadius:'50%', background:status?.connected?'#4ade80':'#f87171', boxShadow:`0 0 8px ${status?.connected?'#4ade80':'#f87171'}` }} />
            <div>
              <div style={{ fontSize:13, fontWeight:600, color:'#f1f5f9' }}>
                RocketRide Server — {status?.connected ? 'Connected' : 'Offline'}
              </div>
              <div style={{ fontSize:12, color:'#64748b' }}>
                {status?.uri||'http://localhost:5565'} · Auth: <code style={{ color:'#94a3b8' }}>ROCKETRIDE_APIKEY</code> · {status?.connected ? 'C++ runtime active' : 'Start server in VS Code'}
              </div>
            </div>
          </div>

          {/* Visual graph */}
          <div style={{ background:'#0f172a', border:'1px solid #1e293b', borderRadius:16, padding:28 }}>
            <div style={{ fontSize:11, fontWeight:700, color:'#475569', textTransform:'uppercase', letterSpacing:'.08em', marginBottom:20 }}>content_generator.pipe</div>

            <svg viewBox="0 0 870 130" style={{ width:'100%', height:130, display:'block' }}>
              {/* Animated connection lines */}
              {[130,310,490,670].map((x,i)=>(
                <line key={i} x1={x} y1={65} x2={x+60} y2={65} stroke="#3b82f6" strokeWidth="2"
                  strokeDasharray="6 3" style={{ animation:'dash 1.2s linear infinite' }} />
              ))}
              {/* Arrow tips */}
              {[178,358,538,718].map((x,i)=>(
                <polygon key={'a'+i} points={`${x},58 ${x+12},65 ${x},72`} fill="#3b82f6" opacity=".7"/>
              ))}
              {/* Nodes */}
              {NODES.map(({ x, label, sub, icon, color })=>(
                <g key={x}>
                  <rect x={x} y={20} width={110} height={90} rx={12} fill="#1e293b" stroke={color} strokeWidth="1.5"/>
                  <text x={x+55} y={50} textAnchor="middle" fontSize="18">{icon}</text>
                  <text x={x+55} y={72} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#f1f5f9">{label}</text>
                  <text x={x+55} y={88} textAnchor="middle" fontSize="9" fill="#64748b">{sub}</text>
                  {/* input/output dots */}
                  <circle cx={x}     cy={65} r="4.5" fill={color}/>
                  <circle cx={x+110} cy={65} r="4.5" fill={color}/>
                </g>
              ))}
            </svg>

            <div style={{ display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:8, marginTop:18 }}>
              {[
                { t:'Webhook Source',   d:'Receives HTTP POST input',        c:'#3b82f6' },
                { t:'Prompt Builder',   d:'Structures platform-specific prompts', c:'#8b5cf6' },
                { t:'OpenAI GPT-4o',    d:'Generates content with LLM node', c:'#ec4899' },
                { t:'Response Parser',  d:'Parses & validates JSON output',  c:'#10b981' },
                { t:'Output Node',      d:'Returns result to backend',       c:'#f59e0b' },
              ].map(({ t, d, c })=>(
                <div key={t} style={{ background:'#1e293b', borderRadius:8, padding:'8px 10px', borderTop:`2px solid ${c}` }}>
                  <div style={{ fontSize:11, fontWeight:600, color:'#e2e8f0', marginBottom:3 }}>{t}</div>
                  <div style={{ fontSize:10, color:'#64748b' }}>{d}</div>
                </div>
              ))}
            </div>
          </div>

          {def && (
            <details style={{ marginTop:14 }}>
              <summary style={{ cursor:'pointer', fontSize:13, color:'#64748b', padding:'6px 0' }}> Raw Pipeline JSON</summary>
              <pre style={{ background:'#0a0f1e', border:'1px solid #1e293b', borderRadius:10, padding:14, fontSize:11, color:'#94a3b8', overflow:'auto', maxHeight:260, marginTop:8 }}>
                {JSON.stringify(def,null,2)}
              </pre>
            </details>
          )}
        </div>

        {/* Run history */}
        <div style={{ background:'#0f172a', border:'1px solid #1e293b', borderRadius:16, padding:20 }}>
          <div style={{ fontSize:11, fontWeight:700, color:'#475569', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:14 }}>Recent Runs</div>
          {runs.length===0
            ? <div style={{ textAlign:'center', padding:'28px 0', color:'#475569', fontSize:13 }}>No runs yet</div>
            : runs.slice(0,15).map(r=>(
              <div key={r.id} style={{ padding:'9px 12px', borderRadius:10, marginBottom:8, background:'#1e293b', border:'1px solid #334155' }}>
                <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4 }}>
                  <span style={{ fontSize:14 }}>{r.status==='completed'?' ':r.status==='running'?' ':' '}</span>
                  <span style={{ fontSize:12, fontWeight:600, color:'#e2e8f0', flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{r.topic||'—'}</span>
                </div>
                <div style={{ fontSize:11, color:'#475569', display:'flex', gap:10 }}>
                  <span>{formatDistanceToNow(new Date(r.started_at))} ago</span>
                  {r.duration_ms && <span>{(r.duration_ms/1000).toFixed(1)}s</span>}
                  {r.via && <span style={{ color:'#64748b' }}>·{r.via}</span>}
                </div>
              </div>
            ))
          }
        </div>
      </div>

      <style>{`@keyframes dash { to { stroke-dashoffset:-18; } }`}</style>
    </div>
  );
}
