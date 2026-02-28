import pb from './pocketbase';

// Service pour gérer les ajustements de caisse
export const cashAdjustmentsService = {
  // Créer un ajustement
  async createAdjustment(data) {
    try {
      const adjustment = await pb.collection('cash_adjustments').create({
        ...data,
        date: new Date().toISOString().split('T')[0],
      });
      return adjustment;
    } catch (error) {
      throw error;
    }
  },

  // Récupérer les ajustements du jour
  async getTodayAdjustments(dailyCashId) {
    try {
      const today = new Date().toISOString().split('T')[0];
      const adjustments = await pb.collection('cash_adjustments').getFullList({
        filter: `date = "${today}" && daily_cash = "${dailyCashId}"`,
        expand: 'employee',
      });
      return adjustments;
    } catch (error) {
      throw error;
    }
  },

  // Calculer le total des ajustements
  calculateAdjustmentTotal(adjustments) {
    return adjustments.reduce((sum, adj) => sum + adj.amount, 0);
  },
};
