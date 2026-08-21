import React from 'react';
import veeLogo from '../../assets/images/vee-logo.png';

export const VeeLogo: React.FC<{ compact?: boolean; light?: boolean }> = ({ compact = false, light = false }) => (
  <div className="flex items-center gap-2.5"><div className={light ? 'rounded-lg bg-[#FAF9F4] px-2.5 py-2 shadow-sm' : 'rounded-md'}><img src={veeLogo} alt="Vee - Save and Safety" className={`${compact ? 'w-[74px]' : 'w-[118px]'} h-auto`} /></div>{!compact && <p className={`text-[9px] font-bold uppercase tracking-[0.16em] ${light ? 'text-white/45' : 'text-[#667085]'}`}>Inventory ERP</p>}</div>
);
