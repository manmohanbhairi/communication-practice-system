import { useEffect, useState } from 'react';
import api from '../services/api';

export default function Profile() {
  const [form, setForm] = useState({ name: '', email: '', role: '' });
  const [message, setMessage] = useState('');
  useEffect(() => {
    api.get('/students/profile').then(({ data }) => setForm(data)).catch(() => api.get('/auth/me').then(({ data }) => setForm(data)));
  }, []);
  const save = async (event) => {
    event.preventDefault();
    if (form.role === 'faculty') {
      setMessage('Faculty profiles are managed by the administrator');
      return;
    }
    try {
      const { data } = await api.put('/students/profile', { name: form.name, email: form.email });
      setForm(data); setMessage('Profile updated');
    } catch (err) { setMessage(err.response?.data?.message || 'Unable to update profile'); }
  };
  return <><header className="page-header"><h1>Profile and settings</h1></header><form className="card profile-card" onSubmit={save}><label>Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label><label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label><p>Role: <strong>{form.role}</strong></p>{message && <div className="alert">{message}</div>}<button className="button">Save changes</button></form></>;
}
