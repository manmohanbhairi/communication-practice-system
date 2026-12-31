import { useEffect, useState } from 'react';
import api, { getProgress } from '../services/api';

export function FeedbackPage() {
  const [items, setItems] = useState([]);
  useEffect(() => { api.get('/feedback').then(({ data }) => setItems(data)).catch(() => setItems([])); }, []);
  return <><header className="page-header"><div><span className="eyebrow">Learning insights</span><h1>Private feedback</h1></div></header>{items.length ? <section className="list">{items.map((item) => <article className="card" key={item._id}><div className="feedback-record-heading"><h2>{item.practiceSessionId?.topic || 'Practice session'}</h2><time className="muted">{new Date(item.createdAt).toLocaleDateString()}</time></div><div className="feedback-record-grid"><div><h3>Strengths</h3><p>{item.strengths.join(', ') || 'No strengths recorded.'}</p></div><div><h3>Areas for improvement</h3><p>{item.improvementAreas.join(', ') || 'None recorded.'}</p></div><div><h3>Next steps</h3><p>{item.suggestions.join(', ') || 'Continue regular practice.'}</p></div></div></article>)}</section> : <Empty title="No feedback yet" text="Complete a speaking, presentation or interview activity to see feedback." />}</>;
}

export function History() {
  const [items, setItems] = useState([]);
  useEffect(() => { api.get('/practice/history').then(({ data }) => setItems(data)).catch(() => setItems([])); }, []);
  return <><header className="page-header"><div><span className="eyebrow">Your learning record</span><h1>Practice history</h1></div></header>{items.length ? <section className="record-table-wrap"><table className="record-table"><thead><tr><th>Topic</th><th>Activity</th><th>Completed</th></tr></thead><tbody>{items.map((item) => <tr key={item._id}><td data-label="Topic"><strong>{item.topic}</strong></td><td data-label="Activity"><span className="tag">{item.activityType}</span></td><td data-label="Completed"><time>{new Date(item.createdAt).toLocaleString()}</time></td></tr>)}</tbody></table></section> : <Empty title="No practice sessions" text="Your completed activities will appear here." />}</>;
}

export function Progress() {
  const [progress, setProgress] = useState(null);
  useEffect(() => { getProgress().then(({ data }) => setProgress(data)).catch(() => setProgress({ totalSessions: 0, weeklyActivity: [0,0,0,0,0,0,0] })); }, []);
  if (!progress) return <div className="page-status">Loading progress...</div>;
  return <><header className="page-header"><h1>My progress</h1></header><section className="stats"><article className="card"><span>Total sessions</span><strong>{progress.totalSessions}</strong></article><article className="card"><span>This week</span><strong>{progress.weeklyActivity.reduce((a,b)=>a+b,0)}</strong></article></section><section className="card"><h2>Weekly practice activity</h2><div className="bars">{progress.weeklyActivity.map((value, index) => <div key={index}><span style={{height: `${Math.max(8, value * 18)}px`}} /><small>{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][index]}</small></div>)}</div><p className="muted">Counts reflect completed practice submissions, not an objective ability score.</p></section><section className="card"><h2>Recommended next activity</h2><p>Practise one short response, then repeat it using a clearer structure.</p></section></>;
}

function Empty({ title, text }) {
  return <section className="card empty"><h2>{title}</h2><p>{text}</p></section>;
}
