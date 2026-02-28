import pb from './pocketbase';

/**
 * Service pour surveiller la caisse en temps réel via WebSocket
 * Beaucoup plus efficace que le polling!
 * 
 * Cette surveillance détecte automatiquement quand la caisse est fermée
 * et déclenche un callback pour déconnecter l'employé en temps réel
 */
export const caisseMonitoringService = {
  unsubscribeFunc: null,
  currentCaisseId: null,
  isMonitoring: false,

  /**
   * Écouter les changements de caisse en temps réel
   * @param {string} caisseId - L'ID de la caisse à surveiller
   * @param {function} onCaisseClosed - Callback quand caisse est fermée
   */
  watchCaisse(caisseId, onCaisseClosed) {
    // Si on surveille déjà, arrêter d'abord
    if (this.isMonitoring) {
      console.log('⚠️ Surveillance déjà active, arrêt de l\'ancienne');
      this.unwatchCaisse();
    }

    console.log('🔴 caisseMonitoringService: Subscribe à', caisseId);
    this.currentCaisseId = caisseId;
    this.isMonitoring = true;

    try {
      // S'abonner aux changements de cette caisse
      this.unsubscribeFunc = pb.collection('daily_cashes').subscribe(
        caisseId,
        (data) => {
          console.log('📡 [REAL-TIME] Changement détecté sur la caisse');
          console.log('   Record:', {
            id: data.record?.id,
            isClosed: data.record?.isClosed,
            closed_at: data.record?.closed_at,
            created_at: data.record?.created_at
          });

          // Si la caisse est fermée
          if (data.record?.isClosed === true) {
            console.error('🚨 🚨 🚨 CAISSE FERMÉE DÉTECTÉE EN TEMPS RÉEL! 🚨 🚨 🚨');
            console.error('   Employé doit être déconnecté IMMÉDIATEMENT');
            
            if (onCaisseClosed) {
              try {
                onCaisseClosed(data.record);
              } catch (err) {
                console.error('❌ Erreur dans le callback onCaisseClosed:', err);
              }
            }
          }
        },
        (error) => {
          console.error('❌ Erreur subscription caisse:', error);
          this.isMonitoring = false;
        }
      );
    } catch (err) {
      console.error('❌ Erreur lors de la setup de la surveillance:', err);
      this.isMonitoring = false;
      throw err;
    }
  },

  /**
   * Arrêter d'écouter
   */
  unwatchCaisse() {
    if (this.unsubscribeFunc) {
      console.log('🔴 caisseMonitoringService: Unsubscribe de', this.currentCaisseId);
      try {
        this.unsubscribeFunc();
      } catch (err) {
        console.error('⚠️ Erreur lors du unsubscribe:', err);
      }
      this.unsubscribeFunc = null;
      this.currentCaisseId = null;
      this.isMonitoring = false;
    } else {
      console.log('⚠️ Aucune surveillance active à arrêter');
    }
  },

  /**
   * Vérifier l'état de surveillance
   */
  isWatching() {
    return this.isMonitoring;
  },

  /**
   * Obtenir l'ID de la caisse en surveillance
   */
  getWatchedCaisseId() {
    return this.currentCaisseId;
  }
};
