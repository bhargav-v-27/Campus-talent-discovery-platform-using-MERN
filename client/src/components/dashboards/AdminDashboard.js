import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Search, Users, Star, BarChart2 } from 'lucide-react';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import './Dashboards.css';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const AdminDashboard = () => {
  const [students, setStudents] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [skillQuery, setSkillQuery] = useState('');
  const [minCgpaQuery, setMinCgpaQuery] = useState('');
  const [token] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);
  const [shortlistedIds, setShortlistedIds] = useState(new Set());

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [activePortfolios, setActivePortfolios] = useState(0);
  const [totalStudents, setTotalStudents] = useState(0);
  const [trending, setTrending] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const fetchStudents = async (query = searchQuery, skill = skillQuery, minCgpa = minCgpaQuery, currentPage = page) => {
    try {
      setLoading(true);
      const currentToken = localStorage.getItem('token');
      const res = await axios.get(`http://localhost:5000/api/users?role=student&search=${query}`, {
        headers: { Authorization: `Bearer ${currentToken}` }
      });
      setStudents(res.data || []);
      setTotalPages(1);
      setPage(1);
    } catch (err) {
      console.error('Fetch error:', err.response?.data || err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchShortlisted = async () => {
    try {
      const currentToken = localStorage.getItem('token');
      const res = await axios.get('http://localhost:5000/api/shortlist', {
        headers: { Authorization: `Bearer ${currentToken}` }
      });
      const ids = new Set(res.data.map(item => item.student?._id || item.student));
      setShortlistedIds(ids);
    } catch (err) {
      console.error('Shortlist fetch error:', err);
    }
  };

  const fetchDashboardData = async () => {
    try {
      const currentToken = localStorage.getItem('token');
      const res = await axios.get('http://localhost:5000/api/users?role=student', {
        headers: { Authorization: `Bearer ${currentToken}` }
      });
      const all = res.data || [];
      setActivePortfolios(all.filter(s => s.profile?.projects?.length > 0).length);
      setTotalStudents(all.length);
      // Trending = students with highest CGPA
      const sorted = [...all].filter(s => s.profile?.cgpa).sort((a, b) => b.profile.cgpa - a.profile.cgpa);
      setTrending(sorted.slice(0, 5));
    } catch (err) {
      console.error('Dashboard data error:', err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchStudents(searchQuery, skillQuery, minCgpaQuery, 1);
      fetchShortlisted();
      fetchDashboardData();
    } else {
      setLoading(false);
    }
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchStudents(searchQuery, skillQuery, minCgpaQuery, 1);
  };

  const handleShortlist = async (studentId) => {
    try {
      const currentToken = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/shortlist', { studentId, notes: 'Shortlisted by Admin' }, {
        headers: { Authorization: `Bearer ${currentToken}` }
      });
      setShortlistedIds(prev => {
        const newSet = new Set(prev);
        newSet.add(studentId);
        return newSet;
      });
    } catch (err) {
      alert('Could not shortlist: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleRemoveShortlist = async (studentId) => {
    try {
      const currentToken = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/shortlist/${studentId}`, { headers: { Authorization: `Bearer ${currentToken}` } });
      setShortlistedIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(studentId);
        return newSet;
      });
    } catch (err) {
      alert('Could not remove shortlist: ' + err.message);
    }
  };

  const skillCounts = {};
  students.forEach(s => {
    s.profile?.skills?.forEach(sk => {
      const name = (sk.name || '').toLowerCase().trim();
      if (name) skillCounts[name] = (skillCounts[name] || 0) + 1;
    });
  });
  const sortedSkills = Object.entries(skillCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);

  const chartData = {
    labels: sortedSkills.length ? sortedSkills.map(s => s[0]) : ['No Data'],
    datasets: [
      {
        label: 'Number of Students',
        data: sortedSkills.length ? sortedSkills.map(s => s[1]) : [0],
        backgroundColor: 'rgba(99, 102, 241, 0.6)',
        borderColor: 'rgba(99, 102, 241, 1)',
        borderWidth: 1,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top', labels: { color: '#a0a0b0' } },
      title: { display: true, text: 'Top 5 Skills Distribution', color: '#f0f0f5' }
    },
    scales: {
      y: { ticks: { color: '#a0a0b0', stepSize: 1, precision: 0 } },
      x: { ticks: { color: '#a0a0b0' } }
    }
  };

  return (
    <div className="dashboard-container animate-fade-in">
      <div className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="text-gradient">Admin Dashboard</h1>
          <p>Platform Analytics & Student Management</p>
        </div>

      </div>

      <div className="dashboard-stats-row">
        <div className="stat-box glass-panel">
          <h2 className="text-gradient">{totalStudents}</h2>
          <p>Total Registered Students</p>
        </div>
        <div className="stat-box glass-panel">
          <h2 className="text-gradient">{activePortfolios}</h2>
          <p>Active Portfolios</p>
        </div>
        <div className="stat-box glass-panel">
          <h2 className="text-gradient">{shortlistedIds.size}</h2>
          <p>Total Shortlisted</p>
        </div>
      </div>

      <div className="dashboard-grid">
        
        <div className="dashboard-card glass-panel" style={{ gridColumn: 'span 2' }}>
          <h3 className="text-gradient">🔥 Trending Match Suggestions</h3>
          <div style={{ display: 'flex', gap: '15px', marginTop: '10px', overflowX: 'auto', paddingBottom: '8px' }}>
            {trending.map(t => (
              <div key={t._id} style={{ minWidth: '200px', background: 'rgba(255,255,255,0.05)', padding: '15px', borderRadius: '8px', flexShrink: 0 }}>
                <h4 style={{ margin: '0 0 4px 0' }}>{t.name}</h4>
                <p style={{ margin: '0 0 10px 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>CGPA: <strong className="text-gradient">{t.profile?.cgpa}</strong></p>
                <button onClick={() => setSelectedStudent(t)} className="btn-secondary" style={{ width: '100%', padding: '0.4rem', fontSize: '0.8rem' }}>View Profile</button>
              </div>
            ))}
            {trending.length === 0 && <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No trending candidates found.</p>}
          </div>
        </div>

        <div className="dashboard-card glass-panel" style={{ gridColumn: 'span 2' }}>
          <h3 className="text-gradient"><Search size={20} /> Search & Filter Database</h3>
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: '10px', marginTop: '10px', flexWrap: 'wrap' }}>
            <input 
              type="text" 
              className="auth-input" 
              style={{ flex: 1, minWidth: '200px', background: 'rgba(255,255,255,0.05)', paddingLeft: '16px' }} 
              placeholder="Search by Name/Email..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <input 
              type="text" 
              className="auth-input" 
              style={{ flex: 1, minWidth: '150px', background: 'rgba(255,255,255,0.05)', paddingLeft: '16px' }} 
              placeholder="Required Skill (e.g. React)" 
              value={skillQuery}
              onChange={(e) => setSkillQuery(e.target.value)}
            />
            <input 
              type="number" 
              className="auth-input" 
              style={{ flex: 1, minWidth: '120px', background: 'rgba(255,255,255,0.05)', paddingLeft: '16px' }} 
              placeholder="Min CGPA" 
              value={minCgpaQuery}
              onChange={(e) => setMinCgpaQuery(e.target.value)}
              step="0.1"
            />
            <button type="submit" className="btn-primary">Search</button>
          </form>

          <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {loading ? <p>Loading...</p> : students.map((s) => (
              <div key={s._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.05)', padding: '15px', borderRadius: '8px', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h4 style={{ margin: '0 0 5px 0' }}>{s.name}</h4>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Email: {s.email} {s.profile?.cgpa ? `| CGPA: ${s.profile.cgpa}` : ''}
                  </p>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>Skills: {s.profile?.skills?.map(sk => sk.name).join(', ') || 'None'}</p>
                </div>
                
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <button onClick={() => setSelectedStudent(s)} className="btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>View Profile</button>
                  {shortlistedIds.has(s._id) ? (
                    <button onClick={() => handleRemoveShortlist(s._id)} className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '5px', borderColor: '#ef4444', color: '#ef4444', padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
                      <Star size={14} fill="#ef4444" stroke="#ef4444" /> Remove
                    </button>
                  ) : (
                    <button onClick={() => handleShortlist(s._id)} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
                      <Star size={14} /> Shortlist
                    </button>
                  )}
                </div>
              </div>
            ))}
            {!loading && students.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No students found.</p>}
            
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '15px' }}>
                <button onClick={() => fetchStudents(searchQuery, skillQuery, minCgpaQuery, page - 1)} disabled={page <= 1} className="btn-secondary">Prev</button>
                <span style={{color: 'var(--text-muted)', fontSize: '0.9rem'}}>Page {page} of {totalPages}</span>
                <button onClick={() => fetchStudents(searchQuery, skillQuery, minCgpaQuery, page + 1)} disabled={page >= totalPages} className="btn-secondary">Next</button>
              </div>
            )}
          </div>
        </div>

        <div className="dashboard-card glass-panel" style={{ gridColumn: 'span 2' }}>
          <h3 className="text-gradient"><BarChart2 size={20} /> Growth Analytics</h3>
          <div style={{ width: '100%', height: '350px', padding: '16px' }}>
            <Bar data={chartData} options={chartOptions} />
          </div>
        </div>
      </div>

      {selectedStudent && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.8)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div className="glass-panel" style={{ width: '90%', maxWidth: '600px', padding: '30px', borderRadius: '15px', position: 'relative', maxHeight: '80vh', overflowY: 'auto' }}>
            <button onClick={() => setSelectedStudent(null)} style={{ position: 'absolute', top: '15px', right: '15px', background: 'transparent', border: 'none', color: '#fff', fontSize: '1.2rem', cursor: 'pointer' }}>✖</button>
            <h2 className="text-gradient" style={{ marginBottom: '10px' }}>{selectedStudent.name}'s Profile</h2>
            <p style={{marginBottom: '5px'}}><strong>Email:</strong> {selectedStudent.email}</p>
            <p style={{marginBottom: '5px'}}><strong>Bio:</strong> {selectedStudent.profile?.bio || 'N/A'}</p>
            <p style={{marginBottom: '5px'}}><strong>CGPA:</strong> <span className="text-gradient">{selectedStudent.profile?.cgpa || 'N/A'}</span></p>
            
            <h4 style={{ marginTop: '20px', color: 'var(--accent-primary)', marginBottom: '10px' }}>Skills & Expertise</h4>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {selectedStudent.profile?.skills?.length > 0 ? selectedStudent.profile.skills.map((s, i) => (
                <span key={i} style={{ background: 'rgba(99, 102, 241, 0.2)', padding: '5px 12px', borderRadius: '20px', fontSize: '0.85rem', outline: '1px solid var(--accent-primary)' }}>{s.name} ({s.level})</span>
              )) : <span style={{ color: 'var(--text-muted)' }}>No explicitly mapped skills</span>}
            </div>

            <h4 style={{ marginTop: '20px', color: 'var(--accent-primary)', marginBottom: '5px' }}>Verified Projects ({selectedStudent.profile?.projects?.length || 0})</h4>
            <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-muted)' }}>
              {selectedStudent.profile?.projects?.map((p, i) => <li key={i}>{p.title}</li>)}
            </ul>

            <h4 style={{ marginTop: '20px', color: 'var(--accent-primary)', marginBottom: '5px' }}>Attached Documentation</h4>
            {selectedStudent.profile?.resumeUrl ? (
              <a href={`http://localhost:5000/${selectedStudent.profile.resumeUrl}`} target="_blank" rel="noreferrer" className="btn-primary" style={{ display: 'inline-block', marginTop: '10px', padding: '0.5rem 1rem' }}>View PDF Resume</a>
            ) : <p style={{ color: 'var(--text-muted)' }}>No resume uploaded.</p>}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
