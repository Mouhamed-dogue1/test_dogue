import React from 'react';
import { PaymentMethodBadge } from './PaymentMethodBadge';

export const PaymentMethodsGrid = ({ byPaymentMethod, title = "Moyens de paiement", subtitle = "💳" }) => {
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

  return (
    <div className="bg-white rounded-xl shadow-md p-6 border-t-4 border-purple-500">
      <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
        <span className="text-2xl mr-2">{subtitle}</span> {title}
      </h3>
      <div className="space-y-3 max-h-96 overflow-y-auto">
        {Object.entries(byPaymentMethod)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([method, amounts]) => (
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
