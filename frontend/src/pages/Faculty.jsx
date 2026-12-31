import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

export function FacultyDashboard() {
  const [data, setData] = useState({ students: 0, activities: 0, sessions: [], participations: [] });
  useEffect(() => { api.get('/faculty/overview').then(({ data }) => setData(data)).catch(() => {}); }, []);
  return <><header className="page-header"><h1>Faculty dashboard</h1></header><section className="card classroom-dashboard-link"><div><h2>Live online classroom</h2><p>Create classes, manage the schedule, and start or end meetings.</p></div><Link className="button" to="/classrooms">Manage online classes</Link></section><section className="stats"><article className="card"><span>Registered students</span><strong>{data.students}</strong></article><article className="card"><span>Practice activities</span><strong>{data.activities}</strong></article><article className="card"><span>Participation records</span><strong>{data.participations.length}</strong></article></section><section className="card"><h2>Recent activity</h2>{data.sessions.length ? <table><thead><tr><th>Student</th><th>Type</th><th>Topic</th><th>Date</th></tr></thead><tbody>{data.sessions.map((session) => <tr key={session._id}><td>{session.studentId?.name || 'Unknown'}</td><td>{session.activityType}</td><td>{session.topic}</td><td>{new Date(session.createdAt).toLocaleDateString()}</td></tr>)}</tbody></table> : <p>No participation recorded yet.</p>}</section></>;
}

export function StudentManagement() {
  const [students, setStudents] = useState([]);
  useEffect(() => { api.get('/faculty/students').then(({ data }) => setStudents(data)).catch(() => setStudents([])); }, []);
  return <><header className="page-header"><h1>Student management</h1></header><section className="card"><table><thead><tr><th>Name</th><th>Email</th><th>Registered</th></tr></thead><tbody>{students.map((student) => <tr key={student._id}><td>{student.name}</td><td>{student.email}</td><td>{new Date(student.createdAt).toLocaleDateString()}</td></tr>)}</tbody></table>{!students.length && <p>No registered students.</p>}</section></>;
}

export function ActivityManagement() {
  const [activities, setActivities] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', category: 'speaking', topic: '' });
  const [error, setError] = useState('');
  const load = () => api.get('/activities').then(({ data }) => setActivities(data)).catch(() => setActivities([]));
  useEffect(() => { load(); }, []);
  const submit = async (event) => {
    event.preventDefault(); setError('');
    try { await api.post('/activities', form); setForm({ title: '', description: '', category: 'speaking', topic: '' }); load(); }
    catch (err) { setError(err.response?.data?.message || 'Unable to create activity'); }
  };
  const remove = async (id) => {
    if (!window.confirm('Delete this activity?')) return;
    await api.delete(`/activities/${id}`); load();
  };
  return <><header className="page-header"><h1>Activity management</h1></header><form className="card profile-card" onSubmit={submit}><h2>Create activity</h2>{error && <div className="alert">{error}</div>}<label>Title<input value={form.title} onChange={(e) => setForm({...form,title:e.target.value})} required /></label><label>Description<textarea value={form.description} onChange={(e) => setForm({...form,description:e.target.value})} required /></label><label>Category<select value={form.category} onChange={(e) => setForm({...form,category:e.target.value})}><option value="speaking">Speaking</option><option value="discussion">Discussion</option><option value="presentation">Presentation</option><option value="interview">Interview</option></select></label><label>Topic<input value={form.topic} onChange={(e) => setForm({...form,topic:e.target.value})} required /></label><button className="button">Create activity</button></form><section className="grid">{activities.map((activity) => <article className="card" key={activity._id}><h2>{activity.title}</h2><p>{activity.description}</p><span className="tag">{activity.category}</span><button className="button danger" onClick={() => remove(activity._id)}>Delete</button></article>)}</section></>;
}
