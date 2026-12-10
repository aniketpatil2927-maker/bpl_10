import React from 'react';
import { RegistrationStatus } from '../types';

export const StatusBadge: React.FC<{ status: RegistrationStatus }> = ({ status }) => {
  const config: Record<RegistrationStatus, { label: string; classes: string }> = {
    pending: {
      label: 'प्रलंबित',
      classes: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    approved: {
      label: 'मंजूर',
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    rejected: {
      label: 'नाकारले',
      classes: 'bg-rose-50 text-rose-700 border-rose-200',
    },
  };

  const current = config[status] || config.pending;
  return (
    <span
      className={`inline-flex items-center justify-center min-w-[66px] px-2.5 py-1 rounded-md text-xs font-bold border font-devanagari ${current.classes}`}
    >
      {current.label}
    </span>
  );
};
