import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { User, FileText, Award, Code, Check, Trash2 } from 'lucide-react';
import './Dashboards.css';

const StudentDashboard = () => {
  const [profile, setProfile] = useState(null);
  const [recommendations, setRecommendations] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token] = useState(localStorage.getItem('token'));

  // Form States
  const [editingBio, setEditingBio] = useState(false);
  const [bioText, setBioText] = useState('');
  const [cgpa, setCgpa] = useState('');
  
  const [addingSkill, setAddingSkill] = useState(false);
  const [skillName, setSkillName] = useState('');
  const [skillLevel, setSkillLevel] = useState('beginner');

  const [addingProject, setAddingProject] = useState(false);
  const [projectTitle, setProjectTitle] = useState('');
  const [projectDesc, setProjectDesc] = useState('');
  const [projectImage, setProjectImage] = useState(null);

  const [resumeFile, setResumeFile] = useState(null);
  const [certTitle, setCertTitle] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [certFile, setCertFile] = useState(null);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const currentToken = localStorage.getItem('token');
      if (!currentToken) {
        console.error('No token found');
        setLoading(false);
        return;
      }

      const res = await axios.get('http://localhost:5000/api/auth/profile', {
        headers: { Authorization: `Bearer ${currentToken}` }
      });
      setProfile(res.data);
      setBioText(res.data.profile?.bio || '');
      setCgpa(res.data.profile?.cgpa || '');
    } catch (err) {
      console.error('Failed to fetch profile', err.response?.data || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchProfile();
    } else {
      setLoading(false);
    }
  }, []);

  // Compute recommendations whenever profile loads
  useEffect(() => {
    if (!profile) return;
    const studentSkills = (profile.profile?.skills || []).map(s => s.name.toLowerCase().trim());

    const ruleMap = {
      python:     { suggest: ['Machine Learning', 'Django', 'FastAPI', 'Pandas', 'NumPy'],      roles: ['ML Engineer', 'Data Scientist', 'Backend Developer'] },
      java:       { suggest: ['Spring Boot', 'Microservices', 'JUnit', 'Hibernate'],             roles: ['Backend Engineer', 'Enterprise Developer'] },
      javascript: { suggest: ['Node.js', 'TypeScript', 'React', 'Express'],                      roles: ['Full Stack Developer', 'Frontend Developer'] },
      react:      { suggest: ['Redux', 'TypeScript', 'Next.js', 'GraphQL'],                       roles: ['Frontend Developer', 'UI Engineer'] },
      'node.js':  { suggest: ['Express.js', 'MongoDB', 'Docker', 'AWS'],                          roles: ['Backend Developer', 'Full Stack Developer'] },
      sql:        { suggest: ['MySQL', 'PostgreSQL', 'Tableau', 'Power BI'],                      roles: ['Data Analyst', 'Database Administrator'] },
      mongodb:    { suggest: ['Mongoose', 'Redis', 'Express', 'Aggregation'],                     roles: ['Backend Developer', 'Database Engineer'] },
      c:          { suggest: ['Data Structures', 'Algorithms', 'Embedded C'],                     roles: ['Systems Programmer', 'Embedded Engineer'] },
      'c++':      { suggest: ['STL', 'OOP Design', 'Qt Framework'],                               roles: ['Systems Developer', 'Game Developer'] },
    };

    const suggestedSkills = new Set();
    const suggestedRoles   = new Set();

    studentSkills.forEach(sk => {
      let match = ruleMap[sk];
      if (!match) {
        const key = Object.keys(ruleMap).find(k => sk.includes(k) || k.includes(sk));
        if (key) match = ruleMap[key];
      }
      if (match) {
        match.suggest.forEach(s => { if (!studentSkills.some(ex => ex === s.toLowerCase())) suggestedSkills.add(s); });
        match.roles.forEach(r => suggestedRoles.add(r));
      }
    });

    if (suggestedSkills.size === 0) ['Git & GitHub', 'Linux', 'Docker', 'REST APIs', 'Problem Solving'].forEach(s => suggestedSkills.add(s));
    if (suggestedRoles.size === 0)   ['Software Developer', 'Full Stack Engineer', 'Tech Lead'].forEach(r => suggestedRoles.add(r));

    setRecommendations({ skills: [...suggestedSkills].slice(0, 5), roles: [...suggestedRoles].slice(0, 3) });
  }, [profile]);

  const handleUpdateBio = async () => {
    try {
      const currentToken = localStorage.getItem('token');
      await axios.put('http://localhost:5000/api/auth/profile', { bio: bioText, cgpa }, {
        headers: { Authorization: `Bearer ${currentToken}` }
      });
      setEditingBio(false);
      fetchProfile();
    } catch (err) {
      alert('Failed to update bio');
    }
  };

  const handleAddSkill = async () => {
    if (!skillName.trim()) return alert('Please enter a skill name.');
    try {
      const currentToken = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/skills', { name: skillName.trim(), level: skillLevel }, {
        headers: { Authorization: `Bearer ${currentToken}` }
      });
      setAddingSkill(false);
      setSkillName('');
      setSkillLevel('beginner');
      await fetchProfile();
      alert('Skill added successfully.');
    } catch (err) {
      alert('Failed to add skill: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleRemoveSkill = async (skillId) => {
    if (!window.confirm('Remove this skill?')) return;
    try {
      const currentToken = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/skills/${skillId}`, {
        headers: { Authorization: `Bearer ${currentToken}` }
      });
      await fetchProfile();
    } catch (err) {
      alert('Failed to remove skill: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleUploadProject = async () => {
    if (!projectTitle.trim() || !projectDesc.trim()) return alert('Please enter title and description for the project.');
    try {
      const currentToken = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('title', projectTitle.trim());
      formData.append('description', projectDesc.trim());
      if (projectImage) formData.append('image', projectImage);

      await axios.post('http://localhost:5000/api/projects', formData, {
        headers: { Authorization: `Bearer ${currentToken}`, 'Content-Type': 'multipart/form-data' }
      });
      setAddingProject(false);
      setProjectTitle('');
      setProjectDesc('');
      setProjectImage(null);
      await fetchProfile();
      alert('Project uploaded successfully.');
    } catch (err) {
      alert('Failed to upload project: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleUploadResume = async () => {
    if (!resumeFile) return alert('Please select a resume file');
    try {
      const currentToken = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('resume', resumeFile);
      await axios.post('http://localhost:5000/api/auth/profile/resume', formData, {
        headers: { Authorization: `Bearer ${currentToken}`, 'Content-Type': 'multipart/form-data' }
      });
      setResumeFile(null);
      await fetchProfile();
      alert('Resume uploaded!');
    } catch (err) {
      alert('Failed to upload resume: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleUploadCert = async () => {
    if (!certTitle.trim() || !certFile) return alert('Please provide title and file');
    try {
      const currentToken = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('title', certTitle.trim());
      formData.append('issuer', certIssuer.trim());
      formData.append('file', certFile);
      await axios.post('http://localhost:5000/api/certificates', formData, {
        headers: { Authorization: `Bearer ${currentToken}`, 'Content-Type': 'multipart/form-data' }
      });
      setCertTitle('');
      setCertIssuer('');
      setCertFile(null);
      await fetchProfile();
      alert('Certificate uploaded!');
    } catch (err) {
      alert('Failed to upload certificate: ' + (err.response?.data?.error || err.message));
    }
  };

  if (loading) return <div className="dashboard-container">Loading...</div>;

  const completionPercentage = profile?.profile?.skills?.length > 0 ? 80 : 40;

  return (
    <div className="dashboard-container animate-fade-in">
      <div className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>

        <h1 className="text-gradient">Welcome back, {profile?.name}!</h1>
        <p>This is your personal student dashboard.</p>
        
        <div style={{ marginTop: '24px', maxWidth: '400px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
            <span>Profile Completion</span>
            <span className="text-gradient">{completionPercentage}%</span>
          </div>
          <div className="progress-bar-container">
            <div className="progress-bar-fill" style={{ width: `${completionPercentage}%` }}></div>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-card glass-panel">
          <h3 className="text-gradient"><User size={20} /> Personal Info</h3>
          <p><strong>Email:</strong> {profile?.email}</p>
          
          {editingBio ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <textarea 
                className="auth-input" 
                value={bioText} 
                onChange={(e) => setBioText(e.target.value)} 
                rows="3" 
                placeholder="Bio"
                style={{ resize: 'none', background: 'transparent', paddingLeft: '16px' }}
              />
              <input 
                className="auth-input" 
                type="number" 
                placeholder="CGPA (e.g. 8.5)" 
                value={cgpa} 
                onChange={(e) => setCgpa(e.target.value)} 
                step="0.1" 
                style={{ background: 'transparent', paddingLeft: '16px' }} 
              />
              <button onClick={handleUpdateBio} className="btn-primary" style={{ padding: '0.5rem 1rem' }}><Check size={16}/> Save Profile</button>
            </div>
          ) : (
            <>
              <p><strong>CGPA:</strong> {profile?.profile?.cgpa || 'N/A'}</p>
              <p><strong>Bio:</strong> {profile?.profile?.bio || 'No bio added yet.'}</p>
              <button onClick={() => setEditingBio(true)} className="btn-secondary" style={{ alignSelf: 'flex-start' }}>Edit Profile</button>
            </>
          )}
        </div>

        <div className="dashboard-card glass-panel">
          <h3 className="text-gradient"><Code size={20} /> Skills & Experience</h3>
          {profile?.profile?.skills?.length > 0 ? (
            <p>You have {profile.profile.skills.length} skills listed.</p>
          ) : (
            <p>No skills added yet. Add your first skill 🚀</p>
          )}
          <ul style={{ listStyle: 'none', padding: 0, margin: '8px 0' }}>
            {profile?.profile?.skills?.map((s, i) => (
              <li key={s._id || i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-muted)', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <span><strong style={{ color: 'var(--text-main)' }}>{s.name}</strong> — {s.level}</span>
                <button
                  onClick={() => handleRemoveSkill(s._id)}
                  title="Remove skill"
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#e74c3c', padding: '2px 6px', borderRadius: '4px', display: 'flex', alignItems: 'center', transition: 'background 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(231,76,60,0.15)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'none'}
                >
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
          
          {addingSkill ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
              <input className="auth-input" type="text" placeholder="Skill (e.g. React)" value={skillName} onChange={(e) => setSkillName(e.target.value)} style={{ background: 'transparent', paddingLeft: '16px' }} />
              <select className="auth-input" value={skillLevel} onChange={(e) => setSkillLevel(e.target.value)} style={{ background: 'var(--bg-panel)', color: 'var(--text-main)', paddingLeft: '16px' }}>
                <option value="beginner" style={{ background: 'var(--bg-secondary)' }}>Beginner</option>
                <option value="intermediate" style={{ background: 'var(--bg-secondary)' }}>Intermediate</option>
                <option value="advanced" style={{ background: 'var(--bg-secondary)' }}>Advanced</option>
              </select>
              <button onClick={handleAddSkill} className="btn-primary" style={{ padding: '0.5rem 1rem' }}><Check size={16}/> Save Skill</button>
            </div>
          ) : (
            <button onClick={() => setAddingSkill(true)} className="btn-primary" style={{ alignSelf: 'flex-start' }}>Add Skills</button>
          )}
        </div>

        <div className="dashboard-card glass-panel" style={{ gridColumn: 'span 2' }}>
          <h3 className="text-gradient"><FileText size={20} /> Resume & Certificates</h3>
          
          <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '250px' }}>
              <h4>Resume (PDF)</h4>
              {profile?.profile?.resumeUrl && <p><a href={`http://localhost:5000${profile.profile.resumeUrl}`} target="_blank" rel="noreferrer" style={{color: 'var(--accent-primary)'}}>View Current Resume</a></p>}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
                <input type="file" accept=".pdf" onChange={(e) => setResumeFile(e.target.files[0])} style={{ background: 'rgba(255,255,255,0.05)', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-light)', color: 'var(--text-main)', width: '100%' }} />
                <button onClick={handleUploadResume} className="btn-secondary" style={{ alignSelf: 'flex-start' }}>Upload Resume</button>
              </div>
            </div>

            <div style={{ flex: 1, minWidth: '250px' }}>
              <h4>Certificates</h4>
              <ul>
                {profile?.profile?.certificates?.map((c, i) => (
                  <li key={i}><a href={`http://localhost:5000/uploads/${c.file}`} target="_blank" rel="noreferrer" style={{color: 'var(--text-muted)'}}>{c.title}</a> ({c.issuer})</li>
                ))}
              </ul>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
                <input className="auth-input" type="text" placeholder="Title" value={certTitle} onChange={(e) => setCertTitle(e.target.value)} style={{ background: 'transparent', paddingLeft: '16px' }}/>
                <input className="auth-input" type="text" placeholder="Issuer" value={certIssuer} onChange={(e) => setCertIssuer(e.target.value)} style={{ background: 'transparent', paddingLeft: '16px' }}/>
                <input type="file" onChange={(e) => setCertFile(e.target.files[0])} style={{ background: 'rgba(255,255,255,0.05)', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-light)', color: 'var(--text-main)', width: '100%' }}/>
                <button onClick={handleUploadCert} className="btn-secondary" style={{ alignSelf: 'flex-start' }}>Upload Certificate</button>
              </div>
            </div>
          </div>
        </div>

        <div className="dashboard-card glass-panel">
          <h3 className="text-gradient"><FileText size={20} /> Projects</h3>
          <p>Upload your latest portfolio projects to stand out.</p>
          <ul>
            {profile?.profile?.projects?.map((p, i) => (
              <li key={i} style={{ color: 'var(--text-muted)' }}>{p.title}</li>
            ))}
          </ul>

          {addingProject ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
              <input className="auth-input" type="text" placeholder="Project Title" value={projectTitle} onChange={(e) => setProjectTitle(e.target.value)} style={{ background: 'transparent', paddingLeft: '16px' }}/>
              <input className="auth-input" type="text" placeholder="Short Desc" value={projectDesc} onChange={(e) => setProjectDesc(e.target.value)} style={{ background: 'transparent', paddingLeft: '16px' }}/>
              <input type="file" accept="image/*" onChange={(e) => setProjectImage(e.target.files[0])} style={{ background: 'rgba(255,255,255,0.05)', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-light)', color: 'var(--text-main)' }}/>
              <button onClick={handleUploadProject} className="btn-primary" style={{ padding: '0.5rem 1rem' }}><Check size={16}/> Save Project</button>
            </div>
          ) : (
            <button onClick={() => setAddingProject(true)} className="btn-primary" style={{ alignSelf: 'flex-start' }}>Add Project</button>
          )}
        </div>

        <div className="dashboard-card glass-panel">
          <h3 className="text-gradient"><Award size={20} /> Recommendations</h3>
          {recommendations ? (
            <>
              <p>Recommended Skills for you: <span style={{color: 'var(--text-main)'}}>{recommendations.skills.join(', ')}</span></p>
              <p>Suggested Roles: <span style={{color: 'var(--text-main)'}}>{recommendations.roles.join(', ')}</span></p>
            </>
          ) : (
            <p>Loading personalized placement algorithms...</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
