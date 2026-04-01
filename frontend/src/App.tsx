import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import AppLayout from './components/AppLayout';
import LoginPage from './pages/Login';
import DashboardPage from './pages/Dashboard';
import IssueList from './pages/Issues/IssueList';
import CreateIssue from './pages/Issues/CreateIssue';
import IssueDetail from './pages/Issues/IssueDetail';
import ApplicationsPage from './pages/Applications';
import SlaSettingsPage from './pages/SlaSettings';
import UserManagementPage from './pages/UserManagement';

const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />;
};

const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { hasRole } = useAuth();
  return hasRole('Admin') ? <>{children}</> : <Navigate to="/" />;
};

const AppRoutes: React.FC = () => {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={isAuthenticated ? <Navigate to="/" /> : <LoginPage />} />
      <Route path="/" element={<PrivateRoute><AppLayout /></PrivateRoute>}>
        <Route index element={<DashboardPage />} />
        <Route path="issues" element={<IssueList />} />
        <Route path="issues/create" element={<CreateIssue />} />
        <Route path="issues/:id" element={<IssueDetail />} />
        <Route path="applications" element={<AdminRoute><ApplicationsPage /></AdminRoute>} />
        <Route path="sla" element={<AdminRoute><SlaSettingsPage /></AdminRoute>} />
        <Route path="users" element={<AdminRoute><UserManagementPage /></AdminRoute>} />
      </Route>
    </Routes>
  );
};

const App: React.FC = () => (
  <ConfigProvider theme={{ token: { colorPrimary: '#1890ff' } }}>
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  </ConfigProvider>
);

export default App;
