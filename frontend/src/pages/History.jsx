import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getPosts, deletePost } from '../lib/api.js';
import { formatDistanceToNow, format, parseISO } from 'date-fns';

const BADGE = { draft:['#60a5fa','rgba(37,99,235,.2)'], scheduled:['#fbbf24','rgba(245,158,11,.2)'], published:['#4ade80','rgba(22,163,74,.2)'], generating:['#a78bfa','rgba(139,92,246,.2)'], failed:['#f87171','rgba(220,38,38,.2)'] };

export default function History() {
  const [posts, setPosts] = useState([]);
  const [filter, setFilter] = useState('all');
  const nav = useNavigate();

  useEffect(() => { load(); }, [filter]);

  async function load() {
    const { data } = await getPosts({ ...(filter!=='all'?{status:filter}:{}), limit:50 });
    setPosts(data.posts||[]);
  }

  async function del(e, id) {
    e.stopPropagation();
    if (!confirm('Delete?')) return;
    await deletePost(id); load();
  }

  const tabs = ['all','draft','scheduled','published','failed'];

  return (
    <div>
      <h1 style={{ fontSize:24, fontWeight:800, color:'#f1f5f9', marginBottom:4 }}>History </h1>
      <p style={{ fontSize:14, color:'#64748b', marginBottom:22 }}>All generated and published posts</p>

      <div style={{ display:'flex', gap:6, marginBottom:22, background:'#0f172a', border:'1px solid #1e293b', padding:4, borderRadius:12, width:'fit-content' }}>
        {tabs.map(s => (
          <button key={s} onClick={()=>setFilter(s)}
            style={{ padding:'6px 16px', borderRadius:8, fontSize:12, fontWeight:600, cursor:'pointer', border:'none', background:filter===s?'#2563eb':'transparent', color:filter===s?'#fff':'#64748b', textTransform:'capitalize' }}>
            {s}
          </button>
        ))}
      </div>

      {posts.length===0 ? (
        <div style={{ textAlign:'center', padding:72, color:'#475569' }}>
          <div style={{ fontSize:44, marginBottom:10 }}></div>
          <div>No posts found</div>
        </div>
      ) : (
        <div style={{ display:'grid', gap:10 }}>
          {posts.map(post => {
            const [bc, bbg] = BADGE[post.status]||BADGE.draft;
            return (
              <div key={post.id} onClick={()=>nav(`/post/${post.id}`)}
                style={{ background:'#0f172a', border:'1px solid #1e293b', borderRadius:12, padding:'14px 18px', cursor:'pointer', display:'flex', alignItems:'center', gap:14 }}
                onMouseEnter={e=>e.currentTarget.style.borderColor='#334155'}
                onMouseLeave={e=>e.currentTarget.style.borderColor='#1e293b'}>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:14, fontWeight:600, color:'#f1f5f9', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', marginBottom:4 }}>{post.topic}</div>
                  <div style={{ fontSize:12, color:'#475569', display:'flex', gap:10 }}>
                    <span>{(Array.isArray(post.platforms)?post.platforms:[]).join(' · ')}</span>
                    <span>·</span>
                    <span>{formatDistanceToNow(new Date(post.created_at))} ago</span>
                    {post.scheduled_at && <span>· {format(parseISO(post.scheduled_at),'MMM d, h:mm a')}</span>}
                  </div>
                </div>
                <span style={{ padding:'3px 12px', borderRadius:20, fontSize:12, fontWeight:600, color:bc, background:bbg, flexShrink:0 }}>{post.status}</span>
                <button onClick={e=>del(e,post.id)} style={{ background:'none', border:'none', color:'#475569', cursor:'pointer', fontSize:16, padding:4 }}></button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
