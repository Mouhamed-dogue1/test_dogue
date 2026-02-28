import pb from './pocketbase';

// Service pour gérer les caisses journalières
export const dailyCashService = {
  // Ouvrir une caisse pour un employé
  async openCash(openingBalance = 0, employeeId = null) {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // Vérifier s'il existe déjà une caisse pour aujourd'hui et cet employé
      let filter = `date = "${today}"`;
      if (employeeId) {
        filter += ` && employee = "${employeeId}"`;
      }
      
      const existing = await pb.collection('daily_cashes').getFullList({
        filter: filter,
      });

      if (existing.length > 0) {
        return existing[0];
      }

      // Créer une nouvelle caisse
      const cashData = {
        date: today,
        opening_balance: openingBalance,
        closing_balance: openingBalance,
        isClosed: false,
      };

      if (employeeId) {
        cashData.employee = employeeId;
      }

      const cash = await pb.collection('daily_cashes').create(cashData);

      return cash;
    } catch (error) {
      throw error;
    }
  },

  // Vérifier si une caisse existe pour aujourd'hui pour un employé (sans la créer)
  async getTodaysCashIfExists(date, employeeId = null) {
    try {
      const today = date || new Date().toISOString().split('T')[0];
      
      let filter = `date = "${today}"`;
      if (employeeId) {
        filter += ` && employee = "${employeeId}"`;
      }
      
      const cashes = await pb.collection('daily_cashes').getFullList({
        filter: filter,
        sort: '-created',
      });

      if (cashes.length > 0) {
        console.log(`📊 Caisse trouvée: ${cashes[0].id}`);
        return cashes[0];
      }

      console.log('❌ Aucune caisse trouvée pour aujourd\'hui');
      return null;
    } catch (error) {
      const msg = error?.message || String(error);
      if (msg.includes('Only superusers') || msg.includes('Forbidden') || (error?.status === 403)) {
        const e = new Error('FORBIDDEN_COLLECTION_PERMISSION: accès refusé à la collection daily_cashes.');
        e.original = error;
        throw e;
      }
      throw error;
    }
  },

  // Récupérer la caisse du jour (avec support optionnel du filtre employé)
  async getTodayCash(employeeId = null) {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // IMPORTANT: Chercher la DERNIÈRE caisse (la plus récente) pour aujourd'hui
      let filter = `date >= "${today}" && date < "${ new Date(today).toISOString().split('T')[0].split('-').map((x, i, a) => i === 2 ? parseInt(x) + 1 : x).join('-')}"`;
      
      // Ajouter le filtre employé si spécifié
      if (employeeId) {
        filter += ` && employee = "${employeeId}"`;
      }
      
      const cashes = await pb.collection('daily_cashes').getFullList({
        filter: filter,
        sort: '-created',  // Ordre décroissant: la plus récente d'abord
      });

      // Retourner la première (plus récente) ou créer si aucune n'existe
      if (cashes.length > 0) {
        console.log(`📊 Caisse trouvée: ${cashes[0].id}, isClosed: ${cashes[0].isClosed}`);
        return cashes[0];
      }

      // Aucune caisse n'existe pour aujourd'hui, en créer une
      console.log('🔓 Aucune caisse trouvée, création d\'une nouvelle...');
      return await this.openCash(0, employeeId);
    } catch (error) {
      // Si l'appel est interdit par les permissions PocketBase, renvoyer une erreur plus explicite
      const msg = error?.message || String(error);
      if (msg.includes('Only superusers') || msg.includes('Forbidden') || (error?.status === 403)) {
        const e = new Error('FORBIDDEN_COLLECTION_PERMISSION: accès refusé à la collection daily_cashes. Vérifiez les permissions dans PocketBase.');
        e.original = error;
        throw e;
      }
      throw error;
    }
  },

  // Récupérer une caisse spécifique
  async getCash(id) {
    try {
      return await pb.collection('daily_cashes').getOne(id);
    } catch (error) {
      throw error;
    }
  },

  // Mettre à jour le solde initial d'une caisse
  async updateCashBalance(id, newBalance) {
    try {
      const cash = await pb.collection('daily_cashes').update(id, {
        opening_balance: newBalance,
        closing_balance: newBalance,
      });
      console.log(`✅ Caisse ${id} mise à jour - Nouveau solde: ${newBalance}`);
      return cash;
    } catch (error) {
      console.error('❌ Erreur mise à jour caisse:', error);
      throw error;
    }
  },

  // Fermer une caisse
  async closeCash(id, closingBalance) {
    try {
      const cash = await pb.collection('daily_cashes').update(id, {
        closing_balance: closingBalance,
        isClosed: true,
      });
      return cash;
    } catch (error) {
      throw error;
    }
  },

  // Mettre à jour le solde de clôture
  async updateClosingBalance(id, totalIn, totalOut) {
    try {
      const cash = await this.getCash(id);
      const closingBalance = cash.opening_balance + totalIn - totalOut;

      const updated = await pb.collection('daily_cashes').update(id, {
        closing_balance: closingBalance,
      });
      return updated;
    } catch (error) {
      throw error;
    }
  },

  // Récupérer l'historique des caisses
  async getCashHistory(filters = {}) {
    try {
      let queryFilter = '';

      if (filters.startDate && filters.endDate) {
        // Plage de dates: comparer directement les dates YYYY-MM-DD
        // PocketBase comparera correctement même avec timestamps
        queryFilter = `date >= "${filters.startDate}" && date < "${new Date(filters.endDate).toISOString().split('T')[0].split('-').map((x, i, a) => i === 2 ? parseInt(x) + 1 : x).join('-')}"`;
      } else if (filters.date) {
        // Date unique: comparer avec la plage du jour entier
        const nextDay = new Date(filters.date + 'T00:00:00Z');
        nextDay.setDate(nextDay.getDate() + 1);
        const nextDayStr = nextDay.toISOString().split('T')[0];
        queryFilter = `date >= "${filters.date}" && date < "${nextDayStr}"`;
      }

      // Ajouter le filtre employé si spécifié
      if (filters.employeeId && filters.employeeId.trim() !== '') {
        queryFilter += queryFilter ? ` && employee = "${filters.employeeId}"` : `employee = "${filters.employeeId}"`;
      }

      console.log('📊 getCashHistory - Filtre complet:', queryFilter || 'AUCUN');
      console.log('📊 getCashHistory - Employé ID:', filters.employeeId || 'AUCUN');
      console.log('📊 getCashHistory - Date:', filters.date || 'AUCUNE');

      const cashes = await pb.collection('daily_cashes').getFullList({
        filter: queryFilter || undefined,
        sort: '-date,-created',
        expand: 'employee',
      });

      console.log(`📊 getCashHistory - ${cashes.length} caisse(s) trouvée(s)`);
      cashes.forEach((cash, idx) => {
        console.log(`  ${idx + 1}. ID: ${cash.id}, Date: ${cash.date}, Opening: ${cash.opening_balance || 'VIDE'}, Employé: ${cash.expand?.employee?.name || 'N/A'} (ID: ${cash.employee || 'AUCUN'})`);
      });

      return cashes;
    } catch (error) {
      console.error('❌ Erreur getCashHistory:', error.message);
      throw error;
    }
  },
};
