import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';

export const Header = ({ title, subtitle }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogoutConfirm = () => {
    setShowLogoutConfirm(false);
    logout();
    navigate('/login', { replace: true });
  };

  const handleLogoutCancel = () => {
    setShowLogoutConfirm(false);
  };

  return (
    <>
      <header className="bg-gradient-to-r from-slate-900 via-purple-900 to-slate-900 shadow-lg sticky top-0 z-50 border-b border-purple-500/20 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-cyan-300 to-blue-300 bg-clip-text text-transparent">{title}</h1>
              {subtitle && (
                <p className="text-sm text-cyan-300/70 mt-1">{subtitle}</p>
              )}
              <p className="text-xs text-cyan-400/60 mt-2">
                Connecté: <span className="font-semibold text-cyan-300">{user?.name}</span> ({user?.role === 'admin' ? 'Admin' : 'Employé'})
              </p>
            </div>
            <button
              onClick={() => setShowLogoutConfirm(true)}
              className="w-full sm:w-auto px-4 py-2 bg-gradient-to-r from-red-600 to-rose-600 text-white rounded-lg hover:from-red-700 hover:to-rose-700 transition duration-200 text-sm sm:text-base font-semibold shadow-lg hover:shadow-red-500/25"
            >
              Déconnexion
            </button>
          </div>
        </div>
      </header>

      {/* Modal de confirmation de déconnexion */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl shadow-2xl border border-purple-500/20 p-8 max-w-sm mx-4 animate-in">
            <div className="text-center">
              <div className="text-4xl mb-4">🚪</div>
              <h2 className="text-2xl font-bold text-white mb-2">Confirmer la déconnexion</h2>
              <p className="text-slate-300 mb-6">
                Êtes-vous sûr de vouloir vous déconnecter ?
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={handleLogoutCancel}
                  className="px-6 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-semibold transition duration-200"
                >
                  Non, rester
                </button>
                <button
                  onClick={handleLogoutConfirm}
                  className="px-6 py-2 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white rounded-lg font-semibold transition duration-200 shadow-lg hover:shadow-red-500/25"
                >
                  Oui, déconnecter
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

