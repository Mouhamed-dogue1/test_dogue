import pb from './pocketbase';

// Service pour gérer les moyens de paiement
export const paymentMethodService = {
  // Dédupliquer les moyens de paiement
  _deduplicateMethods(methods) {
    const uniqueMethods = [];
    const seen = new Set();
    for (const method of methods) {
      const key = method.name.toLowerCase().trim();
      if (!seen.has(key)) {
        seen.add(key);
        uniqueMethods.push(method);
      }
    }
    return uniqueMethods;
  },

  // Récupérer tous les moyens de paiement
  async getAllMethods() {
    try {
      const methods = await pb.collection('payment_methods').getFullList({
        sort: 'name',
      });
      console.log('✅ Moyens de paiement récupérés:', methods.length, 'méthodes');
      return this._deduplicateMethods(methods);
    } catch (error) {
      const msg = error?.message || String(error);
      if (msg.includes('Only superusers') || msg.includes('Forbidden') || (error?.status === 403)) {
        const e = new Error('FORBIDDEN_COLLECTION_PERMISSION: accès refusé à la collection payment_methods. Vérifiez les permissions dans PocketBase.');
        e.original = error;
        throw e;
      }
      console.error('❌ Erreur récupération moyens de paiement:', error);
      throw error;
    }
  },

  // Récupérer les moyens pour encaissement
  async getIncomePaymentMethods() {
    try {
      const methods = await pb.collection('payment_methods').getFullList({
        filter: 'type = "both"',
        sort: 'name',
      });
      return this._deduplicateMethods(methods);
    } catch (error) {
      const msg = error?.message || String(error);
      if (msg.includes('Only superusers') || msg.includes('Forbidden') || (error?.status === 403)) {
        const e = new Error('FORBIDDEN_COLLECTION_PERMISSION: accès refusé à la collection payment_methods. Vérifiez les permissions dans PocketBase.');
        e.original = error;
        throw e;
      }
      throw error;
    }
  },

  // Récupérer les moyens pour décaissement
  async getOutcomePaymentMethods() {
    try {
      const methods = await pb.collection('payment_methods').getFullList({
        sort: 'name',
      });
      return this._deduplicateMethods(methods);
    } catch (error) {
      const msg = error?.message || String(error);
      if (msg.includes('Only superusers') || msg.includes('Forbidden') || (error?.status === 403)) {
        const e = new Error('FORBIDDEN_COLLECTION_PERMISSION: accès refusé à la collection payment_methods. Vérifiez les permissions dans PocketBase.');
        e.original = error;
        throw e;
      }
      throw error;
    }
  },

  // Initialiser les moyens de paiement (une seule fois)
  async initializePaymentMethods() {
    try {
      const existingMethods = await pb.collection('payment_methods').getFullList();
      console.log('💳 Moyens de paiement existants:', existingMethods.length);
      
      if (existingMethods.length > 0) {
        console.log('✅ Moyens de paiement déjà initialisés');
        return existingMethods;
      }

      console.log('🔄 Création des moyens de paiement...');
      const methods = [
        // Cash
        { name: 'Cash', type: 'both' },
        { name: 'Cash Garage', type: 'both' },
        { name: 'Cash Sodefitex', type: 'both' },
        
        // Orange Money
        { name: 'Orange Money', type: 'both' },
        { name: 'Orange Money Garage', type: 'both' },
        { name: 'Orange Money Sodefitex', type: 'both' },
        
        // Wave
        { name: 'Wave', type: 'both' },
        { name: 'Wave Garage', type: 'both' },
        { name: 'Wave Sodefitex', type: 'both' },
        
        // Kpay
        { name: 'Kpay', type: 'both' },
        { name: 'Kpay Garage', type: 'both' },
        { name: 'Kpay Sodefitex', type: 'both' },
        
        // Yas
        { name: 'Yas', type: 'both' },
        { name: 'Yas Garage', type: 'both' },
        { name: 'Yas Sodefitex', type: 'both' },
        
        // Point Touch
        { name: 'Point Touch', type: 'both' },
        { name: 'Point Touch Garage', type: 'both' },
        { name: 'Point Touch Sodefitex', type: 'both' },
        
        // International
        { name: 'Western Union', type: 'both' },
        { name: 'Ria', type: 'both' },
        { name: 'MoneyGram', type: 'both' },
      ];

      let createdCount = 0;
      for (const method of methods) {
        try {
          await pb.collection('payment_methods').create(method);
          createdCount++;
          console.log(`✓ Créé: ${method.name}`);
        } catch (error) {
          // Si déjà existe, continue
          if (error?.status === 400 && error?.response?.data?.name?.code === 'unique') {
            console.log(`~ Existe déjà: ${method.name}`);
          } else {
            console.warn(`✗ Erreur création ${method.name}:`, error.message);
          }
        }
      }

      console.log(`✅ ${createdCount} nouveaux moyens de paiement créés`);
      return methods;
    } catch (error) {
      console.error('❌ Erreur initialisation moyens de paiement:', error);
      throw error;
    }
  },
};
