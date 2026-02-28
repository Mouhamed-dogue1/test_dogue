import React from 'react';

export const StatCard = ({ label, value, icon: Icon, color = 'blue' }) => {
  const colorClasses = {
    blue: 'from-blue-500 to-cyan-500 bg-blue-900/50',
    green: 'from-green-500 to-emerald-500 bg-green-900/50',
    red: 'from-red-500 to-rose-500 bg-red-900/50',
    indigo: 'from-indigo-500 to-purple-500 bg-indigo-900/50',
    purple: 'from-purple-500 to-pink-500 bg-purple-900/50',
  };

  const bgColor = colorClasses[color] || colorClasses.blue;
  const textColor = {
    blue: 'text-cyan-300',
    green: 'text-green-300',
    red: 'text-red-300',
    indigo: 'text-indigo-300',
    purple: 'text-purple-300',
  }[color] || 'text-cyan-300';

  const borderColor = {
    blue: 'border-blue-500/50',
    green: 'border-green-500/50',
    red: 'border-red-500/50',
    indigo: 'border-indigo-500/50',
    purple: 'border-purple-500/50',
  }[color] || 'border-blue-500/50';

  return (
    <div className={`bg-slate-800/50 border ${borderColor} rounded-xl shadow-lg p-6 hover:shadow-2xl transition duration-200 backdrop-blur-sm`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-slate-300 text-sm font-bold uppercase tracking-wider">{label}</p>
          <p className={`text-2xl sm:text-3xl font-black ${textColor} mt-2`}>
            {typeof value === 'number' && value > 1000
              ? `${(value / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })}k`
              : value}
          </p>
        </div>
        {Icon && (
          <div className={`${bgColor} rounded-full p-3`}>
            <Icon className={`w-6 h-6 text-${color}-300`} />
          </div>
        )}
      </div>
    </div>
  );
};
