import React, { useState } from 'react';

export const InitialBalanceCard = ({ dailyCash, onConfirm, isLoading = false }) => {
  const [balance, setBalance] = useState('');
  const [error, setError] = useState(null);

  // Si le solde initial est 0 et la caisse vient d'être créée (aucune opération), afficher le formulaire
  const shouldShow = dailyCash && dailyCash.opening_balance === 0;

  if (!shouldShow) {
    return null;
  }

  const formatCurrency = (value) => {
    if (!value) return '';
    return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  const handleChange = (e) => {
    const numericValue = e.target.value.replace(/[^\d.]/g, '');
    setBalance(numericValue);
    setError(null);
  };

  const handleConfirm = async () => {
    if (!balance || parseFloat(balance) < 0) {
      setError('Veuillez entrer un montant valide');
      return;
    }

    try {
      await onConfirm(parseFloat(balance));
      setBalance('');
      setError(null);
    } catch (err) {
      setError(err.message || 'Une erreur est survenue');
    }
  };

  return (
    <div className="bg-gradient-to-br from-blue-900/80 to-purple-900/80 border-2 border-cyan-400/50 rounded-2xl p-8 mb-8 shadow-2xl backdrop-blur-sm">
      <div className="max-w-2xl mx-auto">
        {/* En-tête */}
        <div className="text-center mb-6">
          <div className="text-5xl mb-3">💰</div>
          <h2 className="text-3xl font-black text-cyan-300 mb-2">
            Configuration du Solde Initial
          </h2>
          <p className="text-cyan-200/80 text-sm">
            Saisissez le montant actuel dans la caisse ce matin
          </p>
        </div>

        {/* Formulaire */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-black text-cyan-300 mb-3 uppercase tracking-wider">
              💵 Solde Initial (FCFA)
            </label>
            <div className="relative flex gap-3">
              <input
                type="text"
                value={balance ? formatCurrency(balance) : ''}
                onChange={handleChange}
                placeholder="Entrez le montant..."
                disabled={isLoading}
                className="flex-1 px-5 py-4 border-2 border-cyan-400/50 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent text-2xl font-bold bg-slate-900/60 text-white placeholder-slate-400 backdrop-blur-sm disabled:opacity-50 disabled:cursor-not-allowed"
                autoFocus
              />
              <button
                onClick={handleConfirm}
                disabled={!balance || isLoading}
                className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:from-slate-600 disabled:to-slate-700 text-white font-black py-4 px-8 rounded-xl transition-all duration-300 transform hover:scale-105 disabled:scale-100 disabled:cursor-not-allowed shadow-lg text-lg uppercase tracking-wider whitespace-nowrap flex items-center gap-2 min-h-16"
              >
                {isLoading ? (
                  <>
                    <span className="animate-spin">⏳</span> Confirmation...
                  </>
                ) : (
                  <>
                    ✅ Confirmer
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Message d'erreur */}
          {error && (
            <div className="bg-gradient-to-r from-red-900/50 to-rose-900/50 border-l-4 border-red-400 text-red-100 px-4 py-3 rounded-lg text-sm font-bold backdrop-blur-sm">
              🚨 {error}
            </div>
          )}

          {/* Affichage du montant */}
          {balance && (
            <div className="bg-gradient-to-r from-green-900/30 to-emerald-900/30 border border-green-500/30 rounded-xl p-4">
              <p className="text-green-300 font-bold text-sm mb-1">✅ Solde à configurer</p>
              <p className="text-green-200 text-2xl font-black">
                {formatCurrency(balance)} FCFA
              </p>
            </div>
          )}
        </div>

        {/* Notes */}
        <div className="mt-6 p-4 bg-slate-900/50 border border-cyan-500/20 rounded-lg">
          <p className="text-cyan-300 text-xs font-semibold mb-2">📌 À savoir :</p>
          <ul className="text-cyan-200/70 text-xs space-y-1">
            <li>• Ce montant est le solde ACTUEL dans votre caisse physique</li>
            <li>• Les encaissements et décaissements seront calculés à partir de ce montant</li>
            <li>• Vous pouvez modifier cette valeur après si nécessaire</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
