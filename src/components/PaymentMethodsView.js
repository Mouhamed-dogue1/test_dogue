import React from 'react';
import { PaymentMethodCard } from './PaymentMethodCard';
import { PaymentMethodBadge } from './PaymentMethodBadge';

export const PaymentMethodsView = ({ 
  byPaymentMethod, 
  title = "Moyens de paiement", 
  subtitle = "💳",
  viewMode = 'list' // 'list', 'grid', 'compact-grid'
}) => {
  if (!byPaymentMethod || Object.entries(byPaymentMethod).length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-md p-6 border-t-4 border-purple-500">
        <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
          <span className="text-2xl mr-2">{subtitle}</span> {title}
        </h3>
        <div className="text-center py-12">
          <p className="text-gray-400 text-lg">Aucune opération</p>
        </div>
      </div>
    );
  }

  const sortedMethods = Object.entries(byPaymentMethod).sort(([a], [b]) => a.localeCompare(b));

  // Vue en grille de cards
  if (viewMode === 'grid') {
    return (
      <div className="bg-white rounded-xl shadow-md p-6 border-t-4 border-purple-500">
        <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center">
          <span className="text-2xl mr-2">{subtitle}</span> {title}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {sortedMethods.map(([method, amounts]) => (
            <PaymentMethodCard
              key={method}
              method={method}
              amounts={amounts}
              isCompact={false}
            />
          ))}
        </div>
      </div>
    );
  }

  // Vue en grille compacte
  if (viewMode === 'compact-grid') {
    return (
      <div className="bg-white rounded-xl shadow-md p-6 border-t-4 border-purple-500">
        <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center">
          <span className="text-2xl mr-2">{subtitle}</span> {title}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-3">
          {sortedMethods.map(([method, amounts]) => (
            <PaymentMethodCard
              key={method}
              method={method}
              amounts={amounts}
              isCompact={true}
            />
          ))}
        </div>
      </div>
    );
  }

  // Vue en liste (par défaut)
  return (
    <div className="bg-white rounded-xl shadow-md p-6 border-t-4 border-purple-500">
      <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
        <span className="text-2xl mr-2">{subtitle}</span> {title}
      </h3>
      <div className="space-y-3 max-h-96 overflow-y-auto">
        {sortedMethods.map(([method, amounts]) => (
          <PaymentMethodBadge
            key={method}
            method={method}
            amounts={amounts}
            showBalance={true}
          />
        ))}
      </div>
    </div>
  );
};
