import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Header } from '../components/Header';
import { OperationsTable } from '../components/OperationsTable';
import { PaymentMethodsCard } from '../components/PaymentMethodsCard';
import { SessionExpiringWarning, SessionIndicator } from '../components/SessionWarning';
import { operationsService } from '../services/operationsService';
import { dailyCashService } from '../services/dailyCashService';
import { paymentMethodService } from '../services/paymentMethodService';
import { usersService } from '../services/usersService';
import { exportToExcel, exportToPDF } from '../utils/exportUtils';
import { useAuth } from '../hooks/useAuth';
import { useSessionTimeout } from '../hooks/useSessionTimeout';
import '../styles/AdminDashboard.css';
export const AdminDashboard = () => {
  const { logout } = useAuth();
  const [dailyCash, setDailyCash] = useState(null);
  // eslint-disable-next-line no-unused-vars
  const [dailyCashes, setDailyCashes] = useState([]);
  const [operations, setOperations] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [employeeNameMap, setEmployeeNameMap] = useState({}); // 🆕 Map ID -> Name
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totals, setTotals] = useState({ totalIn: 0, totalOut: 0 });
  const [byPaymentMethod, setByPaymentMethod] = useState({});
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [isAutoRefresh, setIsAutoRefresh] = useState(true);
  const [openingBalance, setOpeningBalance] = useState(0);
  // eslint-disable-next-line no-unused-vars
  const [groupByMode, setGroupByMode] = useState('payment');
  const lastFilterChangeRef = useRef(null); // 🔥 CRITIQUE: Tracker le dernier changement de filtre
  // État pour la session et avertissements
  const [showSessionWarning, setShowSessionWarning] = useState(false);
  const [sessionWarningInfo, setSessionWarningInfo] = useState(null);
  const [sessionInfo, setSessionInfo] = useState(null);
  // Hook de gestion de session (12 heures)
  const { sessionManager } = useSessionTimeout(() => {
    console.log('🔐 Session expirée - Déconnexion forcée');
    logout();
  });
  const [filters, setFilters] = useState({
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    employee: '',
    paymentMethod: '',
  });
  // Configuration du rafraîchissement automatique
  const AUTO_REFRESH_INTERVAL = 30 * 1000; // 30 secondes pour la synchronisation en temps réel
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
  // Rafraîchissement automatique des données (1 minute pour les tests, 12 heures en production)
  const loadData = useCallback(async () => {
    // Ajouter loadData à un effet séparé pour éviter les dépendances circulaires
    console.log('📊 Chargement des données...');
    try {
      // 1. CHARGER LES EMPLOYÉS EN PREMIER (critique!)
      let emps = [];
      try {
        emps = await usersService.getAllEmployees();
        console.log('✅ Employés chargés avec succès:', emps.length);
        if (emps.length === 0) {
          console.warn('⚠️ ATTENTION: Aucun employé trouvé! Vérifiez la collection users en PocketBase.');
        } else {
          console.log('📋 Employés:', emps.map(e => `${e.name} (ID: ${e.id}, role: ${e.role})`).join(' | '));
        }
      } catch (err) {
        console.error('❌ Erreur chargement employés:', err);
      }
      setEmployees(emps);
      
      // 🆕 Charger le map ID -> Name pour les employés
      try {
        const nameMap = await usersService.getEmployeeNameMap();
        setEmployeeNameMap(nameMap);
      } catch (err) {
        console.error('❌ Erreur chargement employee name map:', err);
      }
      
      // 2. Charger les moyens de paiement aussi rapidement
      let methods = [];
      try {
        methods = await paymentMethodService.getAllMethods();
        console.log('✅ Moyens chargés:', methods.length);
      } catch (err) {
        console.error('❌ Erreur chargement moyens:', err);
      }
      setPaymentMethods(methods);
      // 3. Récupérer la caisse du jour (selon l'employé si filtré)
      let cashesQuery = {
        date: filters.date,
      };
      // Ajouter le filtre employé SEULEMENT si la valeur n'est pas vide
      if (filters.employee && filters.employee.trim() !== '') {
        cashesQuery.employeeId = filters.employee;
        console.log('🔍 Filtre employé appliqué:', filters.employee);
      }
      let cashes = [];
      try {
        cashes = await dailyCashService.getCashHistory(cashesQuery);
        console.log('✅ Caisses trouvées:', cashes.length, 'pour date:', filters.date, 'employé:', filters.employee || 'Tous');
      } catch (err) {
        console.error('❌ Erreur chargement caisses:', err);
      }
      // Définir la caisse du jour (première caisse trouvée) et le solde initial
      let cash = null;
      if (cashes.length > 0) {
        // Si un employé est filtré, chercher la caisse qui correspond à cet employé
        if (filters.employee && filters.employee.trim() !== '') {
          cash = cashes.find(c => c.employee === filters.employee);
          if (cash) {
            console.log('✅ Caisse trouvée pour employé:', filters.employee, 'date:', filters.date);
          } else {
            console.log('⚠️ Aucune caisse trouvée pour employé:', filters.employee, 'date:', filters.date);
            cash = null;  // ← Ne pas créer de caisse en admin (seulement récupérer)
          }
        } else {
          // Pas de filtre employé, prendre la première caisse
          cash = cashes[0];
          console.log('✅ Caisse trouvée (sans filtre employé) pour date:', filters.date);
        }
      } else {
        // Aucune caisse pour cette date/employé
        console.log('⚠️ Aucune caisse trouvée pour date:', filters.date, 'employé:', filters.employee || 'Tous');
        cash = null;  // ← Pas de création automatique en admin
      }
      // 🔥 CRITIQUE: Utiliser null au lieu de 0 pour distinguer "pas de caisse" de "solde = 0"
      let initialBalance = cash ? cash.opening_balance : null;
      console.log('💰 Caisse récupérée/créée:', {
        id: cash?.id,
        date: cash?.date,
        opening_balance: cash?.opening_balance,
        employee: cash?.employee,
        employeeFilter: filters.employee
      });
      console.log('💰 Solde initial:', initialBalance, 'FCFA', 'Employé:', filters.employee && filters.employee.trim() !== '' ? filters.employee : 'Tous');
      setDailyCash(cash);
      setOpeningBalance(initialBalance);
      setDailyCashes(cashes.length > 0 ? cashes : [cash]);
      // 5. Récupérer les opérations avec les filtres
      let ops = [];
      try {
        ops = await operationsService.getAllOperations(filters);
        console.log('✅ Opérations chargées:', ops.length, 'avec filtres:', JSON.stringify(filters));
      } catch (err) {
        console.error('❌ Erreur chargement opérations:', err);
      }
      setOperations(ops);
      // 6. Calculer les totaux
      const calc = operationsService.calculateTotals(ops);
      console.log('📊 Totaux calculés:', calc);
      setTotals(calc);
      const byMethod = operationsService.calculateByPaymentMethod(ops);
      setByPaymentMethod(byMethod);
      // 7. Initialiser les moyens de paiement
      try {
        await paymentMethodService.initializePaymentMethods();
      } catch (err) {
        console.error('❌ Erreur initialisation moyens:', err);
      }

      setLastRefresh(new Date());
    } catch (err) {
      console.error('❌ Erreur générale dans loadData:', err);
    } finally {
      setIsLoading(false);
    }
  }, [filters]);
  // Configuration du rafraîchissement automatique (30 secondes pour la synchronisation en temps réel)
  useEffect(() => {
    console.log(`⏰ Configuration du rafraîchissement automatique: ${AUTO_REFRESH_INTERVAL / 1000} secondes (temps réel)`);
    
    // Charger les données immédiatement au montage
    loadData();

    // Puis configurer l'intervalle de rafraîchissement
    const interval = setInterval(() => {
      console.log('🔄 Rafraîchissement automatique des données...');
      loadData();
    }, AUTO_REFRESH_INTERVAL);

    return () => {
      clearInterval(interval);
    };
  }, [AUTO_REFRESH_INTERVAL, loadData]);
  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
    // 🔥 CRITIQUE: Enregistrer le moment du changement pour éviter les race conditions
    lastFilterChangeRef.current = Date.now();
    setIsAutoRefresh(false); // Désactiver temporairement pour que loadData() se termine
    
    // 🔄 AUTO-RÉACTIVATION: Réactiver la synchronisation après 2 secondes
    setTimeout(() => {
      setIsAutoRefresh(true);
      console.log('✅ Synchronisation réactivée automatiquement après changement de filtre');
    }, 2000);
  };
  const handleRefresh = async () => {
    await loadData();
  };
  const handleContinueSession = () => {
    sessionManager.extendSession();
    setShowSessionWarning(false);
    setSessionWarningInfo(null);
    console.log('✅ Session prolongée de 12 heures');
  };
  const handleManualLogout = () => {
    sessionManager.terminateSession();
    setShowSessionWarning(false);
    logout();
  };
  const handleExportExcel = () => {
    try {
      const filename = `operations-${filters.startDate}_to_${filters.endDate}.xlsx`;
      exportToExcel(operations, filename, employeeNameMap);
    } catch (error) {
      alert('Erreur lors de l\'export Excel: ' + error.message);
    }
  };
  const handleExportOperationsPDF = () => {
    try {
      const filename = `operations-${filters.startDate}_to_${filters.endDate}.pdf`;
      const title = 'Tableau des opérations';
      exportToPDF(operations, title, filename, employeeNameMap);
    } catch (error) {
      alert('Erreur lors de l\'export PDF des opérations: ' + error.message);
    }
  };
  const handleExportSummaryPDF = () => {
    try {
      const filename = `operations-full-${filters.startDate}_to_${filters.endDate}.pdf`;
      // Export complet des opérations (comme l'Excel)
      exportToPDF(operations, 'Tableau des opérations', filename, employeeNameMap);
    } catch (error) {
      alert('Erreur lors de l\'export PDF complet: ' + error.message);
    }
  };
  const handleManualRefresh = async () => {
    console.log('🔄 ACTUALISATION MANUELLE FORCÉE (ADMIN)!');
    setIsLoading(true);
    try {
      await loadData();
      alert('✅ Données actualisées avec succès!');
    } catch (err) {
      console.error('Erreur actualisation:', err);
      alert('❌ Erreur lors de l\'actualisation');
    } finally {
      setIsLoading(false);
    }
  };
  // Forcer le rechargement complet de la page
  const handleForcePageReload = () => {
    console.log('🔄 RECHARGEMENT COMPLET DE LA PAGE (ADMIN)!');
    window.location.reload();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  // 🔥 CRITIQUE: closingBalance ne peut se calculer QUE si une caisse existe
  const closingBalance = dailyCash ? dailyCash.opening_balance + totals.totalIn - totals.totalOut : null;
  return (
    <div className="admin-dashboard-container min-h-screen w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 relative overflow-hidden">
      {/* Éléments de fond animés */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-purple-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
      <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
      <div className="absolute -bottom-8 left-20 w-96 h-96 bg-pink-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
      
      <Header
        title="Tableau de bord Admin"
        subtitle={`Date: ${new Date().toLocaleDateString('fr-FR')}`}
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
        {/* Barre de synchronisation responsive */}
        <div className="mb-6 sm:mb-8 admin-sync-bar">
          <div className="bg-gradient-to-r from-cyan-500/10 via-purple-500/10 to-pink-500/10 border border-purple-500/30 rounded-lg sm:rounded-2xl p-4 sm:p-6 backdrop-blur-md shadow-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className={`h-3 sm:h-4 w-3 sm:w-4 rounded-full ${isAutoRefresh ? 'bg-green-500 animate-pulse shadow-lg shadow-green-500' : 'bg-gray-400'}`}></div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-base font-bold bg-gradient-to-r from-cyan-300 to-purple-300 bg-clip-text text-transparent truncate">
                    {isAutoRefresh ? '🔄 Synchronisation active' : '⏸️ Synchronisation pause'}
                  </p>
                  <p className="text-xs text-purple-300/70">
                    Mis à jour: {lastRefresh.toLocaleTimeString('fr-FR')}
                  </p>
                </div>
              </div>
              <div className="flex gap-2 sm:gap-3 flex-wrap">
                <button
                  onClick={() => setIsAutoRefresh(!isAutoRefresh)}
                  className={`admin-button px-3 sm:px-6 py-2 sm:py-3 rounded-lg sm:rounded-xl font-bold text-xs sm:text-sm transition-all duration-300 transform hover:scale-105 ${isAutoRefresh ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white shadow-lg shadow-yellow-500/50 hover:shadow-yellow-500/75' : 'bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-lg shadow-green-500/50 hover:shadow-green-500/75'}`}
                >
                  {isAutoRefresh ? '⏸️ Pause' : '▶️ Reprendre'}
                </button>
                <button
                  onClick={handleRefresh}
                  className="admin-button px-3 sm:px-6 py-2 sm:py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-lg sm:rounded-xl hover:from-blue-600 hover:to-cyan-600 transition-all duration-300 font-bold text-xs sm:text-sm transform hover:scale-105 shadow-lg shadow-blue-500/50 hover:shadow-blue-500/75"
                >
                  🔄 Actualiser
                </button>
              </div>
            </div>
          </div>
        </div>
        {/* Cartes de statistiques responsives */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-6 mb-8 sm:mb-12">
          {/* Carte Solde Initial - Affichée SEULEMENT si un employé est filtré */}
          {filters.employee && (
            <div className="admin-stat-card-wrapper">
              <div className="admin-stat-card-glow"></div>
              <div className="bg-gradient-to-br from-amber-600 to-orange-700 rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6 text-white h-full flex flex-col justify-center">
                <p className="text-amber-100 text-xs sm:text-sm font-semibold mb-2">
                  💼 Solde initial
                </p>
                <p className="text-2xl sm:text-3xl font-black mb-2 break-words">
                  {openingBalance !== null ? openingBalance.toLocaleString('fr-FR') : '❌ Pas de solde'}
                </p>
                <p className="text-xs sm:text-sm text-amber-100">FCFA</p>
                {employees && (
                  <p className="text-xs text-amber-100 mt-2 truncate">
                    👤 {employees.find(e => e.id === filters.employee)?.name || 'N/A'}
                  </p>
                )}
                {openingBalance === null && (
                  <p className="text-xs text-amber-200 mt-2 italic">
                    (Aucun solde pour cette date)
                  </p>
                )}
              </div>
            </div>
          )}
          {/* Carte Solde Global */}
          <div className="admin-stat-card-wrapper">
            <div className="admin-stat-card-glow" style={{animationDelay: '0.2s'}}></div>
            <div className="bg-gradient-to-br from-blue-600 to-cyan-700 rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6 text-white h-full flex flex-col justify-center">
              <p className="text-blue-100 text-xs sm:text-sm font-semibold mb-2">💰 Solde global</p>
              <p className="text-2xl sm:text-3xl font-black mb-2 break-words">
                {closingBalance !== null ? closingBalance.toLocaleString('fr-FR') : '❌ Pas de solde'}
              </p>
              <p className="text-xs sm:text-sm text-blue-100">FCFA</p>
            </div>
          </div>
          {/* Carte Encaissements */}
          <div className="admin-stat-card-wrapper">
            <div className="admin-stat-card-glow" style={{animationDelay: '0.4s'}}></div>
            <div className="bg-gradient-to-br from-green-600 to-emerald-700 rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6 text-white h-full flex flex-col justify-center">
              <p className="text-green-100 text-xs sm:text-sm font-semibold mb-2">➕ Encaissements</p>
              <p className="text-2xl sm:text-3xl font-black mb-2 break-words">
                {totals.totalIn.toLocaleString('fr-FR')}
              </p>
              <p className="text-xs sm:text-sm text-green-100">FCFA</p>
            </div>
          </div>
          {/* Carte Décaissements */}
          <div className="admin-stat-card-wrapper">
            <div className="admin-stat-card-glow" style={{animationDelay: '0.6s'}}></div>
            <div className="bg-gradient-to-br from-red-600 to-pink-700 rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6 text-white h-full flex flex-col justify-center">
              <p className="text-red-100 text-xs sm:text-sm font-semibold mb-2">➖ Décaissements</p>
              <p className="text-2xl sm:text-3xl font-black mb-2 break-words">
                {totals.totalOut.toLocaleString('fr-FR')}
              </p>
              <p className="text-xs sm:text-sm text-red-100">FCFA</p>
            </div>
          </div>
          {/* Carte Opérations */}
          <div className="admin-stat-card-wrapper">
            <div className="admin-stat-card-glow" style={{animationDelay: '0.8s'}}></div>
            <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6 text-white h-full flex flex-col justify-center">
              <p className="text-indigo-100 text-xs sm:text-sm font-semibold mb-2">📊 Opérations</p>
              <p className="text-2xl sm:text-3xl font-black mb-2">
                {operations.length}
              </p>
              <p className="text-xs sm:text-sm text-indigo-100">Enregistrements</p>
            </div>
          </div>
        </div>
        {/* Section Moyens de paiement hyper-stylisée */}
        <div className="mb-12 admin-payment-methods-section">
          <PaymentMethodsCard byPaymentMethod={byPaymentMethod} />
        </div>
        {/* Filtres hyper-stylisés avec meilleure responsivité */}
        <div className="mb-12 admin-filters-section">
          <div className="bg-gradient-to-br from-purple-900/50 via-indigo-900/50 to-slate-900/50 border border-purple-500/30 rounded-2xl p-4 sm:p-6 lg:p-8 backdrop-blur-md shadow-2xl">
            <h3 className="text-xl sm:text-2xl font-black mb-4 sm:mb-6 flex items-center bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
              <span className="text-2xl sm:text-4xl mr-2 sm:mr-3 filter drop-shadow-lg">🔍</span> 
              <span>Filtres & Recherche</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
              {/* Filtre Date */}
              <div className="admin-filter-input-wrapper">
                <label className="block text-sm sm:text-base font-bold bg-gradient-to-r from-cyan-300 to-purple-300 bg-clip-text text-transparent mb-2 sm:mb-3">
                  📅 Date
                </label>
                <input 
                  type="date" 
                  name="date" 
                  value={filters.date} 
                  onChange={handleFilterChange} 
                  className="admin-filter-input w-full px-3 sm:px-4 py-2 sm:py-3 text-sm sm:text-base border border-purple-500/50 rounded-lg sm:rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-slate-800/50 text-white backdrop-blur-sm transition-all" 
                />
              </div>
              {/* Filtre Employé */}
              <div className="admin-filter-input-wrapper">
                <label className="block text-sm sm:text-base font-bold bg-gradient-to-r from-cyan-300 to-purple-300 bg-clip-text text-transparent mb-2 sm:mb-3">
                  👤 Employé
                </label>
                <select 
                  name="employee" 
                  value={filters.employee} 
                  onChange={handleFilterChange} 
                  className="admin-filter-input w-full px-3 sm:px-4 py-2 sm:py-3 text-sm sm:text-base border border-purple-500/50 rounded-lg sm:rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-slate-800/50 text-white backdrop-blur-sm transition-all cursor-pointer appearance-none"
                  style={{backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3E%3Cpath stroke='white' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'%3E%3C/path%3E%3C/svg%3E")`, backgroundPosition: 'right 0.5rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.5em 1.5em', paddingRight: '2.5rem'}}
                >
                  <option value="">Tous les employés</option>
                  {employees && employees.length > 0 ? (
                    employees.map(emp => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name}
                      </option>
                    ))
                  ) : (
                    <option disabled>Aucun employé disponible</option>
                  )}
                </select>
              </div>
              {/* Filtre Moyen de paiement */}
              <div className="admin-filter-input-wrapper">
                <label className="block text-sm sm:text-base font-bold bg-gradient-to-r from-cyan-300 to-purple-300 bg-clip-text text-transparent mb-2 sm:mb-3">
                  💳 Moyen de paiement
                </label>
                <select 
                  name="paymentMethod" 
                  value={filters.paymentMethod} 
                  onChange={handleFilterChange} 
                  className="admin-filter-input w-full px-3 sm:px-4 py-2 sm:py-3 text-sm sm:text-base border border-purple-500/50 rounded-lg sm:rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-slate-800/50 text-white backdrop-blur-sm transition-all cursor-pointer appearance-none"
                  style={{backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3E%3Cpath stroke='white' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'%3E%3C/path%3E%3C/svg%3E")`, backgroundPosition: 'right 0.5rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.5em 1.5em', paddingRight: '2.5rem'}}
                >
                  <option value="">Tous les moyens</option>
                  {paymentMethods && paymentMethods.length > 0 ? (
                    paymentMethods.map(method => (
                      <option key={method.id} value={method.id}>
                        {method.name}
                      </option>
                    ))
                  ) : (
                    <option disabled>Aucun moyen disponible</option>
                  )}
                </select>
              </div>
            </div>
          </div>
        </div>
        {/* Historique des opérations responsif */}
        <div className="admin-operations-section">
          <div className="bg-gradient-to-br from-emerald-900/50 via-green-900/50 to-slate-900/50 border border-green-500/30 rounded-lg sm:rounded-2xl p-4 sm:p-8 backdrop-blur-md shadow-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-6 mb-4 sm:mb-6">
              <h3 className="text-lg sm:text-2xl font-black flex items-center gap-2 sm:gap-3 bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent">
                <span className="text-xl sm:text-4xl filter drop-shadow-lg">📋</span> 
                <span className="truncate">Opérations</span>
                <span className="text-xs sm:text-base font-normal bg-gradient-to-r from-green-300 to-emerald-300 bg-clip-text text-transparent whitespace-nowrap">
                  {operations.length}
                </span>
              </h3>
              <div className="flex gap-2 sm:gap-3 flex-wrap">
                <button
                  onClick={handleExportExcel}
                  className="admin-button px-2 sm:px-4 py-1 sm:py-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg hover:from-green-600 hover:to-emerald-600 transition-all duration-300 font-bold text-xs sm:text-sm transform hover:scale-105 shadow-lg shadow-green-500/50 hover:shadow-green-500/75 flex items-center gap-1 whitespace-nowrap"
                >
                  📊 Excel
                </button>
                <button
                  onClick={handleExportOperationsPDF}
                  className="admin-button px-2 sm:px-4 py-1 sm:py-2 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-lg hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 font-bold text-xs sm:text-sm transform hover:scale-105 shadow-lg shadow-blue-500/50 hover:shadow-blue-500/75 flex items-center gap-1 whitespace-nowrap"
                >
                  📈 PDF (Opérations)
                </button>
               
              </div>
            </div>
            <OperationsTable operations={operations} groupByEmployee={groupByMode === 'employee'} employeeNameMap={employeeNameMap} />
          </div>
        </div>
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

export default AdminDashboard;
