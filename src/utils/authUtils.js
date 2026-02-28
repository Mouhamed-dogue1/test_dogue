/**
 * Utilitaires de routage sécurisé
 * Gère la protection des routes et la redirection
 */

import pb from './pocketbase';

/**
 * Vérifie si l'utilisateur est authentifié
 * Retourne true si authentifié, false sinon
 */
export const isUserAuthenticated = () => {
  const isValid = pb.authStore.isValid;
  const hasModel = !!pb.authStore.model;
  const hasToken = !!pb.authStore.token;

  console.log('🔐 Auth Check:', {
    isValid,
    hasModel,
    hasToken,
    email: pb.authStore.model?.email
  });

  return isValid && hasModel && hasToken;
};

/**
 * Récupère le rôle de l'utilisateur actuel
 */
export const getUserRole = () => {
  if (!isUserAuthenticated()) {
    return null;
  }
  return pb.authStore.model?.role || null;
};

/**
 * Récupère l'email de l'utilisateur actuel
 */
export const getUserEmail = () => {
  if (!isUserAuthenticated()) {
    return null;
  }
  return pb.authStore.model?.email || null;
};

/**
 * Récupère l'ID de l'utilisateur actuel
 */
export const getUserId = () => {
  if (!isUserAuthenticated()) {
    return null;
  }
  return pb.authStore.model?.id || null;
};

/**
 * Récupère les données complètes de l'utilisateur
 */
export const getUserData = () => {
  if (!isUserAuthenticated()) {
    return null;
  }
  return pb.authStore.model;
};

/**
 * Vérifie si l'utilisateur a le rôle requis
 */
export const hasRole = (requiredRole) => {
  const userRole = getUserRole();
  return userRole === requiredRole;
};

/**
 * Vérifie si l'utilisateur est admin
 */
export const isAdmin = () => {
  return hasRole('admin');
};

/**
 * Vérifie si l'utilisateur est employé
 */
export const isEmployee = () => {
  return hasRole('employe');
};

/**
 * Effectue une déconnexion sécurisée
 */
export const performLogout = () => {
  console.log('🚪 Déconnexion en cours...');
  try {
    pb.authStore.clear();
    console.log('✅ Déconnexion réussie');
    return true;
  } catch (err) {
    console.error('❌ Erreur déconnexion:', err);
    // Forcer même en cas d'erreur
    pb.authStore.clear();
    return false;
  }
};

/**
 * Vérifie l'état de la session
 */
export const checkSessionValidity = async () => {
  try {
    if (!isUserAuthenticated()) {
      console.log('❌ Session invalide');
      return false;
    }

    // Essayer de récupérer les infos utilisateur
    const user = await pb.collection('users').getOne(getUserId());
    console.log('✅ Session valide pour:', user.email);
    return true;
  } catch (err) {
    console.error('❌ Erreur vérification session:', err);
    performLogout();
    return false;
  }
};
