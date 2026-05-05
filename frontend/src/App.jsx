import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Generate from './pages/Generate.jsx';
import Schedule from './pages/Schedule.jsx';
import History from './pages/History.jsx';
import Pipeline from './pages/Pipeline.jsx';
import PostDetail from './pages/PostDetail.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/"          element={<Dashboard />} />
          <Route path="/generate"  element={<Generate />} />
          <Route path="/schedule"  element={<Schedule />} />
          <Route path="/history"   element={<History />} />
          <Route path="/pipeline"  element={<Pipeline />} />
          <Route path="/post/:id"  element={<PostDetail />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
