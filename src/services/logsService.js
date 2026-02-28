import pb from './pocketbase';

// Service pour gérer les logs
export const logsService = {
  // Créer un log
  async log(action, details = null) {
    try {
      if (!pb.authStore.model) return;

      await pb.collection('logs').create({
        action: details ? `${action} (${details})` : action,
        user: pb.authStore.model.id,
        date: new Date().toISOString().split('T')[0],
      });
    } catch (error) {
      console.error('Erreur lors de la création du log:', error);
    }
  },

  // Récupérer les logs (admin)
  async getLogs(filters = {}) {
    try {
      let queryFilter = '';

      if (filters.user) {
        queryFilter = `user = "${filters.user}"`;
      }
      if (filters.date) {
        queryFilter += queryFilter ? ` && date = "${filters.date}"` : `date = "${filters.date}"`;
      }

      const logs = await pb.collection('logs').getFullList({
        filter: queryFilter || undefined,
        expand: 'user',
        sort: '-date',
      });
      return logs;
    } catch (error) {
      throw error;
    }
  },
};
