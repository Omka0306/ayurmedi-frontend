import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './store/authStore';

// Pages
import LandingPage from './pages/landing/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import DashboardLayout from './components/layout/DashboardLayout';
import DashboardHome from './pages/dashboard/DashboardHome';
import PatientsPage from './pages/dashboard/PatientsPage';
import VisitsPage from './pages/dashboard/VisitsPage';
import HistoryFormPage from './pages/dashboard/HistoryFormPage';
import PrescriptionsPage from './pages/dashboard/PrescriptionsPage';
import BillingPage from './pages/dashboard/BillingPage';
import ReportsPage from './pages/dashboard/ReportsPage';
import HospitalsListPage from './pages/dashboard/HospitalsListPage';
import RegisterHospitalPage from './pages/dashboard/RegisterHospitalPage';
import UsersListPage from './pages/dashboard/UsersListPage';
import CreateUserPage from './pages/dashboard/CreateUserPage';

// Components
import ProtectedRoute from './components/shared/ProtectedRoute';

function App() {
  const initializeAuth = useAuthStore((state) => state.initializeAuth);

  // Initialize auth state from localStorage on app mount
  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

        {/* Protected Dashboard Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardHome />} />

          {/* Hospital Management Routes */}
          <Route path="hospitals" element={<HospitalsListPage />} />
          <Route path="hospitals/register" element={<RegisterHospitalPage />} />
          <Route path="hospitals/edit/:id" element={<RegisterHospitalPage />} />

          {/* User Management */}
          <Route path="users" element={<UsersListPage />} />
          <Route path="create-user" element={<CreateUserPage />} />
          <Route path="edit-user/:id" element={<CreateUserPage />} />

          {/* Patient Management */}
          <Route path="patients" element={<PatientsPage />} />
          <Route path="visits" element={<VisitsPage />} />
          <Route path="history-form" element={<HistoryFormPage />} />
          <Route path="prescriptions" element={<PrescriptionsPage />} />
          <Route path="billing" element={<BillingPage />} />
          <Route path="reports" element={<ReportsPage />} />
        </Route>

        {/* Catch all - redirect to home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* Toast Notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#fff',
            color: '#1F2937',
            padding: '12px 16px',
            borderRadius: '8px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
          },
          success: {
            iconTheme: {
              primary: '#10B981',
              secondary: '#fff',
            },
          },
          error: {
            iconTheme: {
              primary: '#EF4444',
              secondary: '#fff',
            },
          },
        }}
      />
    </BrowserRouter>
  );
}

export default App;

