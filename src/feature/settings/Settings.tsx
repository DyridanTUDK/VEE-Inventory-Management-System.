import React from 'react';
import { Bell, Building2, ChevronRight, LockKeyhole, UserRound } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { AuthenticatedUser, Workspace } from '../../types';

const menuItems = [
  { label: 'My profile', description: 'Name and sign-in details', icon: UserRound },
  { label: 'Notifications', description: 'Email and activity alerts', icon: Bell },
  { label: 'Security', description: 'Password and sign-in', icon: LockKeyhole },
  { label: 'Workspace', description: 'Workspace details and access', icon: Building2 },
];

export const Settings: React.FC<{ workspace: Workspace | null; currentUser?: AuthenticatedUser | null }> = ({ workspace, currentUser }) => {
  const displayName = currentUser?.name || 'Workspace user';
  const email = currentUser?.email || 'No email available';

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-7">
      <div className="mb-5"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#005AAA]">Workspace administration</p><h1 className="mt-1 font-display text-2xl font-extrabold tracking-[-0.05em] text-[#101820]">Settings</h1><p className="mt-1 text-xs text-[#667085]">Manage your account and workspace preferences.</p></div>
      <div className="overflow-hidden rounded-md border border-[#D7DEE7] bg-white shadow-sm lg:grid lg:grid-cols-[245px_minmax(0,1fr)]">
        <aside className="border-b border-[#D7DEE7] bg-[#F8FAFC] p-4 lg:border-b-0 lg:border-r">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#667085]">Settings menu</p>
          <nav className="mt-4 space-y-1" aria-label="Settings sections">
            {menuItems.map(({ label, description, icon: Icon }, index) => <button key={label} type="button" disabled={index !== 0} className={`flex w-full items-center gap-3 border-l-2 px-3 py-3 text-left ${index === 0 ? 'border-[#005AAA] bg-white text-[#101820]' : 'cursor-not-allowed border-transparent text-[#667085] opacity-75'}`}><Icon className={`h-4 w-4 shrink-0 ${index === 0 ? 'text-[#005AAA]' : 'text-[#667085]'}`} /><span className="min-w-0 flex-1"><span className="block text-xs font-bold">{label}</span><span className="mt-0.5 block truncate text-[10px] text-[#98A2B3]">{description}</span></span><ChevronRight className="h-3.5 w-3.5 shrink-0" /></button>)}
          </nav>
        </aside>
        <section className="p-5 sm:p-7 lg:p-9">
          <div className="flex items-start justify-between gap-4 border-b border-[#E7EBF0] pb-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#005AAA]">Account</p><h2 className="mt-1 font-display text-xl font-extrabold tracking-[-0.04em] text-[#101820]">My profile</h2><p className="mt-1 text-xs text-[#667085]">The account used to access this workspace.</p></div><div className="flex h-10 w-10 items-center justify-center rounded-md border border-[#C9DDF0] bg-[#EAF3FB] text-xs font-extrabold text-[#005AAA]">{currentUser?.initials || 'VE'}</div></div>
          <div className="mt-5 max-w-[820px] rounded-md border border-[#D7DEE7] bg-[#FBFCFD] p-4 sm:p-5">
            <div className="flex items-center gap-3 border-b border-[#E7EBF0] pb-4"><div className="flex h-8 w-8 items-center justify-center rounded-md bg-white text-[#005AAA]"><UserRound className="h-4 w-4" /></div><div><h3 className="text-sm font-bold text-[#101820]">Profile details</h3><p className="text-[11px] text-[#667085]">Sign-in details are managed by Firebase Authentication.</p></div></div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2"><div><label htmlFor="profile-name" className="text-xs font-bold text-[#344054]">Full name</label><Input id="profile-name" value={displayName} readOnly className="mt-1.5 h-9 bg-white text-sm" /></div><div><label htmlFor="profile-email" className="text-xs font-bold text-[#344054]">Email address</label><Input id="profile-email" value={email} readOnly className="mt-1.5 h-9 bg-white text-sm" /></div></div>
            <div className="mt-5 flex flex-col justify-between gap-3 border-t border-[#E7EBF0] pt-4 sm:flex-row sm:items-center"><div><p className="text-xs font-bold text-[#344054]">Current workspace</p><p className="mt-1 text-[11px] text-[#667085]">{workspace?.name || 'No workspace selected'}</p></div><Button type="button" disabled className="self-start sm:self-auto">Save changes</Button></div>
          </div>
        </section>
      </div>
    </main>
  );
};
