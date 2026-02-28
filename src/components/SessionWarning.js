/**
 * Composant d'avertissement de session expirante
 * Affiche une modal avec compte à rebours avant expiration
 */

import React, { useState, useEffect } from 'react';
import { AlertTriangle, LogOut } from 'lucide-react';
import { formatTimeRemaining } from '../services/sessionService';

export const SessionExpiringWarning = ({ isVisible, minutesRemaining, expiryTime, onContinue, onLogout }) => {
  const [timeRemaining, setTimeRemaining] = useState(minutesRemaining * 60 * 1000);

  useEffect(() => {
    if (!isVisible) return;

    const interval = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 0) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1000;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isVisible]);

  if (!isVisible) return null;

  const isExpiringSoon = timeRemaining < 60000; // Moins d'1 minute

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className={`bg-white rounded-lg shadow-2xl p-8 max-w-md w-full mx-4 border-l-4 ${
        isExpiringSoon ? 'border-red-500' : 'border-yellow-500'
      }`}>
        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <AlertTriangle className={`w-6 h-6 ${isExpiringSoon ? 'text-red-500' : 'text-yellow-500'}`} />
          <h2 className="text-lg font-bold">Votre session expire bientôt</h2>
        </div>

        {/* Message */}
        <p className="text-gray-700 mb-6">
          Pour des raisons de sécurité, vous serez automatiquement déconnecté après <strong>12 heures</strong> de connexion.
        </p>

        {/* Temps restant */}
        <div className={`mb-6 p-4 rounded-lg text-center ${
          isExpiringSoon ? 'bg-red-50' : 'bg-yellow-50'
        }`}>
          <p className={`text-2xl font-bold ${isExpiringSoon ? 'text-red-600' : 'text-yellow-600'}`}>
            {formatTimeRemaining(timeRemaining)}
          </p>
          <p className="text-xs text-gray-600 mt-2">avant déconnexion automatique</p>
        </div>

        {/* Info supplémentaire */}
        <div className="bg-gray-50 rounded-lg p-3 mb-6">
          <p className="text-xs text-gray-600">
            <strong>Expiration à:</strong> {expiryTime?.toLocaleTimeString('fr-FR')}
          </p>
        </div>

        {/* Boutons */}
        <div className="flex gap-3">
          <button
            onClick={onContinue}
            className={`flex-1 px-4 py-2 rounded-lg font-semibold transition-colors ${
              isExpiringSoon
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            Continuer
          </button>
          <button
            onClick={onLogout}
            className="flex-1 px-4 py-2 rounded-lg font-semibold bg-gray-200 text-gray-800 hover:bg-gray-300 transition-colors flex items-center justify-center gap-2"
          >
            <LogOut size={16} />
            Se déconnecter
          </button>
        </div>

        {/* Footer message */}
        <p className="text-xs text-gray-500 text-center mt-4">
          ⏰ Vous devrez vous reconnecter pour continuer
        </p>
      </div>
    </div>
  );
};

/**
 * Composant pour afficher l'indicateur de session dans la barre
 */
export const SessionIndicator = ({ isVisible, sessionInfo }) => {
  if (!isVisible) return null;

  const percentageRemaining = 100 - (sessionInfo?.percentageUsed || 0);
  const isLowTime = percentageRemaining < 10;

  return (
    <div className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 ${
      isLowTime
        ? 'bg-red-50 text-red-700 border border-red-200'
        : 'bg-blue-50 text-blue-700 border border-blue-200'
    }`}>
      <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          className={`h-full ${isLowTime ? 'bg-red-500' : 'bg-blue-500'}`}
          style={{ width: `${percentageRemaining}%` }}
        />
      </div>
      <span className="whitespace-nowrap">
        {formatTimeRemaining(sessionInfo?.timeRemaining)}
      </span>
    </div>
  );
};
