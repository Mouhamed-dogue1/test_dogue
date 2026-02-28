import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export const ProtectedRoute = ({ children, requiredRole = null }) => {
  const { isAuthenticated, isLoading, user } = useAuth();

  // Pendant le chargement: afficher un loader
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-700 font-semibold">Vérification de l'authentification...</p>
        </div>
      </div>
    );
  }

  // Si pas authentifié: rediriger vers login
  if (!isAuthenticated) {
    console.log('🚫 Utilisateur non authentifié - Redirection');
    return <Navigate to="/login" replace />;
  }

  // Si rôle requis et ne correspond pas: rediriger vers login
  if (requiredRole && user?.role !== requiredRole) {
    console.log('🚫 Rôle insuffisant. Requis:', requiredRole, 'Actuel:', user?.role);
    return <Navigate to="/login" replace />;
  }

  // Tous les checks passés: afficher le contenu
  console.log('✅ Accès autorisé pour:', user?.email, 'Rôle:', user?.role);
  return children;
};


