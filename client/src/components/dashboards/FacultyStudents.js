import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Download, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import './Dashboards.css';

const FacultyStudents = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [token] = useState(localStorage.getItem('token'));
  
  const [searchQuery, setSearchQuery] = useState('');
  const [minCgpaQuery, setMinCgpaQuery] = useState('');

  const fetchStudents = async (query = '', minCgpa = '') => {
    try {
      setLoading(true);
      const currentToken = localStorage.getItem('token');
      let url = `http://localhost:5000/api/users?role=student`;
      if (query) url += `&search=${encodeURIComponent(query)}`;
      const res = await axios.get(url, {
        headers: { Authorization: `Bearer ${currentToken}` }
      });
      let data = res.data || [];
      // client-side CGPA filter
      if (minCgpa) data = data.filter(s => s.profile?.cgpa >= parseFloat(minCgpa));
      setStudents(data);
    } catch (err) {
      console.error('Fetch error:', err.response?.data || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [token]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchStudents(searchQuery, minCgpaQuery);
  };

  const downloadCSV = () => {
    const headers = ['Name', 'Email', 'CGPA', 'Skills count', 'Projects Count'];
    const rows = students.map(s => [
      s.name, 
      s.email, 
      s.profile?.cgpa || 'N/A', 
      s.profile?.skills?.length || 0,
      s.profile?.projects?.length || 0
    ]);
    
    let csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.join(','))].join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "student_cohort_data.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="dashboard-container animate-fade-in">
      <div className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="text-gradient">Cohort Directory</h1>
          <p>Exportable Student Records Database</p>
        </div>
        <div style={{display: 'flex', gap: '10px'}}>
           <Link to="/faculty-dashboard" className="btn-secondary">Back to Admin</Link>

        </div>
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-card glass-panel" style={{ gridColumn: 'span 3' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center' }}>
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
                type="number" 
                className="auth-input" 
                style={{ flex: 1, minWidth: '120px', background: 'rgba(255,255,255,0.05)', paddingLeft: '16px' }} 
                placeholder="Min CGPA" 
                value={minCgpaQuery}
                onChange={(e) => setMinCgpaQuery(e.target.value)}
                step="0.1"
              />
              <button type="submit" className="btn-primary">Filter</button>
            </form>
            
            <button onClick={downloadCSV} className="btn-primary" style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '10px', background: '#10b981', borderColor: '#10b981' }}>
              <Download size={18} /> Export CSV
            </button>
          </div>

          <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {loading ? <p>Loading directory...</p> : students.map((s) => (
              <div key={s._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.05)', padding: '15px', borderRadius: '8px' }}>
                <div>
                  <h4 style={{ margin: '0 0 5px 0' }}>{s.name}</h4>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Email: {s.email} {s.profile?.cgpa ? `| CGPA: ${s.profile.cgpa}` : ''}
                  </p>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>Skills Mapping: {s.profile?.skills?.map(sk => sk.name).join(', ') || 'N/A'}</p>
                </div>
              </div>
            ))}
            {!loading && students.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No student records found.</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FacultyStudents;
