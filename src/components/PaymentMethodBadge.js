import React from 'react';
import { getPaymentMethodLogo, getStandardizedPaymentName } from '../utils/paymentMethodLogos';

export const PaymentMethodBadge = ({ method, amounts, showBalance = true }) => {
  const logo = getPaymentMethodLogo(method);
  const displayName = getStandardizedPaymentName(method);

  return (
    <div className="flex items-center justify-between p-5 bg-gradient-to-r from-white via-gray-50 to-white rounded-xl border-2 border-gray-200 hover:border-purple-400 hover:shadow-xl hover:shadow-purple-100 transition-all duration-300 group transform hover:-translate-y-1">
      <div className="flex items-center gap-4 flex-1">
        {/* Logo avec effet de hover amélioré */}
        <div className="relative flex-shrink-0">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-300 via-indigo-300 to-purple-200 rounded-full opacity-0 group-hover:opacity-40 transition-opacity duration-300 blur-lg"></div>
          <div className="relative w-20 h-20 bg-gradient-to-br from-gray-50 to-white rounded-full flex items-center justify-center border-3 border-gray-200 group-hover:border-purple-400 transition-all duration-300 shadow-md group-hover:shadow-lg">
            <img
              src={logo}
              alt={method}
              className="w-14 h-14 object-contain drop-shadow-sm"
              onError={(e) => {
                e.target.style.display = 'none';
                e.target.nextSibling.style.display = 'block';
              }}
            />
            <span
              style={{ display: 'none' }}
              className="text-lg font-bold text-gray-300"
            >
              {method[0]?.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Informations textuelles */}
        <div className="flex-1">
          <h4 className="font-bold text-gray-900 text-base group-hover:text-purple-700 transition-colors">{displayName}</h4>
          <p className="text-xs text-gray-500 group-hover:text-gray-600 transition-colors">{method}</p>
        </div>
      </div>

      {/* Montants */}
      {showBalance && amounts && (
        <div className="text-right space-y-1 ml-4 flex-shrink-0">
          {amounts.in > 0 && (
            <div className="bg-green-50 px-3 py-1 rounded-lg border border-green-200">
              <p className="text-sm font-bold text-green-700">
                ↓ {amounts.in.toLocaleString('fr-FR')}
              </p>
            </div>
          )}
          {amounts.out > 0 && (
            <div className="bg-red-50 px-3 py-1 rounded-lg border border-red-200">
              <p className="text-sm font-bold text-red-700">
                ↑ {amounts.out.toLocaleString('fr-FR')}
              </p>
            </div>
          )}
          {amounts.in === 0 && amounts.out === 0 && (
            <p className="text-sm text-gray-400">—</p>
          )}
        </div>
      )}
    </div>
  );
};
