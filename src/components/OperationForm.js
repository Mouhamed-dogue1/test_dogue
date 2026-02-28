import React, { useState } from 'react';
import { getPaymentMethodLogo } from '../utils/paymentMethodLogos';

// Formatage des montants FCFA avec séparateur de milliers
const formatCurrencyFCFA = (amount) => {
  if (!amount) return '';
  return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
};

export const OperationForm = ({ type = 'in', onSubmit, paymentMethods = [], isLoading = false }) => {
  const [formData, setFormData] = useState({
    amount: '',
    paymentMethodId: '',
    description: '',
  });
  const [error, setError] = useState(null);

  console.log(`📋 OperationForm rendu (type=${type}), moyens de paiement:`, paymentMethods.length, paymentMethods);

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // Formatage spécial pour le montant avec séparateur FCFA
    if (name === 'amount') {
      // Enlever tous les caractères non numériques sauf le point
      const numericValue = value.replace(/[^\d.]/g, '');
      setFormData(prev => ({
        ...prev,
        [name]: numericValue,
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      setError('Le montant doit être supérieur à 0');
      return;
    }

    if (!formData.paymentMethodId) {
      setError('Sélectionnez un moyen de paiement');
      return;
    }

    if (!formData.description.trim()) {
      setError('La description est obligatoire');
      return;
    }

    try {
      await onSubmit({
        amount: parseFloat(formData.amount.replace(/\s/g, '')),
        payment_method: formData.paymentMethodId,
        description: formData.description,
        type,
      });
      setFormData({ amount: '', paymentMethodId: '', description: '' });
    } catch (err) {
      setError(err.message);
    }
  };

  const isIncome = type === 'in';
  const methodsToShow = isIncome
    ? paymentMethods.filter(m => m.type === 'both')
    : paymentMethods;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="bg-gradient-to-r from-red-900/50 to-rose-900/50 border-l-4 border-red-400 text-red-100 px-5 py-4 rounded-lg text-sm font-bold shadow-md backdrop-blur-sm">
          🚨 {error}
        </div>
      )}

      <div>
        <label className={`block text-sm font-black mb-3 uppercase tracking-wider flex items-center gap-2 ${
          isIncome ? 'text-green-400' : 'text-red-400'
        }`}>
          {isIncome ? '💚 Montant d\'Encaissement' : '❤️ Montant de Décaissement'}
        </label>
        <input
          type="text"
          name="amount"
          value={formData.amount ? formatCurrencyFCFA(formData.amount) : ''}
          onChange={handleChange}
          placeholder="0"
          className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:border-transparent text-lg font-bold bg-slate-800/50 text-white placeholder-slate-500 backdrop-blur-sm transition-all ${
            isIncome
              ? 'border-green-500/50 focus:ring-green-500 focus:border-green-400'
              : 'border-red-500/50 focus:ring-red-500 focus:border-red-400'
          }`}
          required
        />
      </div>

      <div>
        <label className="block text-sm font-black mb-3 uppercase tracking-wider flex items-center gap-2">
          {type === 'in' ? (
            <>
              <span className="text-green-400">💳 Moyen d'Encaissement</span>
            </>
          ) : (
            <>
              <span className="text-red-400">💳 Moyen de Décaissement</span>
            </>
          )}
        </label>
        <div className="grid grid-cols-3 gap-2 max-h-80 overflow-y-auto p-2 rounded-lg bg-slate-900/30 border border-purple-500/20">
          {methodsToShow.map(method => {
            const logo = getPaymentMethodLogo(method.name);
            const isSelected = formData.paymentMethodId === method.id;
            
            return (
              <button
                key={method.id}
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, paymentMethodId: method.id }))}
                className={`relative p-4 rounded-lg border-2 transition-all flex flex-col items-center justify-center gap-2 min-h-36 transform hover:scale-105 ${
                  isSelected
                    ? isIncome
                      ? 'border-green-400 bg-gradient-to-br from-green-600/30 to-emerald-600/20 shadow-xl shadow-green-500/40 ring-2 ring-green-400 backdrop-blur-sm scale-105'
                      : 'border-red-400 bg-gradient-to-br from-red-600/30 to-rose-600/20 shadow-xl shadow-red-500/40 ring-2 ring-red-400 backdrop-blur-sm scale-105'
                    : isIncome
                    ? 'border-green-400/30 bg-slate-800/40 hover:border-green-400/60 hover:bg-slate-800/60 backdrop-blur-sm'
                    : 'border-red-400/30 bg-slate-800/40 hover:border-red-400/60 hover:bg-slate-800/60 backdrop-blur-sm'
                }`}
              >
                <img
                  src={logo}
                  alt={method.name}
                  className="h-16 w-16 object-contain filter drop-shadow-lg"
                  onError={(e) => {
                    e.target.style.display = 'none';
                  }}
                />
                <span className={`text-xs font-bold text-center line-clamp-3 leading-tight uppercase ${
                  isSelected
                    ? isIncome ? 'text-green-100' : 'text-red-100'
                    : 'text-white'
                }`}>
                  {method.name}
                </span>
                {isSelected && (
                  <div className={`absolute -top-2 -right-2 w-7 h-7 rounded-full flex items-center justify-center shadow-lg font-bold text-white text-lg border-2 border-white ${
                    isIncome
                      ? 'bg-green-500 shadow-green-500/70'
                      : 'bg-red-500 shadow-red-500/70'
                  }`}>
                    ✓
                  </div>
                )}
              </button>
            );
          })}
        </div>
        {!formData.paymentMethodId && (
          <p className={`text-xs mt-3 font-bold flex items-center gap-2 ${
            isIncome ? 'text-green-300' : 'text-red-300'
          }`}>
            📌 Sélectionnez un moyen de paiement
          </p>
        )}
      </div>

      <div>
        <label className={`block text-sm font-black mb-3 uppercase tracking-wider flex items-center gap-2 ${
          isIncome ? 'text-green-400' : 'text-red-400'
        }`}>
          📝 {isIncome ? 'Description de l\'Encaissement' : 'Motif du Décaissement'}
        </label>
        <textarea
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder={isIncome ? 'Ex: Paiement client pour services...' : 'Ex: Achat fournitures de bureau...'}
          rows="3"
          className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:border-transparent font-bold bg-slate-800/50 text-white placeholder-slate-500 backdrop-blur-sm transition-all ${
            isIncome
              ? 'border-green-500/50 focus:ring-green-500 focus:border-green-400'
              : 'border-red-500/50 focus:ring-red-500 focus:border-red-400'
          }`}
          required
        />
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className={`w-full text-white font-black py-4 rounded-xl transition duration-300 transform hover:scale-105 shadow-lg text-lg uppercase tracking-wider ${
          isIncome
            ? 'bg-gradient-to-r from-green-600 via-emerald-600 to-green-700 hover:shadow-green-500/50 hover:shadow-2xl disabled:hover:shadow-lg'
            : 'bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:shadow-red-500/50 hover:shadow-2xl disabled:hover:shadow-lg'
        } disabled:opacity-50 disabled:cursor-not-allowed disabled:transform disabled:scale-100`}
      >
        {isLoading ? (
          <span className="flex items-center justify-center gap-2">
            <span className="animate-spin">⏳</span> Traitement en cours...
          </span>
        ) : isIncome ? (
          <span className="flex items-center justify-center gap-2">
            ✅ Ajouter encaissement
          </span>
        ) : (
          <span className="flex items-center justify-center gap-2">
            ❌ Ajouter décaissement
          </span>
        )}
      </button>
    </form>
  );
};
