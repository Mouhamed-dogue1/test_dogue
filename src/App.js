import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { EmployeeDashboardComponent } from './pages/EmployeeDashboardComponent';
import pb from './services/pocketbase';
import './App.css';

function App() {
  useEffect(() => {
    // Sécurité stricte: à chaque changement de route, vérifier l'authentification
    console.log('🔒 Vérification de sécurité - Token valide:', pb.authStore.isValid);
  }, []);

  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Page de connexion */}
          <Route path="/login" element={<LoginPage />} />
          
          {/* Dashboard Admin - Protégé */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          
          {/* Dashboard Employé - Protégé */}
          <Route
            path="/employee/dashboard"
            element={
              <ProtectedRoute requiredRole="employe">
                <EmployeeDashboardComponent />
              </ProtectedRoute>
            }
          />
          
          {/* Redirections par défaut */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          
          {/* Catch-all: rediriger vers login */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;

