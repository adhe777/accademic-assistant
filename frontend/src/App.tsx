import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';
import CourseManagement from './pages/CourseManagement';
import Notifications from './pages/Notifications';

// Lazy-loaded new feature pages
const AIAssistant = React.lazy(() => import('./pages/AIAssistant'));
const Assignments = React.lazy(() => import('./pages/Assignments'));
const AssignmentSubmissions = React.lazy(() => import('./pages/AssignmentSubmissions'));
const ProgressTracker = React.lazy(() => import('./pages/ProgressTracker'));
const SyllabusHub = React.lazy(() => import('./pages/SyllabusHub'));
const Profile = React.lazy(() => import('./pages/Profile'));
const UserManagement = React.lazy(() => import('./pages/UserManagement'));

const PageLoader = () => (
  <div className="flex items-center justify-center h-screen" style={{ background: 'var(--bg-main)' }}>
    <div className="w-10 h-10 rounded-full animate-spin border-[3px]"
      style={{ borderColor: 'rgba(124,58,237,0.15)', borderTopColor: '#a78bfa' }} />
  </div>
);

const ProtectedRoute = ({ children, allowedRoles }: { children: React.ReactElement, allowedRoles?: string[] }) => {
  const { isAuthenticated, role } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  if (allowedRoles && role && !allowedRoles.includes(role)) {
    return <Navigate to="/login" />;
  }

  return children;
};

function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <Router>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              <Route
                path="/student-dashboard"
                element={
                  <ProtectedRoute allowedRoles={['Student']}>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/teacher-dashboard"
                element={
                  <ProtectedRoute allowedRoles={['Teacher']}>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/hod-dashboard"
                element={
                  <ProtectedRoute allowedRoles={['HOD']}>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['Admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin/course-management"
                element={
                  <ProtectedRoute allowedRoles={['Admin']}>
                    <CourseManagement />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/notifications"
                element={
                  <ProtectedRoute allowedRoles={['Admin', 'HOD', 'Teacher', 'Student']}>
                    <Notifications />
                  </ProtectedRoute>
                }
              />

              {/* ── New Feature Pages ── */}
              <Route path="/ai-assistant" element={
                <ProtectedRoute allowedRoles={['Student', 'Teacher', 'HOD']}>
                  <AIAssistant />
                </ProtectedRoute>
              } />
              <Route path="/assignments" element={
                <ProtectedRoute allowedRoles={['Student', 'Teacher', 'HOD', 'Admin']}>
                  <Assignments />
                </ProtectedRoute>
              } />
              <Route path="/assignments/:id/management" element={
                <ProtectedRoute allowedRoles={['Teacher', 'HOD']}>
                  <AssignmentSubmissions />
                </ProtectedRoute>
              } />
              <Route path="/progress" element={
                <ProtectedRoute allowedRoles={['Student', 'Teacher', 'HOD', 'Admin']}>
                  <ProgressTracker />
                </ProtectedRoute>
              } />
              <Route path="/syllabus-hub" element={
                <ProtectedRoute allowedRoles={['Student', 'Teacher', 'HOD', 'Admin']}>
                  <SyllabusHub />
                </ProtectedRoute>
              } />
              <Route path="/profile" element={
                <ProtectedRoute allowedRoles={['Student', 'Teacher', 'HOD']}>
                  <Profile />
                </ProtectedRoute>
              } />
              <Route path="/user-management" element={
                <ProtectedRoute allowedRoles={['Teacher', 'HOD', 'Admin']}>
                  <UserManagement />
                </ProtectedRoute>
              } />

              <Route path="/" element={<Navigate to="/login" />} />
            </Routes>
          </Suspense>
        </Router>
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;
