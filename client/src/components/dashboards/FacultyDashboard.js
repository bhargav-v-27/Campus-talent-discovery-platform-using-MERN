import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Users, Activity, PlayCircle, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import './Dashboards.css';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const FacultyDashboard = () => {
  const [token] = useState(localStorage.getItem('token'));
  const [weakStudents, setWeakStudents] = useState([]);
  const [activities, setActivities] = useState([]);
  const [skillAggregation, setSkillAggregation] = useState([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) { setLoading(false); return; }

    const fetchFacultyData = async () => {
      try {
        setLoading(true);
        const { data: allStudents } = await axios.get(
          'http://localhost:5000/api/users?role=student',
          { headers: { Authorization: `Bearer ${token}` } }
        );

        setTotalStudents(allStudents.length);

        // Weak students (CGPA < 6)
        setWeakStudents(allStudents.filter(s => s.profile?.cgpa && s.profile.cgpa < 6));

        // Skill aggregation — case-insensitive grouping
        const skillCounts = {};
        allStudents.forEach(s =>
          (s.profile?.skills || []).forEach(sk => {
            const name = (sk.name || sk || '').toLowerCase().trim();
            if (name) skillCounts[name] = (skillCounts[name] || 0) + 1;
          })
        );
        const agg = Object.entries(skillCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([name, count]) => ({ name, count }));
        setSkillAggregation(agg);

        // Activity feed from real projects & certs
        const feed = [];
        allStudents.forEach(student => {
          (student.profile?.projects || []).forEach(p =>
            feed.push({ text: `${student.name} uploaded a new project: "${p.title}"` })
          );
          (student.profile?.certificates || []).forEach(c =>
            feed.push({ text: `${student.name} completed "${c.title}"${c.issuer ? ` — ${c.issuer}` : ''}` })
          );
        });
        setActivities(feed.slice(0, 10));
      } catch (err) {
        console.error('Failed to fetch faculty data', err.response?.data || err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchFacultyData();
  }, []);

  const chartTitle = skillAggregation.length
    ? `Skill Distribution [${skillAggregation.slice(0, 3).map(s => s.name).join(' vs ')}]`
    : 'Skill Distribution';

  const chartData = {
    labels: skillAggregation.length ? skillAggregation.map(s => s.name) : ['No Data'],
    datasets: [{
      label: 'Number of Students',
      data: skillAggregation.length ? skillAggregation.map(s => s.count) : [0],
      backgroundColor: 'rgba(16, 185, 129, 0.7)',
      borderColor: 'rgba(16, 185, 129, 1)',
      borderWidth: 1,
      borderRadius: 4,
    }],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top', labels: { color: '#a0a0b0' } },
      title: { display: true, text: chartTitle, color: '#e0e0f0', font: { size: 13 } },
    },
    scales: {
      y: { ticks: { color: '#a0a0b0', stepSize: 1, precision: 0 }, grid: { color: 'rgba(255,255,255,0.05)' } },
      x: { ticks: { color: '#a0a0b0' }, grid: { color: 'rgba(255,255,255,0.05)' } },
    },
  };

  return (
    <div className="dashboard-container animate-fade-in">
      <div className="dashboard-header">
        <h1 className="text-gradient">Faculty Dashboard</h1>
        <p>Student Cohort Performance &amp; Oversight</p>
      </div>

      <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>

        {/* ── Row 1 Left: Cohort Overview ── */}
        <div className="dashboard-card glass-panel" style={{ display: 'flex', flexDirection: 'column' }}>
          <h3 className="text-gradient"><Users size={20} /> Cohort Overview</h3>
          <p style={{ color: 'var(--text-muted)' }}>
            Review the performance and uploaded portfolios of the current senior batch.
          </p>
          {!loading && (
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '12px 0' }}>
              <strong style={{ color: 'var(--text-main)', fontSize: '1.5rem' }}>{totalStudents}</strong> students enrolled
            </p>
          )}
          <Link
            to="/faculty/students"
            className="btn-primary"
            style={{ marginTop: 'auto', alignSelf: 'flex-start', color: '#fff', textDecoration: 'none' }}
          >
            View Students Directory
          </Link>
        </div>

        {/* ── Row 1 Right: Performance Analytics ── */}
        <div className="dashboard-card glass-panel">
          <h3 className="text-gradient"><Activity size={20} /> Performance Analytics</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '10px' }}>
            Global Subject Area Validations
          </p>
          <div style={{ width: '100%', height: '220px' }}>
            {loading
              ? <p style={{ color: 'var(--text-muted)' }}>Loading analytics...</p>
              : <Bar data={chartData} options={chartOptions} />
            }
          </div>
        </div>

        {/* ── Row 2 Left: Live Activity Feed ── */}
        <div className="dashboard-card glass-panel">
          <h3 className="text-gradient"><PlayCircle size={20} /> Live Activity Feed</h3>
          {loading ? (
            <p style={{ color: 'var(--text-muted)' }}>Loading stream...</p>
          ) : activities.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '200px', overflowY: 'auto' }}>
              {activities.map((act, i) => (
                <div key={i} style={{ padding: '10px', background: 'rgba(255,255,255,0.02)', borderRadius: '6px', borderLeft: '3px solid var(--accent-primary)' }}>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>{act.text}</p>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)' }}>No live activity documented.</p>
          )}
        </div>

        {/* ── Row 2: Weak Students (bottom left) ── */}
        <div className="dashboard-card glass-panel">
          <h3 style={{ color: '#ef4444', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
            <AlertTriangle size={20} color="#ef4444" /> Weak Students
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            Students falling below 6.0 CGPA explicitly requiring intervention.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {loading ? (
              <p style={{ color: 'var(--text-muted)' }}>Scanning cohort...</p>
            ) : weakStudents.length > 0 ? (
              weakStudents.map(ws => (
                <div key={ws._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '6px' }}>
                  <span style={{ fontWeight: 'bold' }}>{ws.name}</span>
                  <span style={{ color: '#ef4444', fontWeight: 'bold' }}>{ws.profile?.cgpa} CGPA</span>
                </div>
              ))
            ) : (
              <p style={{ color: '#10b981', fontWeight: 'bold' }}>All cohort members exceeding thresholds!</p>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default FacultyDashboard;
