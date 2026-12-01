import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { useLang } from '../lib/i18n.jsx';
import { ROLES } from '../lib/constants.js';
import DonationRow from '../components/DonationRow.jsx';
import { Empty, ErrorState, Notice, Spinner } from '../components/ui.jsx';

const ACTIVE = ['available', 'claimed', 'assigned', 'picked_up'];

export default function Dashboard() {
  const { user, isVerified } = useAuth();
  const { L, num, date } = useLang();
  const mine = useQuery({ queryKey: ['donations', 'mine'], queryFn: () => api('/donations/mine'), refetchInterval: 30_000 });
  const stats = useQuery({ queryKey: ['stats', 'me'], queryFn: () => api('/stats/me') });
  const collector = ['partner', 'volunteer'].includes(user.role);
  const expenses = useQuery({ queryKey: ['expenses', 'mine'], queryFn: () => api('/expenses/mine'), enabled: collector });

  const items = mine.data?.items ?? [];
  const active = items.filter((d) => ACTIVE.includes(d.status));
  const past = items.filter((d) => !ACTIVE.includes(d.status));
  const r = ROLES[user.role];

  const actions = {
    donor: [['/donations/new', L('Share extra food', 'বাড়তি খাবার দিন'), true], ['/events', L('Register an event', 'অনুষ্ঠান নিবন্ধন')]],
    operator: [['/donations/new', L('Post for a caller', 'ফোনকারীর পক্ষে পোস্ট'), true], ['/events', L('Events', 'অনুষ্ঠান')]],
    partner: [['/browse', L('Find food to claim', 'দাবি করার মতো খাবার'), true], ['/hotspots', L('Hotspots', 'প্রয়োজনের স্থান')]],
    volunteer: [['/browse?status=claimed', L('Deliveries that need you', 'যে খাবার পৌঁছাতে হবে'), true], ['/events', L('Upcoming events', 'আসন্ন অনুষ্ঠান')], ['/id-card', L('My volunteer ID', 'আমার আইডি')]],
    admin: [['/admin', L('Review accounts', 'অ্যাকাউন্ট যাচাই'), true], ['/browse', L('All open food', 'সব খাবার')]],
  }[user.role];

  const s = stats.data;
  const figures = user.role === 'donor' || user.role === 'operator'
    ? [[s?.total, L('donations posted', 'টি দান')], [s?.meals, L('servings delivered', 'জনের খাবার পৌঁছেছে')], [s?.active, L('in progress', 'চলমান')]]
    : [[s?.delivered, L('deliveries done', 'টি বিতরণ')], [s?.meals, L('servings delivered', 'জনের খাবার পৌঁছেছে')], [s?.active, L('in progress', 'চলমান')]];

  return (
    <div className="wrap py-8">
      <div className="mesh -mx-4 -mt-8 mb-2 rounded-b-[2rem] px-4 pb-6 pt-8 sm:-mx-6 sm:px-6">
      <p className="text-sm text-muted">{L(r.en, r.bn)}{user.orgName ? `, ${user.orgName}` : ''}</p>
      <h1 className="page-title mt-1">{L(`Hi, ${user.name.split(' ')[0]}`, `স্বাগতম, ${user.name.split(' ')[0]}`)}</h1>

      <div className="mt-6 space-y-3">
        {!isVerified && (
          <Notice tone="warn">{L('Your account is waiting for verification. An administrator will review it soon; you will get a notification when it is approved.', 'আপনার অ্যাকাউন্ট যাচাইয়ের অপেক্ষায়। অনুমোদন হলে নোটিফিকেশন পাবেন।')}</Notice>
        )}
        {!user.location && user.role !== 'admin' && (
          <Notice>
            {L('Add your location so FoodBridge can alert you about food nearby and fill in your pickup point.', 'আপনার অবস্থান দিন, যাতে কাছের খাবারের খবর পান।')}{' '}
            <Link to="/profile" className="font-semibold underline">{L('Set location', 'অবস্থান দিন')}</Link>
          </Notice>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        {actions.map(([to, label, primary]) => <Link key={to} to={to} className={primary ? 'btn-primary' : 'btn-secondary'}>{label}</Link>)}
      </div>
      </div>

      {user.role !== 'admin' && (
        <dl className="mt-10 grid grid-cols-3 gap-3 sm:gap-5">
          {figures.map(([n, label], i) => (
            <div key={label} className={`relative overflow-hidden rounded-3xl bg-gradient-to-br px-4 py-5 text-white shadow-soft sm:px-6 ${['from-brand to-teal', 'from-ember to-berry', 'from-sea to-indigo'][i]}`}>
              <span className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-white/15" aria-hidden="true" />
              <dt className="sr-only">{label}</dt>
              <dd className="font-display text-3xl font-bold sm:text-4xl">{num(n ?? 0)}</dd>
              <dd className="text-sm text-white/90">{label}</dd>
            </div>
          ))}
        </dl>
      )}

      <section className="mt-10">
        <h2 className="font-display text-2xl font-bold">{L('In progress', 'চলমান')}</h2>
        {mine.isLoading ? <Spinner /> : mine.error ? <ErrorState error={mine.error} /> : active.length ? (
          <ul className="mt-2 divide-y divide-line">{active.map((d) => <DonationRow key={d._id} d={d} showStatus />)}</ul>
        ) : (
          <div className="mt-4">
            <Empty title={L('Nothing in progress', 'চলমান কিছু নেই')}>
              {collector ? L('Food you claim or agree to deliver shows up here with its pickup code.', 'আপনি যা দাবি বা বহন করবেন তা কোডসহ এখানে দেখাবে।') : L('Food you post shows up here until it is delivered.', 'আপনার পোস্ট করা খাবার পৌঁছানো পর্যন্ত এখানে থাকবে।')}
            </Empty>
          </div>
        )}
      </section>

      {past.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-2xl font-bold">{L('History', 'ইতিহাস')}</h2>
          <ul className="mt-2 divide-y divide-line">{past.map((d) => <DonationRow key={d._id} d={d} showStatus />)}</ul>
        </section>
      )}

      {collector && expenses.data?.items?.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-2xl font-bold">{L('Transport costs', 'যাতায়াত খরচ')}</h2>
          <ul className="mt-2 divide-y divide-line">
            {expenses.data.items.map((e) => (
              <li key={e._id} className="flex items-center justify-between gap-4 py-3">
                <span>
                  <span className="font-medium">৳{num(e.amount)}</span> <span className="text-muted">{e.donation?.title}, {date(e.createdAt)}</span>
                </span>
                <span className={`text-sm font-medium ${e.status === 'approved' ? 'text-leaf' : e.status === 'rejected' ? 'text-chili-dark' : 'text-muted'}`}>
                  {{ pending: L('Waiting', 'অপেক্ষমাণ'), approved: L('Approved', 'অনুমোদিত'), rejected: L('Rejected', 'বাতিল') }[e.status]}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
