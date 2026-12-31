import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getProgress } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [activities, setActivities] = useState([]);
  const [classes, setClasses] = useState([]);
  const [classError, setClassError] = useState('');
  const [progress, setProgress] = useState({ totalSessions: 0, recent: [] });
  useEffect(() => {
    api.get('/activities').then(({ data }) => setActivities(data)).catch(() => setActivities([]));
    getProgress().then(({ data }) => setProgress(data)).catch(() => {});
    api.get('/classes')
      .then(({ data }) => setClasses(data.classes.filter((item) => item.status !== 'completed')))
      .catch((error) => setClassError(error.response?.data?.message || 'Unable to load online classes.'));
  }, []);
  return <><header className="page-header"><div><span className="eyebrow">Student dashboard</span><h1>Welcome, {user?.name}</h1></div></header>
    <section className="stats"><article className="card"><span>Total sessions</span><strong>{progress.totalSessions}</strong></article><article className="card"><span>Weekly activity</span><strong>{progress.weeklyActivity?.reduce((a, b) => a + b, 0) || 0}</strong></article></section>
    <h2>Choose an activity</h2><section className="grid">{['speaking','discussion','presentation','interview'].map((type) => <article className="card activity-card" key={type}><h3>{type[0].toUpperCase()+type.slice(1)} practice</h3><p>{type === 'speaking' ? 'Speak on a topic and receive private feedback.' : type === 'discussion' ? 'Exchange viewpoints with clearly labeled AI participants.' : type === 'presentation' ? 'Prepare and practise a structured presentation.' : 'Answer one AI interview question at a time.'}</p><Link className="text-link" to={`/${type === 'speaking' ? 'speaking' : type === 'discussion' ? 'discussion' : type === 'presentation' ? 'presentation' : 'interview'}`}>Start activity</Link></article>)}</section>
    {activities.length > 0 && <><h2>Faculty activities</h2><section className="grid">{activities.map((a) => <article className="card" key={a._id}><h3>{a.title}</h3><p>{a.description}</p><span className="tag">{a.category}</span></article>)}</section></>}
    <section className="dashboard-classrooms"><div className="page-header"><h2>Online classes</h2><Link className="text-link" to="/classrooms">View all classes</Link></div>
      {classError && <div className="alert" role="alert">{classError}</div>}
      {classes.length ? <div className="class-list">{classes.slice(0, 3).map((onlineClass) => <article className="card class-card" key={onlineClass.id}><div><h3>{onlineClass.title}</h3><span className={`class-status ${onlineClass.status}`}>{onlineClass.status}</span></div><p><strong>{onlineClass.subject}</strong> · {onlineClass.topic}</p><p className="muted">Faculty: {onlineClass.facultyName} · {new Date(onlineClass.scheduledDate).toISOString().slice(0, 10)} at {onlineClass.startTime} ({onlineClass.timeZone})</p>{onlineClass.status === 'live' ? <Link className="button" to={`/classrooms/${onlineClass.id}`}>Join class</Link> : <p className="muted">Join when faculty starts the class.</p>}</article>)}</div> : <div className="card"><p>No upcoming classes are scheduled.</p></div>}
    </section>
  </>;
}
