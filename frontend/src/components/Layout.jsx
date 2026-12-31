import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const studentLinks = [
    ['Dashboard', '/student/dashboard', 'dashboard'], ['Speaking', '/speaking', 'microphone'], ['Discussion', '/discussion', 'discussion'],
    ['Presentation', '/presentation', 'presentation'], ['Interview', '/interview', 'interview'], ['Online classes', '/classrooms', 'classroom'],
    ['Feedback', '/feedback', 'feedback'], ['Progress', '/progress', 'progress'], ['History', '/history', 'history'], ['Profile', '/profile', 'profile'],
  ];
  const facultyLinks = [
    ['Dashboard', '/faculty/dashboard', 'dashboard'], ['Online classes', '/classrooms', 'classroom'],
    ['Activities', '/faculty/activities', 'activities'], ['Students', '/faculty/students', 'students'], ['Profile', '/profile', 'profile'],
  ];
  const links = user?.role === 'faculty' ? facultyLinks : studentLinks;
  const initials = user?.name?.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'U';

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-heading">
          <Link className="brand" to={user?.role === 'faculty' ? '/faculty/dashboard' : '/student/dashboard'}>
            <span className="brand-mark" aria-hidden="true">C</span>
            <span className="brand-copy">Communica<small>COMMUNICATION PRACTICE</small></span>
          </Link>
        </div>
        <p className="nav-caption">{user?.role === 'faculty' ? 'FACULTY PORTAL' : 'STUDENT PORTAL'}</p>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {links.map(([label, path, icon]) => (
            <NavLink key={path} to={path} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              <NavIcon name={icon} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="user-avatar" aria-hidden="true">{initials}</span>
          <div className="user-details"><strong>{user?.name}</strong><span>{user?.role === 'faculty' ? 'Faculty account' : 'Student account'}</span></div>
          <button className="logout-button" onClick={logout} aria-label="Sign out" title="Sign out"><NavIcon name="logout" /></button>
        </div>
      </aside>
      <main className="main">
        <div className="workspace-bar"><span>Campus learning workspace</span><span className="role-chip">{user?.role === 'faculty' ? 'Faculty' : 'Student'}</span></div>
        <Outlet />
      </main>
    </div>
  );
}

function NavIcon({ name }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };
  const drawings = {
    dashboard: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="5" rx="1" /><rect x="14" y="12" width="7" height="9" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /></>,
    microphone: <><rect x="9" y="2" width="6" height="13" rx="3" /><path d="M5 11v1a7 7 0 0 0 14 0v-1M12 19v3m-4 0h8" /></>,
    discussion: <><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H7l-4 2v-5.5A7.5 7.5 0 1 1 20 11.5Z" /><path d="M8 10h8m-8 4h5" /></>,
    presentation: <><rect x="3" y="3" width="18" height="13" rx="1.5" /><path d="M12 16v5m-4 0h8M7 12l3-3 2 2 4-4" /></>,
    interview: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-1a6 6 0 0 1 12 0v1Zm13-11a3 3 0 1 0 0-6m1 11a5 5 0 0 1 4 5" /></>,
    classroom: <><rect x="3" y="5" width="14" height="14" rx="2" /><path d="m17 10 4-3v10l-4-3M7 9h6m-6 4h6" /></>,
    feedback: <><path d="M6 3h9l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" /><path d="M14 3v5h5m-11 4h6m-6 4h6" /></>,
    progress: <><path d="M3 3v18h18" /><path d="m7 14 4-4 3 3 6-7" /></>,
    history: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2M3 12H1m11-9V1" /></>,
    profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    activities: <><path d="M4 5h16M4 12h16M4 19h16" /><circle cx="7" cy="5" r="1" /><circle cx="7" cy="12" r="1" /><circle cx="7" cy="19" r="1" /></>,
    students: <><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2" /><path d="M3 20a6 6 0 0 1 12 0m1-5a5 5 0 0 1 5 5" /></>,
    logout: <><path d="M10 17l5-5-5-5m5 5H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
  };
  return <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true" {...common}>{drawings[name]}</svg>;
}
