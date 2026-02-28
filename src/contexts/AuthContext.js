import React, { createContext, useState, useEffect, useCallback } from 'react';
import pb from '../services/pocketbase';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Vérifier l'authentification au chargement - DÉSACTIVÉ pour sécurité maximale
  useEffect(() => {
    // Avec MemoryAuthStore, pas de persistance, donc toujours non authentifié au démarrage
    console.log('🔐 Authentification non persistante - Toujours déconnecté au démarrage');
    setUser(null);
    setIsLoading(false);
  }, []);

  // Connexion - STABLE
  const login = useCallback(async (email, password) => {
    try {
      setError(null);
      const authData = await pb.collection('users').authWithPassword(email, password);
      setUser(authData.record);
      return authData.record;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Déconnexion - STABLE (ne change pas d'identité)
  const logout = useCallback(() => {
    console.log('🚪 Déconnexion de l\'utilisateur:', user?.email);
    try {
      pb.authStore.clear();
      setUser(null);
      console.log('✅ Utilisateur déconnecté avec succès');
    } catch (err) {
      console.error('⚠️ Erreur lors de la déconnexion:', err);
      // Forcer la déconnexion même en cas d'erreur
      pb.authStore.clear();
      setUser(null);
    }
  }, [user?.email]);

  // Inscription - STABLE
  const register = useCallback(async (email, password, name, role = 'employe') => {
    try {
      setError(null);
      const newUser = await pb.collection('users').create({
        email,
        password,
        passwordConfirm: password,
        name,
        role,
        isActive: true,
      });
      return newUser;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  const value = {
    user,
    isLoading,
    error,
    login,
    logout,
    register,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    isEmployee: user?.role === 'employe',
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
