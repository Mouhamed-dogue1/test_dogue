import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { dailyCashService } from '../services/dailyCashService';

export const LoginPage = () => {
  const navigate = useNavigate();
  const { login, error: authError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [cashError, setCashError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setCashError(null);
    setIsLoading(true);

    try {
      const user = await login(email, password);
      console.log('👤 Utilisateur connecté:', user.name, 'Rôle:', user.role);
      
      // Vérifier l'état de la caisse
      try {
        // 🔥 CORRECTION: Passer user.id pour isoler les caisses par employé
        const dailyCash = await dailyCashService.getTodayCash(user.id);
        console.log('🔐 État caisse:', dailyCash?.isClosed ? 'FERMÉE' : 'OUVERTE');
        
        // Si c'est un employé ET la caisse est fermée, bloquer l'accès
        if (user.role !== 'admin' && dailyCash?.isClosed) {
          console.log('⛔ Accès bloqué: caisse fermée');
          setCashError('La caisse est actuellement fermée. Veuillez contacter l\'administrateur pour qu\'il l\'ouvre.');
          setIsLoading(false);
          return;
        }
      } catch (cashErr) {
        console.warn('⚠️ Impossible vérifier caisse:', cashErr?.message);
        // Continuer même si erreur de caisse (pour admin)
      }

      // Rediriger selon le rôle
      if (user.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/employee/dashboard');
      }
    } catch (err) {
      console.error('❌ Erreur login:', err);
      setError('Email ou mot de passe incorrect');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Header Gradient */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-8 sm:px-8 sm:py-10">
            <h1 className="text-2xl sm:text-3xl font-bold text-white text-center mb-2">
              CaisseApp
            </h1>
            <p className="text-blue-100 text-center text-sm sm:text-base">
              Gestion de caisse multi-comptes
            </p>
          </div>

          {/* Form Section */}
          <div className="px-6 py-8 sm:px-8 sm:py-10">
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email Input */}
              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-2">
                  Adresse e-mail
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vous@exemple.com"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-200"
                  required
                />
              </div>

              {/* Password Input */}
              <div>
                <label htmlFor="password" className="block text-sm font-semibold text-gray-700 mb-2">
                  Mot de passe
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-200"
                  required
                />
              </div>

              {/* Error Messages */}
              {(error || authError) && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {error || authError}
                </div>
              )}

              {/* Caisse Error (most important) */}
              {cashError && (
                <div className="bg-orange-50 border-2 border-orange-400 text-orange-800 px-4 py-3 rounded-lg text-sm font-medium">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xl">🔐</span>
                    <span className="font-bold">Caisse fermée</span>
                  </div>
                  {cashError}
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold py-3 rounded-lg hover:shadow-lg transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 active:scale-95"
              >
                {isLoading ? (
                  <span className="flex items-center justify-center">
                    <span className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></span>
                    Connexion en cours...
                  </span>
                ) : (
                  'Se connecter'
                )}
              </button>
            </form>

            {/* Demo Info */}
            <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg text-xs sm:text-sm text-gray-700">
              <p className="font-semibold text-blue-900 mb-2">🔐 Données de test :</p>
              <p className="text-blue-800">
                Admin : admin@test.com / password
              </p>
              <p className="text-blue-800">
                Employé : employee@test.com / password
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-white text-xs sm:text-sm mt-6 opacity-90">
          © 2026 CaisseApp - Tous droits réservés
        </p>
      </div>
    </div>
  );
};
