import React from 'react';
import { getPaymentMethodLogo, getStandardizedPaymentName } from '../utils/paymentMethodLogos';
import '../styles/PaymentMethodCard.css';

export const PaymentMethodCard = ({ method, amounts, isCompact = false }) => {
  const logo = getPaymentMethodLogo(method);
  const displayName = getStandardizedPaymentName(method);
  const totalAmount = (amounts?.in || 0) + (amounts?.out || 0);

  if (isCompact) {
    return (
      <div className="payment-card-compact">
        <div className="payment-card-compact-glow"></div>
        <div className="payment-logo-container-compact">
          <div className="payment-logo-frame-compact">
            <img
              src={logo}
              alt={method}
              className="payment-logo-compact"
              onError={(e) => {
                e.target.style.display = 'none';
                e.target.nextSibling.style.display = 'block';
              }}
            />
            <span
              style={{ display: 'none' }}
              className="payment-logo-fallback-compact"
            >
              {method[0]?.toUpperCase()}
            </span>
          </div>
        </div>
        <p className="payment-name-compact">{displayName}</p>
        {totalAmount > 0 && (
          <p className="payment-amount-compact">
            {totalAmount.toLocaleString('fr-FR')} FCFA
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="payment-card-full">
      <div className="payment-card-full-glow"></div>
      <div className="payment-card-content">
        {/* Logo */}
        <div className="payment-logo-container">
          <div className="payment-logo-shine"></div>
          <div className="payment-logo-frame">
            <img
              src={logo}
              alt={method}
              className="payment-logo"
              onError={(e) => {
                e.target.style.display = 'none';
                e.target.nextSibling.style.display = 'block';
              }}
            />
            <span
              style={{ display: 'none' }}
              className="payment-logo-fallback"
            >
              {method[0]?.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Informations */}
        <h3 className="payment-display-name">{displayName}</h3>
        <p className="payment-method-name">{method}</p>

        {/* Montants */}
        {amounts && (
          <div className="payment-amounts">
            {amounts.in > 0 && (
              <div className="payment-amount-in">
                <p className="payment-amount-label">Entrées</p>
                <p className="payment-amount-value">{amounts.in.toLocaleString('fr-FR')} FCFA</p>
              </div>
            )}
            {amounts.out > 0 && (
              <div className="payment-amount-out">
                <p className="payment-amount-label">Sorties</p>
                <p className="payment-amount-value">{amounts.out.toLocaleString('fr-FR')} FCFA</p>
              </div>
            )}
            {amounts.in === 0 && amounts.out === 0 && (
              <p className="payment-amount-empty">Aucune opération</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
