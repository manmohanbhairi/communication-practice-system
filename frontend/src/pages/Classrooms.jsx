import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const emptyForm = {
  title: '',
  subject: '',
  topic: '',
  description: '',
  scheduledDate: '',
  startTime: '',
};

function localDateValue() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function scheduledLabel(onlineClass) {
  const date = new Date(onlineClass.scheduledDate).toISOString().slice(0, 10);
  const formattedDate = new Date(`${date}T00:00:00.000Z`).toLocaleDateString(undefined, { timeZone: 'UTC' });
  return `${formattedDate} at ${onlineClass.startTime} (${onlineClass.timeZone})`;
}

function ClassTable({ classes, faculty, onStart }) {
  if (!classes.length) return <div className="card empty"><p>No classes in this section.</p></div>;
  return (
    <div className="class-table-wrap">
      <table className="class-table">
        <thead><tr><th>Class</th><th>Subject</th><th>Topic</th><th>Faculty</th><th>Scheduled</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>{classes.map((onlineClass) => <tr key={onlineClass.id}>
          <td data-label="Class"><strong>{onlineClass.title}</strong><span className="class-description">{onlineClass.description}</span></td>
          <td data-label="Subject">{onlineClass.subject}</td>
          <td data-label="Topic">{onlineClass.topic}</td>
          <td data-label="Faculty">{faculty ? 'You' : onlineClass.facultyName}</td>
          <td data-label="Scheduled">{scheduledLabel(onlineClass)}</td>
          <td data-label="Status"><span className={`class-status ${onlineClass.status}`}>{onlineClass.status}</span></td>
          <td data-label="Action">
            {onlineClass.status === 'live' && <Link className="button button-small" to={`/classrooms/${onlineClass.id}`}>{faculty ? 'Enter class' : 'Join class'}</Link>}
            {faculty && onlineClass.status === 'scheduled' && <button className="button button-small" onClick={() => onStart(onlineClass.id)}>Start class</button>}
            {!faculty && onlineClass.status === 'scheduled' && <span className="muted">Not started</span>}
            {onlineClass.status === 'completed' && <span className="muted">Ended</span>}
          </td>
        </tr>)}</tbody>
      </table>
    </div>
  );
}

export default function Classrooms() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const faculty = user?.role === 'faculty';
  const [classes, setClasses] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadClasses = useCallback(async () => {
    setError('');
    try {
      const { data } = await api.get('/classes');
      setClasses(data.classes);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load online classes. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadClasses(); }, [loadClasses]);

  const createClass = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api.post('/classes', {
        ...form,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      });
      setForm(emptyForm);
      setNotice('Class scheduled.');
      await loadClasses();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to create the class. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const startClass = async (id) => {
    setError('');
    try {
      await api.patch(`/classes/${id}/start`);
      navigate(`/classrooms/${id}`);
    } catch (requestError) {
      await loadClasses();
      setError(requestError.response?.data?.message || 'Unable to start the class. Please refresh and try again.');
    }
  };

  const upcoming = classes.filter((item) => item.status !== 'completed');
  const completed = classes.filter((item) => item.status === 'completed');

  return (
    <>
      <header className="page-header">
        <div><span className="eyebrow">{faculty ? 'Faculty' : 'Student'} dashboard</span><h1>Live online classroom</h1></div>
      </header>
      {error && <div className="alert" role="alert">{error}</div>}
      {notice && <div className="alert class-notice" role="status">{notice}</div>}
      {faculty && (
        <form className="card class-form" onSubmit={createClass}>
          <h2>Schedule a class</h2>
          <div className="class-form-grid">
            <label>Class title<input maxLength="120" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required /></label>
            <label>Subject<input maxLength="120" value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} required /></label>
            <label>Topic<input maxLength="160" value={form.topic} onChange={(event) => setForm({ ...form, topic: event.target.value })} required /></label>
            <label>Scheduled date<input type="date" min={localDateValue()} value={form.scheduledDate} onChange={(event) => setForm({ ...form, scheduledDate: event.target.value })} required /></label>
            <label>Start time<input type="time" value={form.startTime} onChange={(event) => setForm({ ...form, startTime: event.target.value })} required /></label>
          </div>
          <label>Description<textarea maxLength="2000" rows="3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} required /></label>
          <p className="muted">The date and time are saved in your current time zone: {Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'}.</p>
          <button className="button" disabled={saving}>{saving ? 'Scheduling…' : 'Create class'}</button>
        </form>
      )}

      <section>
        <h2>{faculty ? 'Upcoming and live classes' : 'Upcoming classes'}</h2>
        {loading ? <p className="page-status">Loading classes…</p> : upcoming.length ? (
          <ClassTable classes={upcoming} faculty={faculty} onStart={startClass} />
        ) : <div className="card empty"><p>No upcoming classes.</p></div>}
      </section>

      <section>
        <h2>Completed classes</h2>
        {loading ? <p className="page-status">Loading classes…</p> : completed.length ? (
          <ClassTable classes={completed} faculty={faculty} onStart={startClass} />
        ) : <div className="card empty"><p>No completed classes yet.</p></div>}
      </section>
    </>
  );
}
