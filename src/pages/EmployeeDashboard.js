import React, { useState, useEffect, useCallback } from 'react';
import { Header } from '../components/Header';
import { StatCard } from '../components/StatCard';
import { OperationForm } from '../components/OperationForm';
import { EmployeeOperationsTable } from '../components/EmployeeOperationsTable';
import { PaymentMethodsCard } from '../components/PaymentMethodsCard';
import { OpeningBalanceForm } from '../components/OpeningBalanceForm';
import { SessionExpiringWarning, SessionIndicator } from '../components/SessionWarning';
import { operationsService } from '../services/operationsService';
import { dailyCashService } from '../services/dailyCashService';
import { paymentMethodService } from '../services/paymentMethodService';
import { exportToExcel, exportToPDF, exportSummaryToPDF } from '../utils/exportUtils';
import { useAuth } from '../hooks/useAuth';
import { useSessionTimeout } from '../hooks/useSessionTimeout';
import '../styles/EmployeeDashboard.css';

export const EmployeeDashboard = () => {
  console.log('🚀 EmployeeDashboard RENDU!');
  
  const { user, logout } = useAuth();
  const [dailyCash, setDailyCash] = useState(null);
  const [operations, setOperations] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUpdatingBalance, setIsUpdatingBalance] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [totals, setTotals] = useState({ totalIn: 0, totalOut: 0 });
  const [byPaymentMethod, setByPaymentMethod] = useState({});
  const [balanceSet, setBalanceSet] = useState(false);

  // État pour la session et avertissements
  const [showSessionWarning, setShowSessionWarning] = useState(false);
  const [sessionWarningInfo, setSessionWarningInfo] = useState(null);
  const [sessionInfo, setSessionInfo] = useState(null);

  // Hook de gestion de session (12 heures)
  const { sessionManager } = useSessionTimeout(() => {
    console.log('🔐 Session expirée - Déconnexion forcée');
    logout();
  });

  // Configuration du rafraîchissement automatique
  const AUTO_REFRESH_INTERVAL = 12 * 60 * 60 * 1000; // 12 heures en production

  // LOG pour déboguer
  console.log('📊 Dashboard state:', {
    balanceSet,
    dailyCashExists: !!dailyCash,
    dailyCashId: dailyCash?.id,
    dailyCashOpening: dailyCash?.opening_balance,
    dailyCashClosed: dailyCash?.isClosed,
    shouldShowForm: !balanceSet && dailyCash && !dailyCash.isClosed,
    condition1_notBalanceSet: !balanceSet,
    condition2_dailyCashExists: !!dailyCash,
    condition3_notClosed: !dailyCash?.isClosed
  });

  // Écouter les avertissements de session expirante
  useEffect(() => {
    const handleSessionWarning = (event) => {
      const { minutesRemaining, expiryTime } = event.detail;
      setSessionWarningInfo({ minutesRemaining, expiryTime });
      setShowSessionWarning(true);
      console.warn('⚠️ Avertissement de session:', event.detail);
    };

    window.addEventListener('sessionExpiringWarning', handleSessionWarning);
    return () => window.removeEventListener('sessionExpiringWarning', handleSessionWarning);
  }, []);

  // Mettre à jour l'indicateur de session toutes les 10 secondes
  useEffect(() => {
    const interval = setInterval(() => {
      setSessionInfo(sessionManager.getSessionInfo());
    }, 10000);

    return () => clearInterval(interval);
  }, [sessionManager]);

  // Fonction réutilisable pour recharger les données (1 minute pour les tests, 12 heures en production)
  const reloadData = useCallback(async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const ops = await operationsService.getAllOperations({ 
        date: today,
        employee: user.id 
      });
      setOperations(ops);

      const calc = operationsService.calculateTotals(ops);
      setTotals(calc);

      const byMethod = operationsService.calculateByPaymentMethod(ops);
      setByPaymentMethod(byMethod);

      // Récupérer la caisse mise à jour
      const cash = await dailyCashService.getTodaysCashIfExists(today, user.id);
      if (cash) {
        setDailyCash(cash);
        if (cash.opening_balance > 0) {
          setBalanceSet(true);
        }
      }
    } catch (err) {
      console.error('Erreur rechargement:', err);
    }
  }, [user?.id]);

  // Rafraîchissement automatique des données (1 minute pour les tests, 12 heures en production)
  useEffect(() => {
    console.log(`⏰ Configuration du rafraîchissement automatique: ${AUTO_REFRESH_INTERVAL / 1000 / 60} minute(s)`);
    
    // Charger les données immédiatement au montage
    console.log('🔄 Chargement initial des données...');
    reloadData();

    // Puis configurer l'intervalle de rafraîchissement
    const interval = setInterval(() => {
      console.log('🔄 Rafraîchissement automatique des données... (Intervalle)');
      reloadData();
    }, AUTO_REFRESH_INTERVAL);

    return () => {
      clearInterval(interval);
    };
  }, [user?.id, reloadData, AUTO_REFRESH_INTERVAL]);

  // Charger les données au montage du composant
  useEffect(() => {
    const loadData = async () => {
      try {
        // Récupérer la caisse du jour
        console.log('%c📊 Récupération caisse...', 'color: blue; font-weight: bold;');
        const today = new Date().toISOString().split('T')[0];
        console.log('📅 Date du jour:', today);
        
        // Vérifier si une caisse existe pour aujourd'hui ET cet employé
        let cash = await dailyCashService.getTodaysCashIfExists(today, user.id);
        
        if (!cash) {
          console.log('%c⚠️ Aucune caisse trouvée, création...', 'color: orange; font-weight: bold;');
          try {
            // Créer une caisse avec opening_balance = 0 (à être rempli par l'utilisateur)
            cash = await dailyCashService.openCash(0, user.id);
            console.log('%c✅ Nouvelle caisse créée!', 'color: green; font-weight: bold;');
            console.log('  ID:', cash?.id);
            console.log('  Date:', cash?.date);
            console.log('  opening_balance:', cash?.opening_balance);
          } catch (createErr) {
            console.error('%c❌ ERREUR lors de la création de caisse:', 'color: red; font-weight: bold;', createErr);
            throw createErr;
          }
        } else {
          console.log('%c✅ Caisse existante trouvée', 'color: green; font-weight: bold;');
          // Si la caisse existe et a un solde initial > 0, on considère que le solde est défini
          if (cash.opening_balance > 0) {
            setBalanceSet(true);
          }
        }

        if (!cash) {
          console.error('%c❌ CRITIQUE: cash est NULL après création!', 'color: red; font-weight: bold;');
          throw new Error('Impossible de créer ou récupérer la caisse');
        }

        console.log('%c📊 État final de la caisse:', 'color: cyan; font-weight: bold;');
        console.log('  ID:', cash.id);
        console.log('  opening_balance:', cash.opening_balance);
        console.log('  isClosed:', cash.isClosed);
        setDailyCash(cash);

        const ops = await operationsService.getAllOperations({ 
          date: today,
          employee: user.id 
        });
        console.log(`📊 ${ops.length} opération(s) chargée(s)`);
        console.log('🔍 Détails des opérations:', ops);
        setOperations(ops);

        const calc = operationsService.calculateTotals(ops);
        console.log('📈 Totaux calculés:', calc);
        setTotals(calc);

        const byMethod = operationsService.calculateByPaymentMethod(ops);
        console.log('🎯 byPaymentMethod:', byMethod);
        setByPaymentMethod(byMethod);

        // Initialiser les moyens de paiement d'abord
        console.log('💳 Initialisation des moyens de paiement...');
        await paymentMethodService.initializePaymentMethods();

        // Puis les charger
        const methods = await paymentMethodService.getAllMethods();
        console.log('💳 Moyens de paiement chargés:', methods.length, methods);
        setPaymentMethods(methods);

        setIsLoading(false);
      } catch (err) {
        console.error('Erreur chargement:', err);
        setError('Erreur lors du chargement des données');
        setIsLoading(false);
      }
    };

    if (user?.id) {
      loadData();
    }
  }, [user?.id]);

  // Gérer la mise à jour du solde initial
  const handleOpeningBalanceSubmit = async (amount) => {
    setIsUpdatingBalance(true);
    setError(null);
    setSuccess(null);

    try {
      if (!dailyCash?.id) {
        throw new Error('Caisse non initialisée');
      }

      console.log('💰 Mise à jour solde initial:', amount);
      
      const updated = await dailyCashService.updateCashBalance(dailyCash.id, amount);
      
      setDailyCash(updated);
      setBalanceSet(true);
      setSuccess(`✅ Solde initial défini: ${amount.toLocaleString('fr-FR')} FCFA`);

      // Recharger les opérations pour recalculer les totaux
      await reloadData();

      setTimeout(() => setSuccess(null), 2500);
    } catch (err) {
      console.error('❌ Erreur mise à jour solde:', err);
      setError(`❌ Erreur: ${err.message}`);
      setTimeout(() => setError(null), 4000);
    } finally {
      setIsUpdatingBalance(false);
    }
  };

  // Prolonger la session (réinitialiser le timer)
  const handleContinueSession = () => {
    sessionManager.extendSession();
    setShowSessionWarning(false);
    setSessionWarningInfo(null);
    console.log('✅ Session prolongée de 12 heures');
  };

  // Déconnexion manuelle
  const handleManualLogout = () => {
    sessionManager.terminateSession();
    setShowSessionWarning(false);
    logout();
  };

  // Gérer les opérations
  const handleOperationSubmit = async (formData) => {
    if (dailyCash?.isClosed) {
      console.warn('⛔ Opération bloquée: caisse fermée');
      setError('❌ La caisse est fermée. Aucune opération ne peut être effectuée.');
      setTimeout(() => setError(null), 3000);
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      // Vérifier que daily_cash existe
      if (!dailyCash?.id) {
        throw new Error('Caisse non initialisée. Veuillez rafraîchir la page.');
      }

      console.log('📝 Création opération:', formData);
      await operationsService.createOperation({
        ...formData,
        type: formData.type,
        employee: user.id,
        daily_cash: dailyCash.id,
      });

      console.log('✅ Opération créée avec succès');
      setSuccess(`✅ ${formData.type === 'in' ? 'Encaissement' : 'Décaissement'} validé avec succès !`);

      // Recharger les données
      await reloadData();

      // Effacer le message après 2.75 secondes
      setTimeout(() => setSuccess(null), 2750);
    } catch (err) {
      console.error('❌ Erreur création:', err);
      setError(`❌ Erreur: ${err.message}`);
      // Effacer l'erreur après 4 secondes
      setTimeout(() => setError(null), 4000);
    } finally {
      setIsSubmitting(false);
    }
  };

    const handleExportExcelEmployee = () => {
      try {
        const date = new Date().toISOString().split('T')[0];
        const filename = `operations-${user?.id || 'employee'}-${date}.xlsx`;
        exportToExcel(operations, filename);
      } catch (error) {
        alert('Erreur lors de l\'export Excel: ' + error.message);
      }
    };

    const handleExportPDFEmployee = () => {
      try {
        const date = new Date().toISOString().split('T')[0];
        const filename = `operations-${user?.id || 'employee'}-${date}.pdf`;
        const title = `Rapport des opérations - ${new Date().toLocaleDateString('fr-FR')}`;
        exportToPDF(operations, title, filename);
      } catch (error) {
        alert('Erreur lors de l\'export PDF: ' + error.message);
      }
    };

    const handleExportSummaryPDFEmployee = () => {
      try {
        const date = new Date().toISOString().split('T')[0];
        const filename = `resume-caisse-${user?.id || 'employee'}-${date}.pdf`;
        exportSummaryToPDF(totals, byPaymentMethod, filename);
      } catch (error) {
        alert('Erreur lors de l\'export du résumé PDF: ' + error.message);
      }
    };

    // Forcer l'actualisation des données MAINTENANT
    const handleManualRefresh = async () => {
      console.log('🔄 ACTUALISATION MANUELLE FORCÉE!');
      setIsLoading(true);
      try {
        await reloadData();
        setSuccess('✅ Données actualisées avec succès!');
        setTimeout(() => setSuccess(null), 2000);
      } catch (err) {
        console.error('Erreur actualisation:', err);
        setError('❌ Erreur lors de l\'actualisation');
        setTimeout(() => setError(null), 3000);
      } finally {
        setIsLoading(false);
      }
    };

    // Forcer le rechargement complet de la page
    const handleForcePageReload = () => {
      console.log('🔄 RECHARGEMENT COMPLET DE LA PAGE!');
      window.location.reload();
    };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-700 font-semibold">Chargement...</p>
        </div>
      </div>
    );
  }

  const balance = (dailyCash?.opening_balance || 0) + totals.totalIn - totals.totalOut;

  return (
    <div className="employee-dashboard-container min-h-screen w-full bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 relative overflow-hidden">
      {/* Éléments de fond animés */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-blue-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
      <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
      <div className="absolute -bottom-8 left-20 w-96 h-96 bg-cyan-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>

      <Header
        title="Dashboard Employé"
        subtitle={`Bienvenue ${user?.name} • ${new Date().toLocaleDateString('fr-FR')}`}
      />

      {/* Boutons d'actualisation forcée */}
      <div className="flex justify-center gap-4 my-6 relative z-20">
        <button
          onClick={handleManualRefresh}
          disabled={isLoading}
          className="px-6 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-lg font-bold hover:from-blue-600 hover:to-cyan-600 transition-all duration-300 transform hover:scale-105 shadow-lg shadow-blue-500/50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {isLoading ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              Actualisation...
            </>
          ) : (
            <>
              🔄 Actualiser maintenant
            </>
          )}
        </button>
        
        <button
          onClick={handleForcePageReload}
          className="px-6 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-lg font-bold hover:from-orange-600 hover:to-red-600 transition-all duration-300 transform hover:scale-105 shadow-lg shadow-orange-500/50 flex items-center gap-2"
        >
          ⚡ Rechargement complet
        </button>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
        {/* Messages d'erreur et succès */}
        {error && (
          <div className="mb-6 employee-alert-error">
            <p className="font-semibold">{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-6 employee-alert-success">
            <p className="font-semibold">{success}</p>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {/* FORMULAIRE/AFFICHAGE SOLDE INITIAL - TOUJOURS VISIBLE */}
          {dailyCash && !dailyCash.isClosed && (
            <OpeningBalanceForm
              dailyCash={dailyCash}
              onSubmit={handleOpeningBalanceSubmit}
              isLoading={isUpdatingBalance}
            />
          )}

          {/* Solde du jour */}
          <div className="employee-stat-card-wrapper">
            <StatCard
              label="Solde du jour"
              value={balance.toLocaleString('fr-FR') + ' FCFA'}
              color="blue"
            />
          </div>

          {/* Encaissements */}
          <div className="employee-stat-card-wrapper" style={{animationDelay: '0.2s'}}>
            <StatCard
              label="Encaissements"
              value={totals.totalIn.toLocaleString('fr-FR') + ' FCFA'}
              color="green"
            />
          </div>

          {/* Décaissements */}
          <div className="employee-stat-card-wrapper" style={{animationDelay: '0.4s'}}>
            <StatCard
              label="Décaissements"
              value={totals.totalOut.toLocaleString('fr-FR') + ' FCFA'}
              color="red"
            />
          </div>
        </div>

        {/* Moyens de paiement */}
        <div className="mb-12">
          <PaymentMethodsCard byPaymentMethod={byPaymentMethod} />
        </div>

        {/* Caisse Status */}
        {dailyCash && (
          <div className={`employee-cash-status ${dailyCash.isClosed ? 'closed' : 'open'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold bg-gradient-to-r from-cyan-300 to-blue-300 bg-clip-text text-transparent">
                  État de la caisse:
                </p>
                <p className={`text-lg font-bold ${
                  dailyCash.isClosed ? 'text-gray-400' : 'text-blue-300'
                }`}>
                  {dailyCash.isClosed ? '🔒 Fermée' : '🔓 Ouverte'}
                </p>
                <p className="text-xs text-cyan-300/70 mt-1">
                  Solde initial: {dailyCash.opening_balance.toLocaleString('fr-FR')} FCFA
                </p>
              </div>
              {dailyCash.isClosed && (
                <div className="text-center p-4 bg-slate-800/50 rounded-lg shadow-sm border border-red-500/30">
                  <p className="text-xs text-red-300">⛔ Caisse fermée</p>
                  <p className="text-lg font-bold text-red-300">Aucune opération</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Main Content */}
        {!dailyCash?.isClosed ? (
          <div className="space-y-8">
            {/* Disposition côte à côte : Formulaires à gauche, Tableau à droite */}
            <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
              {/* Colonne gauche : Formulaires d'opération (fixe) */}
              <div className="xl:col-span-1 space-y-6">
                {/* Encaissement */}
                <div className={`employee-form-card employee-form-in ${!balanceSet ? 'opacity-50 pointer-events-none' : ''}`}>
                  <h3 className="text-lg font-bold text-white mb-5 flex items-center">
                    <span className="text-2xl mr-2">📥</span> Nouvel encaissement
                  </h3>
                  {!balanceSet && (
                    <div className="bg-yellow-500/20 border border-yellow-500/50 rounded p-3 mb-4 text-sm text-yellow-300">
                      ⏳ Veuillez d'abord définir le solde initial pour commencer
                    </div>
                  )}
                  <OperationForm
                    type="in"
                    onSubmit={handleOperationSubmit}
                    paymentMethods={paymentMethods.filter(m => m.type === 'both')}
                    isLoading={isSubmitting}
                    disabled={!balanceSet}
                  />
                </div>

                {/* Décaissement */}
                <div className={`employee-form-card employee-form-out ${!balanceSet ? 'opacity-50 pointer-events-none' : ''}`}>
                  <h3 className="text-lg font-bold text-white mb-5 flex items-center">
                    <span className="text-2xl mr-2">📤</span> Nouveau décaissement
                  </h3>
                  {!balanceSet && (
                    <div className="bg-yellow-500/20 border border-yellow-500/50 rounded p-3 mb-4 text-sm text-yellow-300">
                      ⏳ Veuillez d'abord définir le solde initial pour commencer
                    </div>
                  )}
                  <OperationForm
                    type="out"
                    onSubmit={handleOperationSubmit}
                    paymentMethods={paymentMethods}
                    isLoading={isSubmitting}
                    disabled={!balanceSet}
                  />
                </div>
              </div>

              {/* Colonne droite : Tableau des opérations (élargi) */}
              <div className="xl:col-span-3">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-white flex items-center">
                    <span className="text-3xl mr-3">📋</span> Historique des opérations
                  </h3>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-normal text-cyan-300/70 bg-slate-800/50 px-3 py-1 rounded-full">
                      {operations.length} opération{operations.length > 1 ? 's' : ''}
                    </span>
                    <div className="flex gap-3">
                      <button
                        onClick={handleExportExcelEmployee}
                        className="employee-button px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg hover:from-green-600 hover:to-emerald-600 transition-all duration-300 font-bold text-sm transform hover:scale-105 shadow-lg shadow-green-500/50 hover:shadow-green-500/75 flex items-center gap-2"
                      >
                        📊 Excel
                      </button>
                      <button
                        onClick={handleExportPDFEmployee}
                        className="employee-button px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-lg hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 font-bold text-sm transform hover:scale-105 shadow-lg shadow-blue-500/50 hover:shadow-blue-500/75 flex items-center gap-2"
                      >
                        📄 PDF
                      </button>
                      <button
                        onClick={handleExportSummaryPDFEmployee}
                        className="employee-button px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-lg hover:from-indigo-600 hover:to-purple-600 transition-all duration-300 font-bold text-sm transform hover:scale-105 shadow-lg shadow-indigo-500/50 hover:shadow-indigo-500/75 flex items-center gap-2"
                      >
                        📈 Résumé PDF
                      </button>
                    </div>
                  </div>
                </div>

                <EmployeeOperationsTable operations={operations} />
              </div>
            </div>
          </div>
        ) : (
          <div className="employee-closed-cash-message">
            <p className="text-4xl mb-4">🔒</p>
            <h2 className="text-2xl font-bold text-white mb-2">Caisse fermée</h2>
            <p className="text-cyan-300/70">
              La caisse est actuellement fermée. Aucune opération ne peut être enregistrée.
            </p>
            <p className="text-cyan-300/70 text-sm mt-4">
              Solde final: <span className="font-bold text-cyan-300">{balance.toLocaleString('fr-FR')} FCFA</span>
            </p>
          </div>
        )}

        {/* Résumé */}
        {!dailyCash?.isClosed && (
          <div className="employee-summary-card">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center">
              <span className="text-2xl mr-2">📊</span> Résumé du jour
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="employee-summary-item">
                <p className="text-sm text-blue-300 font-semibold">Solde initial</p>
                <p className="text-2xl font-bold text-blue-100">
                  {dailyCash?.opening_balance.toLocaleString('fr-FR')} FCFA
                </p>
              </div>
              <div className="employee-summary-item">
                <p className="text-sm text-green-300 font-semibold">Total encaissements</p>
                <p className="text-2xl font-bold text-green-100">
                  {totals.totalIn.toLocaleString('fr-FR')} FCFA
                </p>
              </div>
              <div className="employee-summary-item">
                <p className="text-sm text-cyan-300 font-semibold">Solde estimé</p>
                <p className="text-2xl font-bold text-cyan-100">
                  {balance.toLocaleString('fr-FR')} FCFA
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modal d'avertissement de session expirante */}
      <SessionExpiringWarning
        isVisible={showSessionWarning}
        minutesRemaining={sessionWarningInfo?.minutesRemaining}
        expiryTime={sessionWarningInfo?.expiryTime}
        onContinue={handleContinueSession}
        onLogout={handleManualLogout}
      />

      {/* Indicateur de session dans le coin supérieur droit */}
      {sessionInfo && (
        <div className="fixed top-4 right-4 z-40">
          <SessionIndicator isVisible={sessionInfo?.percentageUsed > 80} sessionInfo={sessionInfo} />
        </div>
      )}
    </div>
  );
};

export default EmployeeDashboard;
