import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { getPipelineStatus } from '../lib/api.js';

const NAV = [
  { to: '/',          label: 'Dashboard', },
  { to: '/generate',  label: 'Generate',  },
  { to: '/schedule',  label: 'Schedule', },
  { to: '/history',   label: 'History',   },
  { to: '/pipeline',  label: 'Pipeline',  },
];

const c = {
  sidebar: { width:220, flexShrink:0, background:'#0f172a', borderRight:'1px solid #1e293b', display:'flex', flexDirection:'column', height:'100vh' },
  logo: { padding:'20px 16px', borderBottom:'1px solid #1e293b', display:'flex', alignItems:'center', gap:10 },
  logoIcon: { width:32, height:32, background:'#2563eb', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', fontSize:16, flexShrink:0 },
  nav: { flex:1, padding:'12px 8px' },
  main: { flex:1, overflowY:'auto', padding:32 },
  inner: { maxWidth:1100, margin:'0 auto' },
};

export default function Layout({ children }) {
  const [rrStatus, setRrStatus] = useState(null);

  useEffect(() => {
    const check = () => getPipelineStatus().then(r => setRrStatus(r.data.connected)).catch(() => setRrStatus(false));
    check();
    const iv = setInterval(check, 30000);
    return () => clearInterval(iv);
  }, []);

  const statusColor  = rrStatus === true ? '#4ade80' : rrStatus === false ? '#f87171' : '#64748b';
  const statusBg     = rrStatus === true ? 'rgba(22,163,74,.12)' : rrStatus === false ? 'rgba(220,38,38,.12)' : '#1e293b';
  const statusBorder = rrStatus === true ? 'rgba(22,163,74,.3)' : rrStatus === false ? 'rgba(220,38,38,.3)' : '#334155';
  const statusLabel  = rrStatus === null ? 'Checking…' : rrStatus ? 'Online' : 'Offline';

  return (
    <div style={{ display:'flex', height:'100vh', overflow:'hidden', background:'#020817', color:'#f1f5f9' }}>
      <aside style={c.sidebar}>
        <div style={c.logo}>
          <div style={c.logoIcon}></div>
          <div>
            <div style={{ fontWeight:700, fontSize:14, color:'#fff' }}>ContentPilot</div>
            <div style={{ fontSize:11, color:'#64748b' }}>Powered by RocketRide</div>
          </div>
        </div>

        <nav style={c.nav}>
          {NAV.map(({ to, label, icon }) => (
            <NavLink key={to} to={to} end={to === '/'}
              style={({ isActive }) => ({
                display:'flex', alignItems:'center', gap:10, padding:'9px 12px',
                borderRadius:10, fontSize:13, fontWeight:500, textDecoration:'none', marginBottom:4,
                background: isActive ? 'rgba(37,99,235,.2)' : 'transparent',
                color: isActive ? '#60a5fa' : '#94a3b8',
                border: `1px solid ${isActive ? 'rgba(37,99,235,.4)' : 'transparent'}`,
              })}
            >
              <span style={{ fontSize:16 }}>{icon}</span>{label}
            </NavLink>
          ))}
        </nav>

        <div style={{ padding:'12px 10px', borderTop:'1px solid #1e293b' }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, padding:'8px 10px', borderRadius:8, fontSize:11, background:statusBg, color:statusColor, border:`1px solid ${statusBorder}` }}>
            <div style={{ width:7, height:7, borderRadius:'50%', background:statusColor, ...(rrStatus === null ? { animation:'pulse 1.5s ease-in-out infinite' } : {}) }} />
            RocketRide — {statusLabel}
          </div>
        </div>
      </aside>

      <main style={c.main}>
        <div style={c.inner}>{children}</div>
      </main>
    </div>
  );
}
