import PocketBase from 'pocketbase';

// Classe pour un authStore en mémoire seulement (pas de persistance)
class MemoryAuthStore {
  constructor() {
    this.model = null;
    this.token = '';
  }

  get isValid() {
    return !!this.token;
  }

  save(token, model) {
    this.token = token;
    this.model = model;
  }

  clear() {
    this.token = '';
    this.model = null;
  }

  loadFromCookie() {
    // Ne rien faire - pas de chargement depuis cookie
  }
}

// Initialiser le client PocketBase
const pb = new PocketBase(process.env.REACT_APP_POCKETBASE_URL || 'http://localhost:8090');

// Utiliser un authStore en mémoire pour une sécurité maximale (pas de persistance)
pb.authStore = new MemoryAuthStore();

// Activer les cookies pour l'authentification
pb.autoCancellation(false);

// Fonction pour valider le token auprès du serveur
export const validateTokenWithServer = async () => {
  try {
    if (!pb.authStore.isValid) {
      console.log('❌ Token invalide localement');
      return false;
    }

    if (!pb.authStore.model || !pb.authStore.model.id) {
      console.log('❌ Aucun utilisateur dans le token');
      return false;
    }

    // Vérifier auprès du serveur
    await pb.collection('users').getOne(pb.authStore.model.id, {
      requestKey: `validate-${Date.now()}`, // Éviter le cache
    });

    console.log('✅ Token validé avec le serveur');
    return true;
  } catch (error) {
    console.error('❌ Erreur validation serveur:', error?.message);
    if (error?.status === 401 || error?.status === 403) {
      pb.authStore.clear();
    }
    return false;
  }
};

export default pb;

