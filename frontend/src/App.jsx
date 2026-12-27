import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import Sidebar from './components/layout/Sidebar';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import AccountPage from './pages/AccountPage';
import ChatPage from './pages/ChatPage';
import SettingsPage from './pages/SettingsPage';
import VoicePage from './pages/VoicePage';
import VisionPage from './pages/VisionPage';
import DevicesPage from './pages/DevicesPage';
import HealthPage from './pages/HealthPage';
import WorkflowPage from './pages/WorkflowPage';
import CodingPage from './pages/CodingPage';
import TasksPage from './pages/TasksPage';
import MemoryPage from './pages/MemoryPage';
import PermissionsPage from './pages/PermissionsPage';
import ActivityLogPage from './pages/ActivityLogPage';
import SkillsPage from './pages/SkillsPage';
import { AUTHENTICATED_ROUTES, ROUTES } from './routeConfig';
import './App.css';

const authenticatedPages = {
  chat: ChatPage,
  voice: VoicePage,
  devices: DevicesPage,
  health: HealthPage,
  vision: VisionPage,
  workflow: WorkflowPage,
  coding: CodingPage,
  tasks: TasksPage,
  memory: MemoryPage,
  permissions: PermissionsPage,
  skills: SkillsPage,
  settings: SettingsPage,
  account: AccountPage,
  activity: ActivityLogPage
};

function AuthenticatedLayout() {
  return (
    <ProtectedRoute>
      <div className="app">
        <Header />
        <div className="app-body">
          <Sidebar />
          <main className="app-content">
            <Outlet />
          </main>
        </div>
        <Footer />
      </div>
    </ProtectedRoute>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Public Auth Routes */}
          <Route path={ROUTES.login} element={<LoginPage />} />
          <Route path={ROUTES.register} element={<RegisterPage />} />

          {/* Protected Application Routes */}
          <Route element={<AuthenticatedLayout />}>
            <Route path={ROUTES.home} element={<Navigate to={ROUTES.chat} replace />} />
            {AUTHENTICATED_ROUTES.map(({ path, page }) => {
              const Page = authenticatedPages[page];
              return <Route key={path} path={path} element={<Page />} />;
            })}
            {/* Fallback */}
            <Route path="*" element={<Navigate to={ROUTES.home} replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
