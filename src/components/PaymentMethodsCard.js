import React, { useState, useEffect } from 'react';
import { getPaymentMethodLogo, getStandardizedPaymentName } from '../utils/paymentMethodLogos';
import { Modal } from './Modal';
import '../styles/PaymentMethodDetails.css';

export const PaymentMethodsCard = ({ byPaymentMethod = {} }) => {
  const [selectedMethod, setSelectedMethod] = useState(null);
  const [failedImages, setFailedImages] = useState(new Set());

  useEffect(() => {
    console.log('📊 PaymentMethodsCard received byPaymentMethod:', byPaymentMethod);
  }, [byPaymentMethod]);

  const handleImageError = (logo, methodName) => {
    console.warn(`❌ Logo failed to load for ${methodName}: ${logo}`);
    setFailedImages(prev => new Set([...prev, logo]));
  };

  if (!byPaymentMethod || Object.entries(byPaymentMethod).length === 0) {
    return (
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-8 text-center border border-purple-500/20 backdrop-blur-md">
        <p className="text-slate-400 text-lg">💳 Aucune opération de paiement</p>
      </div>
    );
  }

  const sortedMethods = Object.entries(byPaymentMethod).sort(([a], [b]) => a.localeCompare(b));

  return (
    <>
      <div className="mb-4 px-1">
        <h3 className="text-2xl font-black flex items-center bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
          <span className="text-4xl mr-3 filter drop-shadow-lg">💳</span> Moyens de paiement
        </h3>
      </div>
      <div className="payment-methods-grid">
        {sortedMethods.map(([method, amounts]) => {
          const logo = getPaymentMethodLogo(method);
          const displayName = getStandardizedPaymentName(method);
          const totalAmount = (amounts?.in || 0) + (amounts?.out || 0);
          const imageLoaded = !failedImages.has(logo);

          return (
            <div
              key={method}
              onClick={() => setSelectedMethod({ method, amounts, logo, displayName })}
              className="payment-method-card-clickable"
            >
              <div className="payment-method-card-inner">
                <div className="payment-method-logo-wrapper">
                  {imageLoaded ? (
                    <img
                      src={logo}
                      alt={method}
                      className="payment-method-logo-img"
                      onError={(e) => {
                        handleImageError(logo, method);
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-3xl">💳</div>
                  )}
                </div>
                <h4 className="payment-method-name">{displayName}</h4>
                {totalAmount > 0 && (
                  <p className="payment-method-total">
                    {totalAmount.toLocaleString('fr-FR')} FCFA
                  </p>
                )}
                <p className="payment-method-click-hint">Cliquer pour détails</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal des détails */}
      <Modal
        isOpen={!!selectedMethod}
        onClose={() => setSelectedMethod(null)}
        title={`💳 ${selectedMethod?.displayName || ''}`}
        size="md"
      >
        {selectedMethod && (
          <div className="space-y-4">
            <div className="flex justify-center mb-4">
              <img
                src={selectedMethod.logo}
                alt={selectedMethod.method}
                className="payment-modal-logo"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>

            <div className="space-y-3">
              {selectedMethod.amounts?.in > 0 && (
                <div className="bg-gradient-to-r from-green-900/30 to-emerald-900/30 p-4 rounded-lg border border-green-500/30 backdrop-blur-sm">
                  <p className="text-xs text-green-400 font-semibold uppercase mb-1">📥 Encaissements</p>
                  <p className="text-2xl font-bold text-green-300">
                    + {selectedMethod.amounts.in.toLocaleString('fr-FR')} FCFA
                  </p>
                </div>
              )}

              {selectedMethod.amounts?.out > 0 && (
                <div className="bg-gradient-to-r from-red-900/30 to-rose-900/30 p-4 rounded-lg border border-red-500/30 backdrop-blur-sm">
                  <p className="text-xs text-red-400 font-semibold uppercase mb-1">📤 Décaissements</p>
                  <p className="text-2xl font-bold text-red-300">
                    - {selectedMethod.amounts.out.toLocaleString('fr-FR')} FCFA
                  </p>
                </div>
              )}

              <div className="bg-gradient-to-r from-blue-900/30 to-cyan-900/30 p-4 rounded-lg border border-blue-500/30 backdrop-blur-sm">
                <p className="text-xs text-blue-400 font-semibold uppercase mb-1">💰 Total</p>
                <p className="text-2xl font-bold text-blue-300">
                  {((selectedMethod.amounts?.in || 0) + (selectedMethod.amounts?.out || 0)).toLocaleString('fr-FR')} FCFA
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};
