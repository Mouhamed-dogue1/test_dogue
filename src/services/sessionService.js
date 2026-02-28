/**
 * Service de gestion des sessions utilisateur
 * - Gère l'expiration des sessions après 12 heures
 * - Forcée la reconnexion automatique
 * - Trackage du temps d'inactivité
 */

// 🔧 MODE TEST: Décommenter les lignes de test, commenter les lignes de production
// ========== MODE PRODUCTION (12 heures) ==========
const SESSION_DURATION = 12 * 60 * 60 * 1000; // 12 heures en millisecondes
const WARNING_BEFORE_EXPIRY = 5 * 60 * 1000; // Avertissement 5 min avant expiration
// const INACTIVITY_TIMEOUT = 30 * 60 * 1000; // 30 minutes d'inactivité (réservé pour usage futur)

// ========== MODE TEST (1 minute) ==========
// 🧪 DÉCOMMENTER CES LIGNES POUR TESTER:
// const SESSION_DURATION = 1 * 60 * 1000; // 1 minute en millisecondes
// const WARNING_BEFORE_EXPIRY = 10 * 1000; // Avertissement 10 secondes avant expiration
// const INACTIVITY_TIMEOUT = 30 * 1000; // 30 secondes d'inactivité

export class SessionManager {
  constructor() {
    this.sessionStartTime = null;
    this.lastActivityTime = null;
    this.warningShown = false;
    this.sessionExpiredCallback = null;
    this.warningCallback = null;
    this.refreshIntervalId = null;
  }

  /**
   * Initialiser une nouvelle session
   * @param {Function} onSessionExpired - Callback quand la session expire
   * @param {Function} onWarning - Callback pour avertissement avant expiration
   */
  initializeSession(onSessionExpired, onWarning) {
    const now = Date.now();
    this.sessionStartTime = now;
    this.lastActivityTime = now;
    this.warningShown = false;
    this.sessionExpiredCallback = onSessionExpired;
    this.warningCallback = onWarning;

    // Sauvegarder dans sessionStorage (local à l'onglet)
    sessionStorage.setItem('sessionStartTime', now.toString());
    sessionStorage.setItem('lastActivityTime', now.toString());

    console.log('🔐 Session initialisée:', {
      startTime: new Date(now),
      duration: '12 heures',
    });

    // Démarrer la vérification périodique
    this.startSessionMonitoring();

    // Écouter les activités utilisateur
    this.attachActivityListeners();
  }

  /**
   * Vérifier le temps d'expiration de la session
   */
  checkSessionExpiry() {
    const now = Date.now();
    const sessionStart = parseInt(sessionStorage.getItem('sessionStartTime')) || this.sessionStartTime;
    const elapsedTime = now - sessionStart;

    // ✅ Session expirée (12 heures)
    if (elapsedTime >= SESSION_DURATION) {
      console.warn('⏰ SESSION EXPIRÉE! Reconnexion requise.');
      this.handleSessionExpiry();
      return;
    }

    // ⚠️ Avertissement (5 minutes avant expiration)
    const timeUntilExpiry = SESSION_DURATION - elapsedTime;
    if (timeUntilExpiry <= WARNING_BEFORE_EXPIRY && !this.warningShown) {
      this.warningShown = true;
      console.warn('⚠️ Session expire dans 5 minutes!');
      if (this.warningCallback) {
        this.warningCallback({
          minutesRemaining: Math.round(timeUntilExpiry / 60000),
          expiryTime: new Date(sessionStart + SESSION_DURATION),
        });
      }
    }
  }

  /**
   * Démarrer la surveillance de la session
   */
  startSessionMonitoring() {
    // Vérifier l'expiration toutes les 30 secondes
    this.refreshIntervalId = setInterval(() => {
      this.checkSessionExpiry();
    }, 30000);
  }

  /**
   * Arrêter la surveillance
   */
  stopSessionMonitoring() {
    if (this.refreshIntervalId) {
      clearInterval(this.refreshIntervalId);
      this.refreshIntervalId = null;
    }
    this.detachActivityListeners();
  }

  /**
   * Attacher les écouteurs d'activité utilisateur
   */
  attachActivityListeners() {
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    
    const updateActivity = () => {
      const now = Date.now();
      this.lastActivityTime = now;
      sessionStorage.setItem('lastActivityTime', now.toString());
    };

    events.forEach(event => {
      document.addEventListener(event, updateActivity, { passive: true });
    });

    // Sauvegarder les listeners pour pouvoir les retirer plus tard
    this._activityHandler = updateActivity;
    this._activityEvents = events;
  }

  /**
   * Détacher les écouteurs d'activité
   */
  detachActivityListeners() {
    if (this._activityHandler && this._activityEvents) {
      this._activityEvents.forEach(event => {
        document.removeEventListener(event, this._activityHandler);
      });
    }
  }

  /**
   * Gérer l'expiration de la session
   */
  handleSessionExpiry() {
    this.stopSessionMonitoring();
    console.log('🔐 Appel du callback d\'expiration de session');
    
    if (this.sessionExpiredCallback) {
      this.sessionExpiredCallback();
    }
  }

  /**
   * Prolonger la session (renouvellement)
   */
  extendSession() {
    const now = Date.now();
    this.sessionStartTime = now;
    this.lastActivityTime = now;
    this.warningShown = false;
    
    sessionStorage.setItem('sessionStartTime', now.toString());
    sessionStorage.setItem('lastActivityTime', now.toString());
    
    console.log('✅ Session prolongée de 12 heures');
  }

  /**
   * Terminer la session
   */
  terminateSession() {
    this.stopSessionMonitoring();
    sessionStorage.removeItem('sessionStartTime');
    sessionStorage.removeItem('lastActivityTime');
    console.log('🔐 Session terminée');
  }

  /**
   * Obtenir les infos de la session
   */
  getSessionInfo() {
    const now = Date.now();
    const sessionStart = parseInt(sessionStorage.getItem('sessionStartTime')) || this.sessionStartTime;
    const elapsedTime = now - sessionStart;
    const timeRemaining = SESSION_DURATION - elapsedTime;

    return {
      isActive: elapsedTime < SESSION_DURATION,
      elapsedTime,
      timeRemaining,
      percentageUsed: (elapsedTime / SESSION_DURATION) * 100,
      startTime: new Date(sessionStart),
      expiryTime: new Date(sessionStart + SESSION_DURATION),
    };
  }

  /**
   * Vérifier si la session est valide
   */
  isSessionValid() {
    const info = this.getSessionInfo();
    return info.isActive;
  }
}

// Singleton instance
export const sessionManager = new SessionManager();

/**
 * Utilitaire pour formater le temps restant
 */
export const formatTimeRemaining = (milliseconds) => {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
};
