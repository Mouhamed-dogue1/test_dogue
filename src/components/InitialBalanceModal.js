import React, { useState } from 'react';
import { Modal } from './Modal';

export const InitialBalanceModal = ({ isOpen, onConfirm, isLoading = false }) => {
  const [balance, setBalance] = useState('');
  const [error, setError] = useState(null);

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
      setError('Veuillez entrer un montant valide (≥ 0)');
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
    <Modal isOpen={isOpen} onClose={() => {}} showCloseButton={false} showHeader={false}>
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-8 max-w-md w-full border border-purple-500/30 shadow-2xl">
        {/* En-tête */}
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">💰</div>
          <h2 className="text-3xl font-black bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent mb-2">
            Configuration Caisse
          </h2>
          <p className="text-slate-300 text-sm">
            Définissez le solde initial pour aujourd'hui
          </p>
        </div>

        {/* Explication */}
        <div className="bg-slate-900/50 border border-cyan-500/20 rounded-xl p-4 mb-6">
          <p className="text-cyan-300 text-sm font-semibold mb-2">📌 Solde Initial</p>
          <p className="text-slate-400 text-xs leading-relaxed">
            C'est le montant de départ dans votre caisse pour aujourd'hui. Tous les encaissements et décaissements seront calculés à partir de ce montant.
          </p>
        </div>

        {/* Formulaire */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-black text-cyan-400 mb-3 uppercase tracking-wider">
              💵 Montant Initial (FCFA)
            </label>
            <div className="relative">
              <input
                type="text"
                value={balance ? formatCurrency(balance) : ''}
                onChange={handleChange}
                placeholder="0"
                disabled={isLoading}
                className="w-full px-5 py-4 border-2 border-purple-500/50 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-2xl font-bold bg-slate-800/50 text-white placeholder-slate-500 backdrop-blur-sm disabled:opacity-50 disabled:cursor-not-allowed"
                autoFocus
              />
              <span className="absolute right-4 top-4 text-2xl font-bold text-slate-400">FCFA</span>
            </div>
          </div>

          {/* Message d'erreur */}
          {error && (
            <div className="bg-gradient-to-r from-red-900/50 to-rose-900/50 border-l-4 border-red-400 text-red-100 px-4 py-3 rounded-lg text-sm font-bold backdrop-blur-sm">
              🚨 {error}
            </div>
          )}

          {/* Info supplémentaire */}
          {balance && (
            <div className="bg-gradient-to-r from-green-900/30 to-emerald-900/30 border border-green-500/30 rounded-xl p-4">
              <p className="text-green-300 font-bold text-sm mb-1">✅ Solde configuré</p>
              <p className="text-green-200 text-lg font-black">
                {formatCurrency(balance)} FCFA
              </p>
            </div>
          )}

          {/* Bouton de confirmation */}
          <button
            onClick={handleConfirm}
            disabled={!balance || isLoading}
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-slate-600 disabled:to-slate-700 text-white font-black py-4 px-6 rounded-xl transition-all duration-300 transform hover:scale-105 disabled:scale-100 disabled:cursor-not-allowed shadow-lg text-lg uppercase tracking-wider flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <span className="animate-spin">⏳</span> Initialisation...
              </>
            ) : (
              <>
                ✅ Confirmer le solde initial
              </>
            )}
          </button>

          {/* Bouton alternatif */}
          <button
            onClick={() => handleConfirm()}
            disabled={isLoading}
            className="w-full bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 text-white font-bold py-3 px-6 rounded-xl transition-all duration-300 text-sm uppercase tracking-wider disabled:cursor-not-allowed"
          >
            Utiliser 0 FCFA
          </button>
        </div>

        {/* Note */}
        <p className="text-slate-500 text-xs text-center mt-6">
          ⚠️ Vous pourrez modifier cette valeur plus tard si nécessaire
        </p>
      </div>
    </Modal>
  );
};
