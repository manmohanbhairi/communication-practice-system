import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { Home, About } from './pages/Public';
import { FacultyRegister, Login, Register } from './pages/Auth';
import StudentDashboard from './pages/StudentDashboard';
import { Speaking, Presentation } from './pages/Practice';
import Discussion from './pages/Discussion';
import Interview from './pages/Interview';
import { FeedbackPage, History, Progress } from './pages/Records';
import Profile from './pages/Profile';
import { ActivityManagement, FacultyDashboard, StudentManagement } from './pages/Faculty';
import Classrooms from './pages/Classrooms';
import LiveClassroom from './pages/LiveClassroom';

export default function App() {
  return <Routes>
    <Route path="/" element={<Home />} /><Route path="/about" element={<About />} />
    <Route path="/register" element={<Register />} /><Route path="/faculty/register" element={<FacultyRegister />} /><Route path="/login" element={<Login />} /><Route path="/faculty/login" element={<Login faculty />} />
    <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
      <Route path="/student/dashboard" element={<ProtectedRoute role="student"><StudentDashboard /></ProtectedRoute>} />
      <Route path="/speaking" element={<ProtectedRoute role="student"><Speaking /></ProtectedRoute>} />
      <Route path="/discussion" element={<ProtectedRoute role="student"><Discussion /></ProtectedRoute>} />
      <Route path="/presentation" element={<ProtectedRoute role="student"><Presentation /></ProtectedRoute>} />
      <Route path="/interview" element={<ProtectedRoute role="student"><Interview /></ProtectedRoute>} />
      <Route path="/feedback" element={<ProtectedRoute role="student"><FeedbackPage /></ProtectedRoute>} />
      <Route path="/history" element={<ProtectedRoute role="student"><History /></ProtectedRoute>} />
      <Route path="/progress" element={<ProtectedRoute role="student"><Progress /></ProtectedRoute>} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/classrooms" element={<Classrooms />} />
      <Route path="/classrooms/:id" element={<LiveClassroom />} />
      <Route path="/faculty/dashboard" element={<ProtectedRoute role="faculty"><FacultyDashboard /></ProtectedRoute>} />
      <Route path="/faculty/activities" element={<ProtectedRoute role="faculty"><ActivityManagement /></ProtectedRoute>} />
      <Route path="/faculty/students" element={<ProtectedRoute role="faculty"><StudentManagement /></ProtectedRoute>} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}
