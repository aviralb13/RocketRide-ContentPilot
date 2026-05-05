import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getPosts } from '../lib/api.js';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, isBefore, parseISO } from 'date-fns';

export default function Schedule() {
  const [posts, setPosts] = useState([]);
  const [month, setMonth] = useState(new Date());
  const nav = useNavigate();

  useEffect(() => { getPosts({ limit:100 }).then(r=>setPosts(r.data.posts||[])); }, []);

  const scheduled = posts.filter(p=>p.status==='scheduled'&&p.scheduled_at);
  const days = eachDayOfInterval({ start:startOfMonth(month), end:endOfMonth(month) });
  const firstDow = startOfMonth(month).getDay();

  function dayPosts(day) { return scheduled.filter(p=>isSameDay(parseISO(p.scheduled_at),day)); }

  return (
    <div>
      <h1 style={{ fontSize:24, fontWeight:800, color:'#f1f5f9', marginBottom:4 }}>Schedule</h1>
      <p style={{ fontSize:14, color:'#64748b', marginBottom:26 }}>Upcoming scheduled posts</p>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 280px', gap:22 }}>
        <div style={{ background:'#0f172a', border:'1px solid #1e293b', borderRadius:16, padding:24 }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:18 }}>
            <button onClick={()=>setMonth(m=>new Date(m.getFullYear(),m.getMonth()-1))} style={{ background:'#1e293b', border:'none', color:'#94a3b8', padding:'5px 14px', borderRadius:8, cursor:'pointer' }}>←</button>
            <span style={{ fontSize:16, fontWeight:700, color:'#f1f5f9' }}>{format(month,'MMMM yyyy')}</span>
            <button onClick={()=>setMonth(m=>new Date(m.getFullYear(),m.getMonth()+1))} style={{ background:'#1e293b', border:'none', color:'#94a3b8', padding:'5px 14px', borderRadius:8, cursor:'pointer' }}>→</button>
          </div>

          <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:4, marginBottom:6 }}>
            {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>(
              <div key={d} style={{ textAlign:'center', fontSize:11, fontWeight:600, color:'#475569', padding:'3px 0' }}>{d}</div>
            ))}
          </div>

          <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:4 }}>
            {Array.from({length:firstDow}).map((_,i)=><div key={'e'+i}/>)}
            {days.map(day=>{
              const dp = dayPosts(day), today = isToday(day), past = isBefore(day,new Date())&&!today;
              return (
                <div key={day.toISOString()} style={{ minHeight:58, padding:5, borderRadius:8, border:`1px solid ${today?'#2563eb':'#1e293b'}`, background:today?'rgba(37,99,235,.08)':'#0a0f1e', opacity:past?.5:1 }}>
                  <div style={{ fontSize:12, fontWeight:today?700:400, color:today?'#60a5fa':'#64748b', marginBottom:4 }}>{format(day,'d')}</div>
                  {dp.map(p=>(
                    <div key={p.id} onClick={()=>nav(`/post/${p.id}`)} style={{ fontSize:10, padding:'2px 5px', borderRadius:4, marginBottom:2, cursor:'pointer', background:'rgba(245,158,11,.2)', color:'#fbbf24', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.topic}</div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ background:'#0f172a', border:'1px solid #1e293b', borderRadius:16, padding:20 }}>
          <div style={{ fontSize:11, fontWeight:700, color:'#475569', textTransform:'uppercase', letterSpacing:'.06em', marginBottom:14 }}>Upcoming</div>
          {scheduled.length===0 ? (
            <div style={{ textAlign:'center', padding:'28px 0', color:'#475569', fontSize:13 }}>No scheduled posts</div>
          ) : scheduled.sort((a,b)=>new Date(a.scheduled_at)-new Date(b.scheduled_at)).slice(0,10).map(post=>(
            <div key={post.id} onClick={()=>nav(`/post/${post.id}`)}
              style={{ padding:'10px 12px', borderRadius:10, marginBottom:8, cursor:'pointer', background:'#1e293b', border:'1px solid #334155' }}>
              <div style={{ fontSize:13, fontWeight:500, color:'#e2e8f0', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', marginBottom:4 }}>{post.topic}</div>
              <div style={{ fontSize:11, color:'#64748b' }}> {format(parseISO(post.scheduled_at),'MMM d, h:mm a')}</div>
              <div style={{ fontSize:11, color:'#475569', marginTop:2 }}>{(Array.isArray(post.platforms)?post.platforms:[]).join(' · ')}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
