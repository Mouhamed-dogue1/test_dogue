import React, { useState, useEffect } from 'react';
import { X, Edit2, Check } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Header } from '../components/Header';
import { OperationForm } from '../components/OperationForm';
import { OperationsTable } from '../components/OperationsTable';
import { operationsService } from '../services/operationsService';
import { dailyCashService } from '../services/dailyCashService';
import { paymentMethodService } from '../services/paymentMethodService';

// Modal pour saisir le solde initial
const SoldeInitialModal = ({ isOpen, onClose, currentBalance, onSave, isLoading }) => {
  const [solde, setSolde] = useState(currentBalance || 0);
  const [error, setError] = useState('');

  useEffect(() => {
    setSolde(currentBalance || 0);
  }, [currentBalance]);

  const handleSubmit = async () => {
    setError('');

    const amount = parseFloat(solde);
    if (isNaN(amount) || amount < 0) {
      setError('Veuillez entrer un montant valide');
      return;
    }

    await onSave(amount);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 sm:p-8">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-2xl font-bold text-gray-900">
            {currentBalance > 0 ? 'Modifier' : 'Définir'} le solde initial
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div>
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Solde initial (FCFA)
            </label>
            <input
              type="number"
              value={solde}
              onChange={(e) => setSolde(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSubmit()}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg"
              placeholder="Ex: 500000"
              autoFocus
              disabled={isLoading}
            />
            {error && (
              <p className="mt-2 text-sm text-red-600">{error}</p>
            )}
          </div>

          <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mb-6 rounded">
            <p className="text-sm text-blue-800">
              💡 Ce montant servira de base pour calculer votre solde final de la journée.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg text-gray-700 font-semibold hover:bg-gray-50 transition"
              disabled={isLoading}
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  Enregistrement...
                </>
              ) : (
                <>
                  <Check className="w-5 h-5" />
                  Valider
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Composant carte de solde initial
const SoldeInitialCard = ({ balance, onClick, isEditable = true }) => (
  <div 
    className={`bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl shadow-md p-4 sm:p-6 text-white ${isEditable ? 'cursor-pointer hover:shadow-lg transition-shadow' : ''}`}
    onClick={isEditable ? onClick : undefined}
  >
    <div className="flex justify-between items-start mb-2">
      <p className="text-amber-100 text-sm font-medium">Solde initial</p>
      {isEditable && <Edit2 className="w-4 h-4 text-amber-100" />}
    </div>
    <p className="text-xl sm:text-2xl font-bold mt-2">
      {balance.toLocaleString('fr-FR')} FCFA
    </p>
    {isEditable && (
      <p className="text-xs text-amber-100 mt-2">Cliquez pour modifier</p>
    )}
  </div>
);

export const EmployeeDashboardComponent = () => {
  const { user } = useAuth();
  const [dailyCash, setDailyCash] = useState(null);
  const [operations, setOperations] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [totals, setTotals] = useState({ totalIn: 0, totalOut: 0 });
  const [activeTab, setActiveTab] = useState('income');
  const [noAccess, setNoAccess] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState(null);
  const [showSoldeModal, setShowSoldeModal] = useState(false);
  const [isSavingSolde, setIsSavingSolde] = useState(false);

  // Charger les données
  useEffect(() => {
    const loadData = async () => {
      try {
        // Essayer de récupérer la caisse du jour (peut échouer si permissions insuffisantes)
        let cash = null;
        try {
          // 🔥 CORRECTION: Passer user.id pour isoler les caisses par employé
          cash = await dailyCashService.getTodayCash(user.id);
          
          if (!cash) {
            // Créer une caisse si elle n'existe pas
            console.log('📌 Création d\'une nouvelle caisse...');
            cash = await dailyCashService.openCash(0, user.id);
          }
          
          setDailyCash(cash);
          
          // Si solde initial = 0, proposer de le définir
          if (cash && cash.opening_balance === 0) {
            setShowSoldeModal(true);
          }
        } catch (cashError) {
          console.warn('⚠️ Impossible de récupérer la caisse (permissions):', cashError.message);
          // Continuer sans caisse - on utilisera getAllOperations à la place
        }

        // Récupérer les opérations de l'employé pour aujourd'hui
        const today = new Date().toISOString().split('T')[0];
        const ops = await operationsService.getAllOperations({
          date: today,
          employee: user.id
        });
        setOperations(ops);

        const calc = operationsService.calculateTotals(ops);
        setTotals(calc);

        // Récupérer les moyens de paiement
        try {
          const methods = await paymentMethodService.getAllMethods();
          setPaymentMethods(methods);
        } catch (methodError) {
          console.warn('⚠️ Impossible de récupérer les moyens de paiement (permissions):', methodError.message);
          setPaymentMethods([]); // Liste vide si échec
        }
      } catch (err) {
        console.error('Erreur chargement:', err);
        // Si permissions PocketBase empêchent l'accès, afficher message clair
        const msg = err?.message || String(err);
        if (msg.includes('FORBIDDEN_COLLECTION_PERMISSION') || msg.includes('Only superusers') || (err?.original && String(err.original).includes('Only superusers'))) {
          setNoAccess(true);
        }
      } finally {
        // Données chargées
      }
    };

    loadData();
  }, [user.id]);

  const handleSaveSoldeInitial = async (newBalance) => {
    try {
      setIsSavingSolde(true);
      
      if (dailyCash?.id) {
        // Mettre à jour la caisse existante
        const updated = await dailyCashService.updateCashBalance(dailyCash.id, newBalance);
        setDailyCash(updated);
        setSuccess('✅ Solde initial mis à jour avec succès !');
      } else {
        // Créer une nouvelle caisse avec ce solde
        const newCash = await dailyCashService.openCash(newBalance, user.id);
        setDailyCash(newCash);
        setSuccess('✅ Solde initial enregistré avec succès !');
      }
      
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('Erreur sauvegarde solde:', err);
      setError(`❌ Erreur: ${err.message}`);
      setTimeout(() => setError(null), 4000);
    } finally {
      setIsSavingSolde(false);
    }
  };

  const handleOperationSubmit = async (data) => {
    try {
      setIsSubmitting(true);
      setError(null);
      setSuccess(null);

      // Si pas de caisse, essayer d'en créer une ou utiliser une valeur par défaut
      let dailyCashId = dailyCash?.id;
      if (!dailyCashId) {
        try {
          // Essayer de créer une caisse si elle n'existe pas
          const newCash = await dailyCashService.openCash(0, user.id);
          setDailyCash(newCash);
          dailyCashId = newCash.id;
        } catch (cashError) {
          console.warn('⚠️ Impossible de créer la caisse:', cashError.message);
          // Continuer sans dailyCashId - certaines opérations peuvent fonctionner sans
        }
      }

      await operationsService.createOperation({
        ...data,
        type: activeTab === 'income' ? 'in' : 'out',
        employee: user.id,
        daily_cash: dailyCashId, // Peut être undefined si échec
      });

      // Recharger les opérations
      const today = new Date().toISOString().split('T')[0];
      const updatedOps = await operationsService.getAllOperations({
        date: today,
        employee: user.id
      });
      setOperations(updatedOps);
      const calc = operationsService.calculateTotals(updatedOps);
      setTotals(calc);

      // Afficher le message de succès
      const msgType = activeTab === 'income' ? 'Encaissement' : 'Décaissement';
      setSuccess(`✅ ${msgType} validé avec succès !`);
      setTimeout(() => setSuccess(null), 2750);
    } catch (error) {
      console.error('❌ Erreur:', error);
      setError(`❌ Erreur: ${error.message}`);
      setTimeout(() => setError(null), 4000);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitting || isSavingSolde) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (noAccess) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <Header title="Accès restreint" subtitle="Problème de permissions PocketBase" />
        <main className="max-w-4xl mx-auto mt-8">
          <div className="bg-red-50 border-l-4 border-red-400 p-6 rounded-lg">
            <h2 className="font-bold text-red-700 mb-2">Accès refusé aux données</h2>
            <p className="text-sm text-red-700 mb-3">L'application n'a pas la permission de lire la collection <strong>daily_cashes</strong> sur PocketBase.</p>
            <p className="text-sm text-gray-700 mb-3">Actions recommandées :</p>
            <ol className="list-decimal list-inside text-sm text-gray-700 space-y-1">
              <li>Ouvrir l'interface d'administration PocketBase (ex: <em>http://localhost:8090/_/</em>).</li>
              <li>Aller dans <strong>Collections</strong> → <strong>daily_cashes</strong> → <strong>Rules</strong>.</li>
              <li>Autoriser la lecture/list (`list` / `view`) pour les utilisateurs <strong>Authenticated</strong> (ou Anyone si souhaité).</li>
              <li>Répéter pour <strong>payment_methods</strong> afin d'afficher les moyens de paiement.</li>
            </ol>
            <p className="mt-4 text-sm text-gray-600">Si vous voulez, je peux générer les règles exactes à appliquer dans PocketBase.</p>
          </div>
        </main>
      </div>
    );
  }

  const openingBalance = dailyCash?.opening_balance || 0;
  const closingBalance = openingBalance + totals.totalIn - totals.totalOut;

  return (
    <div className="min-h-screen w-full bg-gray-50">
      <Header
        title="Tableau de bord Employé"
        subtitle={`Date: ${new Date().toLocaleDateString('fr-FR')}`}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Messages d'erreur et succès */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-400 rounded">
            <p className="font-semibold text-red-700">{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 bg-green-50 border-l-4 border-green-400 rounded">
            <p className="font-semibold text-green-700">{success}</p>
          </div>
        )}

        {/* Balance Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <SoldeInitialCard 
            balance={openingBalance}
            onClick={() => setShowSoldeModal(true)}
          />
          
          <div className="bg-white rounded-xl shadow-md p-4 sm:p-6">
            <p className="text-gray-600 text-sm font-medium">Encaissements</p>
            <p className="text-xl sm:text-2xl font-bold text-green-600 mt-2">
              +{totals.totalIn.toLocaleString('fr-FR')} FCFA
            </p>
          </div>
          <div className="bg-white rounded-xl shadow-md p-4 sm:p-6">
            <p className="text-gray-600 text-sm font-medium">Décaissements</p>
            <p className="text-xl sm:text-2xl font-bold text-red-600 mt-2">
              -{totals.totalOut.toLocaleString('fr-FR')} FCFA
            </p>
          </div>
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-md p-4 sm:p-6 text-white">
            <p className="text-blue-100 text-sm font-medium">Solde final</p>
            <p className="text-xl sm:text-2xl font-bold mt-2">
              {closingBalance.toLocaleString('fr-FR')} FCFA
            </p>
          </div>
        </div>

        {/* Saisie rapide et historique */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Formulaire */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-md p-6 sm:p-8">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-6">
                Saisie rapide
              </h2>

              {/* Tabs */}
              <div className="flex mb-6 border-b border-gray-200">
                <button
                  onClick={() => setActiveTab('income')}
                  className={`flex-1 py-2 px-4 font-semibold text-center border-b-2 transition duration-200 ${
                    activeTab === 'income'
                      ? 'border-green-500 text-green-600'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Encaissement
                </button>
                <button
                  onClick={() => setActiveTab('outcome')}
                  className={`flex-1 py-2 px-4 font-semibold text-center border-b-2 transition duration-200 ${
                    activeTab === 'outcome'
                      ? 'border-red-500 text-red-600'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Décaissement
                </button>
              </div>

              <OperationForm
                type={activeTab === 'income' ? 'in' : 'out'}
                onSubmit={handleOperationSubmit}
                paymentMethods={paymentMethods}
                isLoading={isSubmitting}
              />
            </div>
          </div>

          {/* Historique */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-md p-6 sm:p-8">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-6">
                Opérations du jour
              </h2>
              <OperationsTable operations={operations} />
            </div>
          </div>
        </div>
      </main>

      {/* Modal Solde Initial */}
      <SoldeInitialModal
        isOpen={showSoldeModal}
        onClose={() => setShowSoldeModal(false)}
        currentBalance={openingBalance}
        onSave={handleSaveSoldeInitial}
        isLoading={isSavingSolde}
      />
    </div>
  );
};

// Export comme default aussi pour compatibilité
export { EmployeeDashboardComponent as EmployeeDashboard };