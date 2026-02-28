import React, { useState } from 'react';

export const OpeningBalanceForm = ({ dailyCash, onSubmit, isLoading = false }) => {
  const [amount, setAmount] = useState(dailyCash?.opening_balance?.toString() || '');
  const [error, setError] = useState(null);

  const hasSolde = dailyCash?.opening_balance && dailyCash.opening_balance > 0;

  console.log('🎯 OpeningBalanceForm RENDU!', { 
    dailyCash,
    hasSolde,
    opening_balance: dailyCash?.opening_balance,
    isLoading
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount < 0) {
      const errMsg = 'Veuillez entrer un montant valide (≥ 0)';
      setError(errMsg);
      console.error('❌', errMsg);
      return;
    }

    try {
      console.log('✅ Soumission solde initial:', numAmount);
      await onSubmit(numAmount);
      setAmount('');
      setError(null);
    } catch (err) {
      console.error('❌ Erreur:', err.message);
      setError(err.message);
    }
  };

  return (
    <div className="opening-balance-card md:col-span-3">
      <div className="bg-gradient-to-r from-orange-950/80 to-yellow-950/80 rounded-xl p-6 border-2 border-orange-500/60 shadow-xl">
        {!hasSolde ? (
          // MODE FORMULAIRE - SAISIE
          <>
            <h3 className="text-lg font-bold text-orange-200 mb-5 flex items-center">
              <span className="text-3xl mr-3">⚠️</span> 
              ÉTAPE 1 - Définir le solde initial
            </h3>

            {error && (
              <div className="bg-red-500/20 border border-red-500/50 rounded p-3 mb-4 text-sm text-red-300">
                ❌ {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-orange-200 mb-2 font-semibold">
                  Montant du solde initial (FCFA)
                </label>
                <div className="flex gap-3">
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Entrez le solde initial (ex: 50000)"
                    min="0"
                    step="0.01"
                    disabled={isLoading}
                    className="flex-1 px-4 py-3 bg-white/10 border-2 border-orange-400 rounded-lg text-white placeholder-gray-300 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/50 font-semibold text-lg disabled:opacity-50"
                    required
                  />
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="px-8 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white font-bold rounded-lg hover:from-orange-600 hover:to-red-600 transition-all duration-300 disabled:opacity-50 whitespace-nowrap shadow-lg"
                  >
                    {isLoading ? '⏳' : '✅'} Valider
                  </button>
                </div>
              </div>
              <p className="text-sm text-orange-200 bg-orange-500/10 rounded p-3 border border-orange-400/20">
                ℹ️ Le solde initial est la base de calcul de votre journée.
              </p>
            </form>
          </>
        ) : (
          // MODE AFFICHAGE - SOLDE DÉFINI
          <>
            <h3 className="text-lg font-bold text-orange-200 mb-4 flex items-center">
              <span className="text-3xl mr-3">✅</span>
              Solde initial défini
            </h3>
            <div className="bg-white/5 rounded-lg p-4 border border-orange-400/30 mb-4">
              <p className="text-orange-200 text-sm mb-2">Montant actuel:</p>
              <p className="text-3xl font-bold text-orange-300">
                {(dailyCash?.opening_balance || 0).toLocaleString('fr-FR')} FCFA
              </p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-orange-200 mb-2 font-semibold">
                  Modifier le solde initial (FCFA)
                </label>
                <div className="flex gap-3">
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Entrez un nouveau montant"
                    min="0"
                    step="0.01"
                    disabled={isLoading}
                    className="flex-1 px-4 py-3 bg-white/10 border-2 border-orange-400 rounded-lg text-white placeholder-gray-300 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/50 font-semibold disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="px-6 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white font-bold rounded-lg hover:from-orange-600 hover:to-red-600 transition-all duration-300 disabled:opacity-50 whitespace-nowrap text-sm"
                  >
                    {isLoading ? '⏳' : '📝'} Modifier
                  </button>
                </div>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

