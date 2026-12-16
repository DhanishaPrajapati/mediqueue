import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import DoctorSearchPage from './pages/DoctorSearchPage';
import AppointmentBookingPage from './pages/AppointmentBookingPage';
import LiveQueuePage from './pages/LiveQueuePage';
import ReschedulePage from './pages/ReschedulePage';
import UploadReportPage from './pages/UploadReportPage';
import DoctorDashboardPage from './pages/DoctorDashboardPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AiAgentPage from './pages/AiAgentPage';

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
          <Navbar />
          <main className="flex-1">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/find-doctor" element={<DoctorSearchPage />} />
              <Route path="/appointments" element={<AppointmentBookingPage />} />
              <Route path="/live-queue" element={<LiveQueuePage />} />
              <Route path="/reschedule" element={<ReschedulePage />} />
              <Route path="/upload-report" element={<UploadReportPage />} />
              <Route path="/ai-agent" element={<AiAgentPage />} />

              {/* Patient Protected Dashboard */}
              <Route 
                path="/dashboard" 
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/profile" 
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                } 
              />

              {/* Doctor OPD Console (Protected for Doctors and Admins) */}
              <Route 
                path="/doctor" 
                element={
                  <ProtectedRoute allowedRoles={['doctor', 'admin']}>
                    <DoctorDashboardPage />
                  </ProtectedRoute>
                } 
              />

              {/* Hospital Admin Dashboard (Protected for Admins) */}
              <Route 
                path="/admin" 
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                } 
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </Router>
    </AuthProvider>
  );
}
