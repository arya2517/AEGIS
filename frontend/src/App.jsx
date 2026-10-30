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
import DashboardPage from './pages/DashboardPage';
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
import './App.css';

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
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Protected Application Routes */}
          <Route element={<AuthenticatedLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/voice" element={<VoicePage />} />
            <Route path="/devices" element={<DevicesPage />} />
            <Route path="/health" element={<HealthPage />} />
            <Route path="/vision" element={<VisionPage />} />
            <Route path="/workflow" element={<WorkflowPage />} />
            <Route path="/coding" element={<CodingPage />} />
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/memory" element={<MemoryPage />} />
            <Route path="/permissions" element={<PermissionsPage />} />
            <Route path="/skills" element={<SkillsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/activity" element={<ActivityLogPage />} />
            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
