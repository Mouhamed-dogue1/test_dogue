/**
 * Hook personnalisé pour gérer le timeout de session
 * - Initialise la session
 * - Gère l'expiration
 * - Affiche les avertissements
 * - Force la reconnexion
 */

import { useEffect, useCallback } from 'react';
import { sessionManager } from '../services/sessionService';
import { useAuth } from './useAuth';

export const useSessionTimeout = (onSessionExpired) => {
  const { logout } = useAuth();

  const handleSessionExpired = useCallback(() => {
    console.warn('🔐 Déconnexion forcée: Session expirée');
    
    // Nettoyer la session
    sessionManager.terminateSession();
    
    // Appel du callback si fourni
    if (onSessionExpired) {
      onSessionExpired();
    }
    
    // Forcer la déconnexion
    logout();
  }, [logout, onSessionExpired]);

  const handleWarning = useCallback((warningInfo) => {
    console.warn('⚠️ Avertissement avant expiration:', warningInfo);
    
    // Dispatch un événement personnalisé que les composants peuvent écouter
    const event = new CustomEvent('sessionExpiringWarning', {
      detail: warningInfo,
    });
    window.dispatchEvent(event);
  }, []);

  useEffect(() => {
    // Initialiser la session
    sessionManager.initializeSession(handleSessionExpired, handleWarning);

    return () => {
      // Nettoyer lors du démontage
      sessionManager.stopSessionMonitoring();
    };
  }, [handleSessionExpired, handleWarning]);

  return {
    sessionManager,
    isSessionValid: () => sessionManager.isSessionValid(),
    getSessionInfo: () => sessionManager.getSessionInfo(),
    extendSession: () => sessionManager.extendSession(),
  };
};
