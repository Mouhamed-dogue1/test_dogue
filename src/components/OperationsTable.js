import React, { useState, Fragment } from 'react';
import { Modal } from './Modal';
import { getPaymentMethodLogo } from '../utils/paymentMethodLogos';

const formatTime = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleString('fr-FR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
};

export const OperationsTable = ({ operations = [], groupByEmployee = false, employeeNameMap = {} }) => {
  const [selectedOp, setSelectedOp] = useState(null);
  const [expandedMethods, setExpandedMethods] = useState(new Set());

  // Grouper les opérations par moyen de paiement ou employé selon le mode
  const groupedOperations = operations.reduce((groups, op) => {
    const groupKey = groupByEmployee 
      ? (op.expand?.employee?.name || 'N/A') 
      : (op.expand?.payment_method?.name || 'N/A');
    
    if (!groups[groupKey]) {
      groups[groupKey] = {
        method: groupByEmployee ? op.expand?.employee : op.expand?.payment_method,
        operations: [],
        totalIn: 0,
        totalOut: 0,
        count: 0
      };
    }
    groups[groupKey].operations.push(op);
    groups[groupKey].count++;
    if (op.type === 'in') {
      groups[groupKey].totalIn += op.amount;
    } else {
      groups[groupKey].totalOut += op.amount;
    }
    return groups;
  }, {});

  // Trier les groupes par clé
  const sortedGroups = Object.entries(groupedOperations).sort(([a], [b]) => a.localeCompare(b));

  if (operations.length === 0) {
    return (
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-12 text-center border border-purple-500/20 backdrop-blur-md">
        <p className="text-slate-400 text-lg">📭 Aucune opération pour le moment</p>
        <p className="text-slate-500 text-sm mt-2">Les opérations apparaîtront ici</p>
      </div>
    );
  }

  const toggleExpanded = (methodName) => {
    const newExpanded = new Set(expandedMethods);
    if (newExpanded.has(methodName)) {
      newExpanded.delete(methodName);
    } else {
      newExpanded.add(methodName);
    }
    setExpandedMethods(newExpanded);
  };

  return (
    <>
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl shadow-2xl overflow-hidden border border-purple-500/20 backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gradient-to-r from-slate-700 to-slate-800 border-b border-purple-500/20">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-purple-300 uppercase tracking-wider">
                  {groupByEmployee ? '👤 Employé' : '💳 Moyen de paiement'}
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-purple-300 uppercase tracking-wider">📊 Opérations</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-purple-300 uppercase tracking-wider">💚 Encaissements</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-purple-300 uppercase tracking-wider">❤️ Décaissements</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-purple-300 uppercase tracking-wider">⚖️ Solde</th>
                {!groupByEmployee && (
                  <th className="px-6 py-4 text-left text-xs font-bold text-purple-300 uppercase tracking-wider">👤 Employé(s)</th>
                )}
                <th className="px-6 py-4 text-left text-xs font-bold text-purple-300 uppercase tracking-wider">📋 Détails</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700">
              {sortedGroups.map(([methodName, group], idx) => (
                <Fragment key={methodName}>
                  <tr 
                    className={`transition duration-200 cursor-pointer ${
                      idx % 2 === 0 ? 'bg-slate-800/30' : 'bg-slate-700/20'
                    } hover:bg-slate-700/40 border-b border-slate-700/50`}
                    onClick={() => toggleExpanded(methodName)}
                  >
                    <td className="px-6 py-4 text-sm font-bold text-slate-200">
                      <div className="flex items-center gap-3">
                        <span className={`text-lg transform transition-transform ${expandedMethods.has(methodName) ? 'rotate-90' : ''}`}>▶</span>
                        {groupByEmployee ? (
                          <>
                            <span className="text-xl">👤</span>
                            {methodName}
                          </>
                        ) : (
                          <>
                            <img
                              src={getPaymentMethodLogo(methodName)}
                              alt={methodName}
                              className="w-6 h-6 object-contain rounded"
                              onError={(e) => {
                                e.target.style.display = 'none';
                              }}
                            />
                            {methodName}
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300 font-semibold">
                      {group.count} opération{group.count > 1 ? 's' : ''}
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-green-400">
                      +{group.totalIn.toLocaleString('fr-FR')} FCFA
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-red-400">
                      -{group.totalOut.toLocaleString('fr-FR')} FCFA
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-slate-200">
                      <span className={`${group.totalIn - group.totalOut >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {(group.totalIn - group.totalOut).toLocaleString('fr-FR')} FCFA
                      </span>
                    </td>
                    {!groupByEmployee && (
                      <td className="px-6 py-4 text-sm">
                        <div className="flex flex-wrap gap-2">
                          {[...new Set(group.operations.map(op => op.expand?.employee?.name).filter(Boolean))].map((empName, idx) => (
                            <span key={idx} className="inline-flex items-center px-2 py-1 rounded text-xs font-semibold bg-blue-900/40 text-blue-300 border border-blue-500/30">
                              👤 {empName}
                            </span>
                          ))}
                        </div>
                      </td>
                    )}
                    <td className="px-6 py-4 text-sm">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleExpanded(methodName);
                        }}
                        className="text-cyan-400 hover:text-cyan-300 font-semibold hover:underline transition"
                      >
                        {expandedMethods.has(methodName) ? '🔽 Masquer' : '🔼 Afficher'}
                      </button>
                    </td>
                  </tr>
                  
                  {/* Détails des opérations individuelles */}
                  {expandedMethods.has(methodName) && (
                    <tr>
                      <td colSpan="6" className="px-0 py-0">
                        <div className="bg-slate-900/50 border-t border-slate-600">
                          <table className="w-full">
                            <thead className="bg-slate-800/50">
                              <tr>
                                <th className="px-8 py-2 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">📊 Type</th>
                                <th className="px-8 py-2 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">💵 Montant</th>
                                <th className="px-8 py-2 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">📝 Description</th>
                                <th className="px-8 py-2 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">👤 Employé</th>
                                <th className="px-8 py-2 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">🕒 Heure</th>
                              </tr>
                            </thead>
                            <tbody>
                              {group.operations
                                .sort((a, b) => new Date(b.date) - new Date(a.date))
                                .map((op) => (
                                <tr key={op.id} className="border-b border-slate-700/30 hover:bg-slate-800/20">
                                  <td className="px-8 py-3 text-sm">
                                    <span
                                      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                                        op.type === 'in'
                                          ? 'bg-gradient-to-r from-green-900/40 to-emerald-900/40 text-green-300 border border-green-500/30'
                                          : 'bg-gradient-to-r from-red-900/40 to-rose-900/40 text-red-300 border border-red-500/30'
                                      }`}
                                    >
                                      {op.type === 'in' ? '✅ ENTRÉE' : '❌ SORTIE'}
                                    </span>
                                  </td>
                                  <td className="px-8 py-3 text-sm font-bold text-slate-200">
                                    <span className={`text-base ${op.type === 'in' ? 'text-green-400' : 'text-red-400'}`}>
                                      {op.type === 'in' ? '+' : '-'}{op.amount.toLocaleString('fr-FR')}
                                    </span>
                                    <span className="text-slate-500 text-xs ml-1">FCFA</span>
                                  </td>
                                  <td className="px-8 py-3 text-sm text-slate-400">
                                    {op.description ? (
                                      <button
                                        onClick={() => setSelectedOp(op)}
                                        className="text-cyan-400 hover:text-cyan-300 font-semibold hover:underline transition"
                                      >
                                        📖 Lire
                                      </button>
                                    ) : (
                                      <span className="text-slate-600 italic">Pas de description</span>
                                    )}
                                  </td>
                                  <td className="px-8 py-3 text-sm">
                                    <div className="flex items-center gap-2">
                                      <span className="text-lg">👤</span>
                                      <span className="font-semibold text-slate-300">
                                        {employeeNameMap[op.employee] || op.expand?.employee?.name || 'N/A'}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="px-8 py-3 text-sm text-slate-400">
                                    {formatTime(op.created)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <div className="bg-gradient-to-r from-slate-700 to-slate-800 px-6 py-3 border-t border-slate-600">
          <p className="text-xs text-slate-400">
            📊 Total: <span className="font-bold text-slate-300">{operations.length}</span> opération(s) • 
            <span className="font-bold text-slate-300 ml-4">{sortedGroups.length}</span> {groupByEmployee ? 'employé(s)' : 'moyen(s) de paiement'}
          </p>
        </div>
      </div>

      {/* Modal pour afficher la description */}
      <Modal
        isOpen={!!selectedOp}
        onClose={() => setSelectedOp(null)}
        title="📝 Description de l'opération"
        size="md"
      >
        {selectedOp && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-400 uppercase font-semibold">Type</p>
                <p className={`text-lg font-bold ${
                  selectedOp.type === 'in' ? 'text-green-400' : 'text-red-400'
                }`}>
                  {selectedOp.type === 'in' ? '✅ Encaissement' : '❌ Décaissement'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400 uppercase font-semibold">Montant</p>
                <p className="text-lg font-bold text-slate-200">
                  {selectedOp.amount.toLocaleString('fr-FR')} FCFA
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400 uppercase font-semibold">Moyen de paiement</p>
                <p className="text-lg font-bold text-slate-200">
                  {selectedOp.expand?.payment_method?.name || 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400 uppercase font-semibold">Employé</p>
                <p className="text-lg font-bold text-slate-200">
                  {selectedOp.expand?.employee?.name || 'N/A'}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-slate-400 uppercase font-semibold">Heure</p>
                <p className="text-lg font-bold text-slate-200">
                  {formatTime(selectedOp.created)}
                </p>
              </div>
            </div>
            <div className="bg-gradient-to-br from-slate-700/40 to-slate-800/40 p-4 rounded-lg border border-slate-600/50">
              <p className="text-xs text-slate-400 uppercase font-semibold mb-2">Description</p>
              <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">
                {selectedOp.description}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};
