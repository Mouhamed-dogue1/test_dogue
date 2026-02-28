/**
 * Configuration d'authentification
 * Gère la persistance et la validation de session
 */

export const authConfig = {
  // Délai d'attente pour vérifier l'auth (PocketBase init)
  AUTH_CHECK_DELAY: 100,

  // Clés de stockage
  STORAGE_KEYS: {
    AUTH_TOKEN: 'pocketbase_auth',
    USER_DATA: 'user_data',
  },

  // Redirection après login réussi
  redirectAfterLogin: {
    admin: '/admin/dashboard',
    employe: '/employee/dashboard',
  },

  // Page par défaut
  defaultLoginPage: '/login',
  defaultPage: '/',

  // Messages
  messages: {
    loading: 'Vérification de l\'authentification...',
    unauthorized: 'Accès refusé',
    loginRequired: 'Connexion requise',
  },
};

/**
 * Vérifie si l'utilisateur a la bonne authentification
 */
export const hasValidAuth = (user, requiredRole = null) => {
  if (!user) return false;
  if (requiredRole && user.role !== requiredRole) return false;
  return true;
};

/**
 * Redirige vers le bon dashboard selon le rôle
 */
export const getRedirectPath = (role) => {
  return authConfig.redirectAfterLogin[role] || authConfig.defaultPage;
};
