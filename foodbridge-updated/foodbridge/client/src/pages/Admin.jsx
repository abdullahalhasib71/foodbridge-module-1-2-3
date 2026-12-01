import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import { useLang } from '../lib/i18n.jsx';
import { useAction } from '../lib/hooks.js';
import { ROLES } from '../lib/constants.js';
import { Empty, ErrorState, Spinner } from '../components/ui.jsx';

function UserRow({ u }) {
  const { L, date } = useLang();
  const update = useAction(`/admin/users/${u._id}`, { method: 'PATCH', invalidate: [['admin', 'users']], success: (r) => L(`${r.user.name} is now ${r.user.status}.`, `${r.user.name} এর অবস্থা পরিবর্তিত।`) });
  const r = ROLES[u.role];
  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-medium">{u.orgName ? `${u.orgName} (${u.name})` : u.name}</p>
        <p className="text-sm text-muted">{L(r.en, r.bn)}, {u.phone}{u.address?.area ? `, ${u.address.area}` : ''}, {L('joined', 'যোগদান')} {date(u.createdAt)}</p>
      </div>
      <div className="flex gap-2">
        {u.status !== 'verified' && <button className="btn-primary py-2 text-sm" onClick={() => update.mutate({ status: 'verified' })} disabled={update.isPending}>{L('Verify', 'যাচাই করুন')}</button>}
        {u.status !== 'suspended' && <button className="btn-danger py-2 text-sm" onClick={() => update.mutate({ status: 'suspended' })} disabled={update.isPending}>{L('Suspend', 'স্থগিত')}</button>}
        {u.status === 'suspended' && <button className="btn-secondary py-2 text-sm" onClick={() => update.mutate({ status: 'pending' })}>{L('Restore', 'ফিরিয়ে দিন')}</button>}
      </div>
    </li>
  );
}

function ExpenseRow({ e }) {
  const { L, num } = useLang();
  const decide = useAction(`/expenses/${e._id}`, { method: 'PATCH', invalidate: [['admin', 'expenses']] });
  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-medium">৳{num(e.amount)} <span className="font-normal text-muted">{e.mode}, {e.user?.name} ({e.user?.phone})</span></p>
        <p className="text-sm text-muted">{e.donation?.title}{e.note ? `. ${e.note}` : ''}</p>
      </div>
      {e.status === 'pending' ? (
        <div className="flex gap-2">
          <button className="btn-primary py-2 text-sm" onClick={() => decide.mutate({ status: 'approved' })}>{L('Approve', 'অনুমোদন')}</button>
          <button className="btn-danger py-2 text-sm" onClick={() => decide.mutate({ status: 'rejected' })}>{L('Reject', 'বাতিল')}</button>
        </div>
      ) : (
        <span className={`text-sm font-medium ${e.status === 'approved' ? 'text-leaf' : 'text-chili-dark'}`}>{e.status === 'approved' ? L('Approved', 'অনুমোদিত') : L('Rejected', 'বাতিল')}</span>
      )}
    </li>
  );
}

export default function Admin() {
  const { L, num } = useLang();
  const [tab, setTab] = useState('pending');
  const users = useQuery({ queryKey: ['admin', 'users', tab], queryFn: () => api(`/admin/users${tab === 'all' ? '' : `?status=${tab}`}`), enabled: tab !== 'expenses' });
  const expenses = useQuery({ queryKey: ['admin', 'expenses'], queryFn: () => api('/expenses'), enabled: tab === 'expenses' });

  const tabs = [
    ['pending', L('Waiting for verification', 'যাচাইয়ের অপেক্ষায়')],
    ['suspended', L('Suspended', 'স্থগিত')],
    ['all', L('All accounts', 'সব অ্যাকাউন্ট')],
    ['expenses', L('Transport costs', 'যাতায়াত খরচ')],
  ];
  const q = tab === 'expenses' ? expenses : users;

  return (
    <div className="wrap max-w-4xl py-8">
      <h1 className="page-title">{L('Administration', 'প্রশাসন')}</h1>
      <div className="mt-6 flex flex-wrap gap-2 border-b border-line" role="tablist">
        {tabs.map(([v, label]) => (
          <button key={v} role="tab" aria-selected={tab === v} onClick={() => setTab(v)} className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${tab === v ? 'border-leaf text-leaf-dark' : 'border-transparent text-muted hover:text-ink'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'expenses' && expenses.data && (
        <p className="mt-4 text-muted">{L(`Approved so far: ৳${expenses.data.approvedTotal}`, `এ পর্যন্ত অনুমোদিত: ৳${num(expenses.data.approvedTotal)}`)}</p>
      )}

      <div className="mt-2">
        {q.isLoading ? <Spinner /> : q.error ? <ErrorState error={q.error} /> : q.data.items.length ? (
          <ul className="divide-y divide-line">
            {tab === 'expenses' ? q.data.items.map((e) => <ExpenseRow key={e._id} e={e} />) : q.data.items.filter((u) => u.role !== 'admin').map((u) => <UserRow key={u._id} u={u} />)}
          </ul>
        ) : (
          <div className="mt-6"><Empty title={L('Nothing here', 'এখানে কিছু নেই')}>{tab === 'pending' ? L('New organizations and volunteers appear here for review.', 'নতুন সংগঠন ও স্বেচ্ছাসেবক এখানে দেখা যাবে।') : null}</Empty></div>
        )}
      </div>
    </div>
  );
}
