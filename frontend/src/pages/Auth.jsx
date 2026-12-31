import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setLoading(true); setError('');
    try { await register(form); navigate('/student/dashboard'); }
    catch (err) { setError(err.response?.data?.message || 'Registration failed'); }
    finally { setLoading(false); }
  };
  return <AuthForm title="Student registration" submitLabel="Create student account" submit={submit} loading={loading} error={error} footer={<>
    <p className="muted">Already registered? <Link to="/login">Log in</Link></p>
    <p className="muted">Faculty? <Link to="/faculty/register">Register with an invitation code</Link></p>
  </>}>
    <label>Full name<input autoComplete="name" placeholder="Your full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
    <label>Email<input type="email" autoComplete="email" placeholder="name@university.edu" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
    <label>Password<input type="password" autoComplete="new-password" minLength="8" placeholder="At least 8 characters" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></label>
  </AuthForm>;
}

export function FacultyRegister() {
  const { registerFaculty } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', inviteCode: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setLoading(true); setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }
    try {
      await registerFaculty(form);
      navigate('/faculty/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Faculty registration failed');
    } finally {
      setLoading(false);
    }
  };
  return <AuthForm title="Faculty registration" submitLabel="Create faculty account" submit={submit} loading={loading} error={error} footer={<>
    <p className="muted">Already registered? <Link to="/faculty/login">Faculty login</Link></p>
    <p className="muted">Student? <Link to="/register">Student registration</Link></p>
  </>}>
    <label>Full name<input autoComplete="name" maxLength="80" placeholder="Your full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
    <label>Faculty email<input type="email" autoComplete="email" maxLength="254" placeholder="name@university.edu" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
    <label>Password<input type="password" autoComplete="new-password" minLength="8" maxLength="128" placeholder="At least 8 characters" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></label>
    <label>Confirm password<input type="password" autoComplete="new-password" minLength="8" maxLength="128" placeholder="Re-enter your password" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} required /></label>
    <label>Faculty invitation code<input type="password" autoComplete="off" placeholder="Enter the code provided by your institution" value={form.inviteCode} onChange={(e) => setForm({ ...form, inviteCode: e.target.value })} required /></label>
  </AuthForm>;
}

export function Login({ faculty = false }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setLoading(true); setError('');
    try {
      const user = await login(form.email, form.password);
      if (faculty && user.role !== 'faculty') throw new Error('This is the faculty login');
      navigate(user.role === 'faculty' ? '/faculty/dashboard' : '/student/dashboard');
    } catch (err) { setError(err.response?.data?.message || err.message || 'Login failed'); }
    finally { setLoading(false); }
  };
  return <AuthForm title={faculty ? 'Faculty login' : 'Welcome back'} submitLabel="Sign in" submit={submit} loading={loading} error={error} footer={faculty ? <>
    <p className="muted">New faculty? <Link to="/faculty/register">Register with an invitation code</Link></p>
    <p className="muted">Student? <Link to="/login">Student login</Link></p>
  </> : <>
    <p className="muted">New student? <Link to="/register">Create a student account</Link></p>
    <p className="muted">Faculty? <Link to="/faculty/login">Faculty login</Link> · <Link to="/faculty/register">Faculty registration</Link></p>
  </>}>
    <label>Email<input type="email" autoComplete="email" placeholder="name@university.edu" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
    <label>Password<input type="password" autoComplete="current-password" placeholder="Enter your password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></label>
  </AuthForm>;
}

function AuthForm({ title, submitLabel, submit, loading, error, children, footer }) {
  const faculty = title.toLowerCase().includes('faculty');
  return <main className="auth-page">
    <section className="auth-intro">
      <Link className="brand" to="/"><span className="brand-mark" aria-hidden="true">C</span><span className="brand-copy">Communica<small>COMMUNICATION PRACTICE</small></span></Link>
      <div className="auth-intro-copy">
        <span className="eyebrow">{faculty ? 'Faculty portal' : 'Student portal'}</span>
        <h2>Practice communication with purpose.</h2>
        <p>A focused academic workspace for speaking practice, structured feedback, and live learning.</p>
        <div className="auth-note"><span className="auth-note-mark">01</span><p>Build clearer communication through regular, guided practice.</p></div>
      </div>
      <p className="auth-legal">A learning platform for your academic community.</p>
    </section>
    <form className="auth-card" onSubmit={submit}>
      <div className="auth-heading"><span className="eyebrow">{faculty ? 'Faculty access' : 'Student access'}</span><h1>{title}</h1><p className="muted">{faculty ? 'Use your university faculty credentials.' : 'Sign in or create an account to continue.'}</p></div>
      {error && <div className="alert" role="alert">{error}</div>}
      <div className="auth-fields">{children}</div>
      <button className="button auth-submit" disabled={loading}>{loading ? 'Please wait...' : submitLabel || title}</button>
      <div className="auth-footer">{footer}</div>
    </form>
  </main>;
}
