import React, { useState } from 'react';
import { Modal } from './Modal';
import { getPaymentMethodLogo } from '../utils/paymentMethodLogos';
import { exportToExcel, exportToPDF, exportSummaryToPDF } from '../utils/exportUtils';

const formatTime = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleString('fr-FR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
};

export const EmployeeOperationsTable = ({ operations = [] }) => {
  const [selectedOp, setSelectedOp] = useState(null);

  // Calculer totaux et par moyen de paiement pour l'export résumé
  const totals = operations.reduce((acc, op) => {
    if (op.type === 'in') acc.totalIn += op.amount;
    else acc.totalOut += op.amount;
    return acc;
  }, { totalIn: 0, totalOut: 0 });

  const byPaymentMethod = operations.reduce((acc, op) => {
    const name = op.expand?.payment_method?.name || 'N/A';
    if (!acc[name]) acc[name] = { in: 0, out: 0 };
    if (op.type === 'in') acc[name].in += op.amount;
    else acc[name].out += op.amount;
    return acc;
  }, {});

  const handleExportExcel = () => {
    try {
      const date = new Date().toISOString().split('T')[0];
      const filename = `operations-employee-${date}.xlsx`;
      exportToExcel(operations, filename);
    } catch (err) {
      alert('Erreur export Excel: ' + err.message);
    }
  };

  const handleExportPDF = () => {
    try {
      const date = new Date().toISOString().split('T')[0];
      const filename = `operations-employee-${date}.pdf`;
      const title = `Rapport des opérations - ${new Date().toLocaleDateString('fr-FR')}`;
      exportToPDF(operations, title, filename);
    } catch (err) {
      alert('Erreur export PDF: ' + err.message);
    }
  };

  const handleExportSummaryPDF = () => {
    try {
      const date = new Date().toISOString().split('T')[0];
      const filename = `resume-employee-${date}.pdf`;
      exportSummaryToPDF(totals, byPaymentMethod, filename);
    } catch (err) {
      alert('Erreur export résumé PDF: ' + err.message);
    }
  };

  if (operations.length === 0) {
    return (
      <div className="space-y-4">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xl font-bold text-white flex items-center">
            <span className="text-3xl mr-3">📋</span> Historique des opérations
          </h3>
          <div className="flex items-center gap-3">
            <button
              onClick={handleExportExcel}
              className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg hover:from-green-600 hover:to-emerald-600 transition-all duration-300 font-bold text-sm transform hover:scale-105 shadow-lg shadow-green-500/50 hover:shadow-green-500/75 flex items-center gap-2"
            >
              📊 Excel
            </button>
            <button
              onClick={handleExportPDF}
              className="px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-lg hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 font-bold text-sm transform hover:scale-105 shadow-lg shadow-blue-500/50 hover:shadow-blue-500/75 flex items-center gap-2"
            >
              📄 PDF
            </button>
            <button
              onClick={handleExportSummaryPDF}
              className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-lg hover:from-indigo-600 hover:to-purple-600 transition-all duration-300 font-bold text-sm transform hover:scale-105 shadow-lg shadow-indigo-500/50 hover:shadow-indigo-500/75 flex items-center gap-2"
            >
              📈 Résumé PDF
            </button>
          </div>
        </div>
        <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-12 text-center border border-purple-500/20 backdrop-blur-md">
          <p className="text-slate-400 text-lg">📭 Aucune opération pour le moment</p>
          <p className="text-slate-500 text-sm mt-2">Les opérations apparaîtront ici</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-xl font-bold text-white flex items-center">
          <span className="text-3xl mr-3">📋</span> Historique des opérations
        </h3>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportExcel}
            className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg hover:from-green-600 hover:to-emerald-600 transition-all duration-300 font-bold text-sm transform hover:scale-105 shadow-lg shadow-green-500/50 hover:shadow-green-500/75 flex items-center gap-2"
          >
            📊 Excel
          </button>
          <button
            onClick={handleExportPDF}
            className="px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-lg hover:from-blue-600 hover:to-indigo-600 transition-all duration-300 font-bold text-sm transform hover:scale-105 shadow-lg shadow-blue-500/50 hover:shadow-blue-500/75 flex items-center gap-2"
          >
            📄 PDF
          </button>
          <button
            onClick={handleExportSummaryPDF}
            className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-lg hover:from-indigo-600 hover:to-purple-600 transition-all duration-300 font-bold text-sm transform hover:scale-105 shadow-lg shadow-indigo-500/50 hover:shadow-indigo-500/75 flex items-center gap-2"
          >
            📈 Résumé PDF
          </button>
        </div>
      </div>

      <div className="bg-gradient-to-br from-slate-800/90 via-slate-900/90 to-slate-800/90 rounded-2xl shadow-2xl overflow-hidden border border-slate-600/50 backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gradient-to-r from-slate-700 via-slate-800 to-slate-700 border-b border-slate-600/50">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-bold text-cyan-300 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-4 text-left text-sm font-bold text-cyan-300 uppercase tracking-wider">
                  Montant
                </th>
                <th className="px-6 py-4 text-left text-sm font-bold text-cyan-300 uppercase tracking-wider">
                  Moyen de paiement
                </th>
                <th className="px-6 py-4 text-left text-sm font-bold text-cyan-300 uppercase tracking-wider">
                  Description
                </th>
                <th className="px-6 py-4 text-left text-sm font-bold text-cyan-300 uppercase tracking-wider">
                  Heure
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/30">
              {operations
                .sort((a, b) => new Date(b.date) - new Date(a.date))
                .map((op, idx) => (
                <tr
                  key={op.id}
                  className={`transition duration-200 ${
                    idx % 2 === 0 ? 'bg-slate-800/40' : 'bg-slate-700/30'
                  } hover:bg-slate-700/60 border-b border-slate-600/30`}
                >
                  <td className="px-6 py-4 text-sm">
                    <span
                      className={`inline-flex items-center px-4 py-2 rounded-full text-xs font-bold ${
                        op.type === 'in'
                          ? 'bg-gradient-to-r from-green-900/40 to-emerald-900/40 text-green-300 border border-green-500/30'
                          : 'bg-gradient-to-r from-red-900/40 to-rose-900/40 text-red-300 border border-red-500/30'
                      }`}
                    >
                      {op.type === 'in' ? '💚 ENCAISSEMENT' : '❤️ DÉCAISSEMENT'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm font-bold">
                    <span className={`text-lg ${op.type === 'in' ? 'text-green-400' : 'text-red-400'}`}>
                      {op.type === 'in' ? '+' : '-'}{op.amount.toLocaleString('fr-FR')}
                    </span>
                    <span className="text-slate-500 text-xs ml-1">FCFA</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-300 font-semibold">
                    <div className="flex items-center gap-2">
                      <img
                        src={getPaymentMethodLogo(op.expand?.payment_method?.name)}
                        alt={op.expand?.payment_method?.name}
                        className="w-6 h-6 object-contain rounded"
                        onError={(e) => {
                          e.target.style.display = 'none';
                        }}
                      />
                      {op.expand?.payment_method?.name || 'N/A'}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-400">
                    {op.description ? (
                      <button
                        onClick={() => setSelectedOp(op)}
                        className="text-cyan-400 hover:text-cyan-300 font-semibold hover:underline transition"
                      >
                        📖 Lire la description
                      </button>
                    ) : (
                      <span className="text-slate-600 italic">Pas de description</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-400 font-mono">
                    {formatTime(op.created)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="bg-gradient-to-r from-slate-700/80 via-slate-800/80 to-slate-700/80 px-6 py-3 border-t border-slate-600/50">
          <p className="text-sm text-slate-400">
            📊 <span className="font-bold text-slate-300">{operations.length}</span> opération{operations.length > 1 ? 's' : ''} aujourd'hui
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
                <p className={`text-lg font-bold ${selectedOp.type === 'in' ? 'text-green-400' : 'text-red-400'}`}>
                  {selectedOp.type === 'in' ? '💚 Encaissement' : '❤️ Décaissement'}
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
              <div className="col-span-2">
                <p className="text-xs text-slate-400 uppercase font-semibold">Heure</p>
                <p className="text-lg font-bold text-slate-200">
                  {formatTime(selectedOp.created)}
                </p>
              </div>
            </div>
            <div className="bg-gradient-to-br from-slate-700/40 to-slate-800/40 p-4 rounded-lg border border-slate-600/50">
              <p className="text-xs text-slate-400 uppercase font-semibold mb-2">Description complète</p>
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