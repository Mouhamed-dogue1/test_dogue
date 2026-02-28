import pb from './pocketbase';

// Service pour gérer les opérations
export const operationsService = {
  // Créer une opération
  async createOperation(data) {
    try {
      const operation = await pb.collection('operations').create({
        ...data,
        date: new Date().toISOString(), // Garder la date complète avec l'heure
      });
      return operation;
    } catch (error) {
      throw error;
    }
  },

  // Récupérer les opérations du jour
  async getTodayOperations(dailyCashId) {
    try {
      const today = new Date().toISOString().split('T')[0];
      const operations = await pb.collection('operations').getFullList({
        filter: `date = "${today}" && daily_cash = "${dailyCashId}"`,
        expand: 'payment_method,employee',
      });
      return operations;
    } catch (error) {
      throw error;
    }
  },

  // Récupérer les opérations d'un employé
  async getEmployeeOperations(employeeId, limit = 50) {
    try {
      const operations = await pb.collection('operations').getFullList({
        filter: `employee = "${employeeId}"`,
        expand: 'payment_method,daily_cash',
        sort: '-date',
        limit,
      });
      return operations;
    } catch (error) {
      throw error;
    }
  },

  // Récupérer toutes les opérations (admin)
  async getAllOperations(filters = {}) {
    try {
      let queryFilter = '';
      
      // Si on passe une date spécifique, l'utiliser
      // Sinon, créer le filtre avec startDate et endDate si disponibles
      if (filters.date) {
        const date = filters.date; // Format: "2026-01-09"
        const nextDate = new Date(date);
        nextDate.setDate(nextDate.getDate() + 1);
        const nextDateStr = nextDate.toISOString().split('T')[0];
        queryFilter += `date >= "${date}" && date < "${nextDateStr}"`;
      } else if (filters.startDate && filters.endDate) {
        const startDate = filters.startDate; // Format: "2026-01-09"
        const endDate = filters.endDate;
        const endDateNext = new Date(endDate);
        endDateNext.setDate(endDateNext.getDate() + 1);
        const endDateNextStr = endDateNext.toISOString().split('T')[0];
        queryFilter += `date >= "${startDate}" && date < "${endDateNextStr}"`;
      }
      
      // Ajouter le filtre employé SEULEMENT si la valeur n'est pas vide
      if (filters.employee && filters.employee.trim() !== '') {
        queryFilter += queryFilter ? ` && employee = "${filters.employee}"` : `employee = "${filters.employee}"`;
      }
      
      if (filters.paymentMethod && filters.paymentMethod.trim() !== '') {
        queryFilter += queryFilter ? ` && payment_method = "${filters.paymentMethod}"` : `payment_method = "${filters.paymentMethod}"`;
      }
      if (filters.type) {
        queryFilter += queryFilter ? ` && type = "${filters.type}"` : `type = "${filters.type}"`;
      }

      console.log('📊 getAllOperations - Filtre:', queryFilter || 'AUCUN FILTRE');

      const operations = await pb.collection('operations').getFullList({
        filter: queryFilter || undefined,
        expand: 'payment_method,employee,daily_cash',
        sort: '-date',
      });
      
      console.log(`📊 getAllOperations - ${operations.length} opérations trouvées`);
      
      return operations;
    } catch (error) {
      console.error('❌ Erreur getAllOperations:', error);
      throw error;
    }
  },

  // Calculer les totaux
  calculateTotals(operations) {
    const in_operations = operations.filter(op => op.type === 'in');
    const out_operations = operations.filter(op => op.type === 'out');

    const totalIn = in_operations.reduce((sum, op) => sum + op.amount, 0);
    const totalOut = out_operations.reduce((sum, op) => sum + op.amount, 0);

    return {
      totalIn,
      totalOut,
      net: totalIn - totalOut,
    };
  },

  // Calculer les totaux par moyen de paiement
  calculateByPaymentMethod(operations) {
    const result = {};

    operations.forEach(op => {
      const methodName = op.expand?.payment_method?.name || 'Inconnu';
      console.log(`📊 Operation: type=${op.type}, amount=${op.amount}, method=${methodName}`);
      if (!result[methodName]) {
        result[methodName] = { in: 0, out: 0 };
      }
      if (op.type === 'in') {
        result[methodName].in += op.amount;
      } else {
        result[methodName].out += op.amount;
      }
    });

    console.log('📊 Final byPaymentMethod:', result);
    return result;
  },
};
