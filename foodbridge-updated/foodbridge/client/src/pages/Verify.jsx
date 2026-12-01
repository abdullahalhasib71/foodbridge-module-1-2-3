import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import { useLang } from '../lib/i18n.jsx';
import { ROLES, STATUSES } from '../lib/constants.js';
import { ErrorState, Spinner } from '../components/ui.jsx';

export default function Verify() {
  const { id } = useParams();
  const { L, num, date } = useLang();
  const { data: v, isLoading, error } = useQuery({ queryKey: ['verify', id], queryFn: () => api(`/public/volunteers/${id}`) });

  if (isLoading) return <div className="wrap"><Spinner /></div>;
  if (error) return <div className="wrap max-w-xl py-10"><ErrorState error={error} /></div>;

  const ok = v.status === 'verified';
  const r = ROLES[v.role];

  return (
    <div className="wrap max-w-xl py-10">
      <div className={`rounded-3xl p-6 sm:p-8 ${ok ? 'bg-gradient-to-br from-brand via-teal to-lilac text-white shadow-lift' : 'bg-chili-soft text-chili-dark'}`}>
        <div className="flex items-center gap-3">
          <span className={`grid h-12 w-12 place-items-center rounded-full ${ok ? 'bg-white text-leaf' : 'bg-chili text-white'}`} aria-hidden="true">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="3">{ok ? <path d="M5 12l5 5L20 7" /> : <path d="M6 6l12 12M18 6L6 18" />}</svg>
          </span>
          <p className="font-display text-2xl font-bold">{ok ? L('Verified volunteer', 'যাচাইকৃত স্বেচ্ছাসেবক') : L('Not verified', 'যাচাইকৃত নয়')}</p>
        </div>
        <p className="mt-6 font-display text-4xl font-bold">{v.name}</p>
        <p className={ok ? 'text-white/85' : ''}>{L(r.en, r.bn)}{v.orgName ? `, ${v.orgName}` : ''}{v.district ? `, ${v.district}` : ''}</p>
      </div>

      <dl className="mt-6 divide-y divide-line">
        <div className="flex justify-between py-3"><dt className="text-muted">{L('Deliveries completed', 'সম্পন্ন বিতরণ')}</dt><dd className="font-medium">{num(v.completed)}</dd></div>
        <div className="flex justify-between py-3"><dt className="text-muted">{L('Member since', 'সদস্য')}</dt><dd className="font-medium">{date(v.memberSince, { month: 'long', year: 'numeric' })}</dd></div>
        <div className="py-3">
          <dt className="text-muted">{L('Carrying right now', 'এখন যা বহন করছেন')}</dt>
          <dd className="mt-1 font-medium">
            {v.activeTask
              ? `${v.activeTask.title}, ${L(`${v.activeTask.servings} servings`, `${num(v.activeTask.servings)} জনের`)}, ${v.activeTask.area} (${L(STATUSES[v.activeTask.status].en, STATUSES[v.activeTask.status].bn)})`
              : L('No active delivery', 'এখন কোনো বিতরণ নেই')}
          </dd>
        </div>
      </dl>
      <p className="mt-6 text-sm text-muted">{L('This page is generated live by FoodBridge from the QR code on the volunteer’s ID card.', 'স্বেচ্ছাসেবকের আইডি কার্ডের QR কোড থেকে এই পাতা সরাসরি তৈরি।')}</p>
    </div>
  );
}
