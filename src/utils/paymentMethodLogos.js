// Mapping des moyens de paiement vers leurs logos
export const paymentMethodLogos = {
  'cash': '/cash.png',
  'cash app': '/cash.png',
  'cash garage': '/cash.png',
  'cash sodefitex': '/cash.png',
  'wave': '/wave.png',
  'wave money': '/wave.png',
  'wave garage': '/wave.png',
  'wave sodefitex': '/wave.png',
  'orange money': '/orange_money.png',
  'orange money garage': '/orange_money.png',
  'orange money sodefitex': '/orange_money.png',
  'orange': '/orange_money.png',
  'ria': '/ria.png',
  'western union': '/western_union.png',
  'western_union': '/western_union.png',
  'yas': '/yas.png',
  'yas garage': '/yas.png',
  'yas sodefitex': '/yas.png',
  'yass': '/yas.png',
  'yass app': '/yas.png',
  'yass sodefitex': '/yas.png',
  'moneygram': '/money_gram.png',
  'money gram': '/money_gram.png',
  'kpay': '/kpay.png',
  'kpay garage': '/kpay.png',
  'kpay sodefitex': '/kpay.png',
  'point touch': '/point_touch.svg',
  'point touch garage': '/point_touch.svg',
  'point touch sodefitex': '/point_touch.svg',
  'touchpoint': '/point_touch.svg',
  'touchpoint garage': '/point_touch.svg',
  'touchpoint sodifit': '/point_touch.svg',
  'touch point': '/point_touch.svg',
  'touch point garage': '/point_touch.svg',
  'touch point sodefitex': '/point_touch.svg',
  'pointe': '/point_touch.svg',
  'pointe garage': '/point_touch.svg',
  'pointe sodefitex': '/point_touch.svg',
  'default': '/cash.png',
};

// Fonction pour obtenir le logo
/**
 * @param {string} [methodName] - Le nom de la méthode de paiement
 * @returns {string} - Le chemin du logo
 */
export const getPaymentMethodLogo = (methodName) => {
  if (!methodName) return paymentMethodLogos.default;
  const normalized = methodName.toLowerCase().trim();
  return paymentMethodLogos[normalized] || paymentMethodLogos.default;
};

// Fonction pour obtenir le nom standardisé
/**
 * @param {string} [methodName] - Le nom de la méthode de paiement
 * @returns {string} - Le nom standardisé
 */
export const getStandardizedPaymentName = (methodName) => {
  if (!methodName) return 'Autre';
  const normalized = methodName.toLowerCase().trim();
  const displayNames = {
    'cash': '💵 Cash',
    'cash app': '💵 Cash',
    'wave': '🌊 Wave',
    'wave money': '🌊 Wave',
    'wave sodefitex': '🌊 Wave Sodefitex',
    'orange money': '🟠 Orange Money',
    'orange money garage': '🟠 Orange Money Garage',
    'orange money sodefitex': '🟠 Orange Money Sodefitex',
    'orange': '🟠 Orange Money',
    'ria': '🏷️ Ria',
    'western union': '🤝 Western Union',
    'western_union': '🤝 Western Union',
    'yas': '💛 Yas',
    'yas garage': '💛 Yas Garage',
    'yas sodefitex': '💛 Yas Sodefitex',
    'yass': '💛 Yas',
    'yass app': '💛 Yas',
    'yass sodefitex': '💛 Yas Sodefitex',
    'moneygram': '💰 MoneyGram',
    'money gram': '💰 MoneyGram',
    'kpay': '📱 Kpay',
    'kpay garage': '📱 Kpay Garage',
    'kpay sodefitex': '📱 Kpay Sodefitex',
    'point touch': '🎯 Point Touch',
    'point touch garage': '🎯 Point Touch Garage',
    'point touch sodefitex': '🎯 Point Touch Sodefitex',
    'touchpoint': '🎯 Point Touch',
    'touchpoint garage': '🎯 Point Touch Garage',
    'touchpoint sodifit': '🎯 Point Touch Sodefitex',
    'touch point': '🎯 Point Touch',
    'touch point garage': '🎯 Point Touch Garage',
    'touch point sodefitex': '🎯 Point Touch Sodefitex',
    'pointe': '🎯 Point Touch',
    'pointe garage': '🎯 Point Touch Garage',
    'pointe sodefitex': '🎯 Point Touch Sodefitex',
  };

  return displayNames[normalized] || methodName;
};
