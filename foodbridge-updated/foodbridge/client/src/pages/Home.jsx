import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { useLang } from '../lib/i18n.jsx';
import DonationRow from '../components/DonationRow.jsx';
import CategoryChips from '../components/CategoryChips.jsx';
import Tiffin from '../components/Tiffin.jsx';

function LiveBoard() {
  const { L, num } = useLang();
  const { data, isLoading, isError } = useQuery({ queryKey: ['donations', 'board'], queryFn: () => api('/donations'), refetchInterval: 60_000 });
  const all = data?.items ?? [];
  const items = all.slice(0, 4);
  const servings = all.reduce((n, d) => n + d.servings, 0);

  return (
    <section aria-labelledby="board-title" className="glass relative rounded-[2rem] p-5 shadow-lift sm:p-7">
      <Tiffin className="absolute -top-[6.25rem] right-8 hidden w-[5.5rem] sm:block" />
      <div className="flex items-center justify-between gap-3">
        <h2 id="board-title" className="flex items-center gap-2 font-display text-lg font-semibold">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#2FB38A] opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-brand" />
          </span>
          {L('Waiting for pickup now', 'এখন সংগ্রহের অপেক্ষায়')}
        </h2>
        {all.length > 0 && (
          <span className="rounded-full bg-gradient-to-r from-brand to-teal px-3 py-1 text-xs font-semibold text-white">
            {L(`${num(servings)} servings`, `${num(servings)} জনের`)}
          </span>
        )}
      </div>
      {isLoading ? (
        <ul className="mt-4 space-y-3" aria-hidden="true">
          {[0, 1, 2].map((i) => <li key={i} className="h-20 animate-pulse rounded-2xl bg-paper" />)}
        </ul>
      ) : isError ? (
        <p className="py-10 text-center text-muted">{L('The live board could not load. Refresh to try again.', 'লাইভ বোর্ড লোড হয়নি। আবার চেষ্টা করুন।')}</p>
      ) : items.length ? (
        <ul className="mt-2 divide-y divide-line/70">{items.map((d, i) => <DonationRow key={d._id} d={d} index={i} animate />)}</ul>
      ) : (
        <p className="py-10 text-center text-muted">
          {L('No food is waiting right now. When a donor posts, it appears here within a minute.', 'এই মুহূর্তে কোনো খাবার অপেক্ষায় নেই। কেউ পোস্ট করলে এখানে দেখা যাবে।')}
        </p>
      )}
      <Link to="/browse" className="mt-3 flex items-center justify-center rounded-2xl bg-paper py-2.5 text-sm font-semibold text-leaf-dark hover:bg-leaf-soft">
        {L('Open the live map', 'লাইভ মানচিত্র খুলুন')}
      </Link>
    </section>
  );
}

const Icon = {
  post: <path d="M12 5v14M5 12h14" />,
  match: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" /></>,
  hand: <><rect x="4" y="9" width="16" height="11" rx="2" /><path d="M8 9V7a4 4 0 0 1 8 0v2M12 13v3" /></>,
  deliver: <><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></>,
  donor: <><path d="M4 11h16v2a8 8 0 0 1-16 0z" /><path d="M9 7c0-1.5 1.5-2 1.5-3.5M14 7c0-1.5 1.5-2 1.5-3.5" /></>,
  org: <><path d="M3 21h18M5 21V10l7-5 7 5v11" /><path d="M10 21v-5h4v5" /></>,
  volunteer: <><circle cx="12" cy="7" r="3.5" /><path d="M5 21a7 7 0 0 1 14 0" /></>,
};
const Svg = ({ children, className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

const STEP_TONES = [
  'from-saffron to-rose',
  'from-ocean to-lilac',
  'from-turmeric to-saffron',
  'from-brand to-teal',
];

export default function Home() {
  const { L, num } = useLang();
  const { user } = useAuth();
  const { data: impact } = useQuery({ queryKey: ['impact'], queryFn: () => api('/stats/impact') });
  const shareTo = user ? (['donor', 'operator', 'admin'].includes(user.role) ? '/donations/new' : '/dashboard') : '/register?role=donor';

  const steps = [
    ['post', L('Post', 'পোস্ট'), L('A donor adds the food, servings and pickup point. Cooked food can be offered for at most 4 hours.', 'দাতা খাবার, কতজনের এবং কোথা থেকে নিতে হবে তা দেন। রান্না করা খাবার সর্বোচ্চ ৪ ঘণ্টা।')],
    ['match', L('Match', 'মিল'), L('Verified organizations and volunteers nearby are alerted, closest and most reliable first.', 'কাছের যাচাইকৃত সংগঠন ও স্বেচ্ছাসেবকরা সাথে সাথে খবর পান।')],
    ['hand', L('Hand over', 'হস্তান্তর'), L('The collector shows a 6-digit code. The donor types it in to confirm pickup.', 'সংগ্রহকারী ৬ অঙ্কের কোড দেখান, দাতা তা দিয়ে নিশ্চিত করেন।')],
    ['deliver', L('Deliver', 'বিতরণ'), L('Food reaches a shelter, orphanage or street hotspot, and every serving is counted.', 'খাবার পৌঁছায় আশ্রয়কেন্দ্র, এতিমখানা বা রাস্তায়, আর প্রতিটি প্লেট গণনা হয়।')],
  ];

  const audiences = [
    ['donor', 'bg-saffron-soft', 'text-saffron-dark', L('Community centers, restaurants and families', 'কমিউনিটি সেন্টার, রেস্তোরাঁ ও পরিবার'), L('Post leftover food from a wedding, milad or a busy service in under a minute. Register big events in advance so volunteers are ready when the guests leave.', 'বিয়ে, মিলাদ বা রেস্তোরাঁর বাড়তি খাবার এক মিনিটে পোস্ট করুন। বড় অনুষ্ঠান আগেই নিবন্ধন করুন।'), '/register?role=donor', L('Share food', 'খাবার দিন')],
    ['org', 'bg-ocean-soft', 'text-ocean-dark', L('NGOs, orphanages and shelters', 'এনজিও, এতিমখানা ও আশ্রয়কেন্দ্র'), L('Get alerts for food that matches your capacity, claim it in one tap, and plan where it goes.', 'আপনার সামর্থ্য অনুযায়ী খাবারের খবর পান, এক চাপে দাবি করুন।'), '/register?role=partner', L('Register your organization', 'সংগঠন নিবন্ধন করুন')],
    ['volunteer', 'bg-lilac-soft', 'text-lilac-dark', L('Student and youth volunteers', 'ছাত্র ও তরুণ স্বেচ্ছাসেবক'), L('Pick up nearby food, carry it to people who need it, and show a digital ID anyone can check.', 'কাছের খাবার নিয়ে পৌঁছে দিন। আপনার ডিজিটাল আইডি যে কেউ যাচাই করতে পারবে।'), '/register?role=volunteer', L('Become a volunteer', 'স্বেচ্ছাসেবক হোন')],
  ];

  return (
    <>
      <section className="mesh relative isolate">
        <div className="wrap grid items-center gap-12 pb-16 pt-14 lg:grid-cols-[1.1fr_1fr] lg:pb-24 lg:pt-20">
          <div>
            <h1 className="font-display text-4xl font-extrabold leading-[1.04] text-ink sm:text-6xl">
              {L('Tonight’s extra food can still be someone’s dinner.', 'আজ রাতের বাড়তি খাবার হতে পারে কারও রাতের খাবার।')}
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted">
              {L(
                'FoodBridge connects community centers, restaurants and families who have surplus food with verified organizations and volunteers nearby, so it is delivered while it is still safe to eat.',
                'খাদ্যসেতু বাড়তি খাবার থাকা কমিউনিটি সেন্টার, রেস্তোরাঁ ও পরিবারকে কাছের যাচাইকৃত সংগঠন ও স্বেচ্ছাসেবকদের সাথে যুক্ত করে, যাতে খাবার নষ্ট হওয়ার আগেই মানুষের কাছে পৌঁছায়।',
              )}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={shareTo} className="btn-primary px-6 py-3 text-base">{L('Share extra food', 'বাড়তি খাবার দিন')}</Link>
              <Link to="/browse" className="btn-secondary px-6 py-3 text-base">{L('Deliver food near you', 'কাছের খাবার পৌঁছে দিন')}</Link>
            </div>
            <div className="mt-10">
              <p className="mb-3 text-sm font-medium text-muted">{L('Food people share on FoodBridge', 'যে খাবার ভাগ করা যায়')}</p>
              <CategoryChips />
            </div>
          </div>
          <LiveBoard />
        </div>
      </section>

      <section className="wrap -mt-6 relative">
        <div className="rounded-[2rem] bg-surface px-6 py-12 shadow-soft sm:px-10">
          <h2 className="font-display text-2xl font-bold sm:text-3xl">{L('How food moves', 'খাবার কীভাবে পৌঁছায়')}</h2>
          <ol className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(([icon, title, body], i) => (
              <li key={icon}>
                <div className="flex items-center gap-3">
                  <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-soft ${STEP_TONES[i]}`}>
                    <Svg>{Icon[icon]}</Svg>
                  </span>
                  <span className="font-display text-sm font-semibold text-muted">{L(`Step ${i + 1}`, `ধাপ ${num(i + 1)}`)}</span>
                  {i < steps.length - 1 && <span className="hidden h-0 flex-1 border-t-2 border-dashed border-line lg:block" aria-hidden="true" />}
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold">{title}</h3>
                <p className="mt-1 text-muted">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {impact && impact.meals > 0 && (
        <section className="wrap pt-16">
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand via-[#11786F] to-teal px-6 py-12 text-white shadow-lift sm:px-12">
            <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10" aria-hidden="true" />
            <div className="absolute -bottom-32 right-40 h-64 w-64 rounded-full bg-turmeric/25 blur-2xl" aria-hidden="true" />
            <p className="relative max-w-3xl font-display text-3xl font-semibold leading-tight sm:text-5xl">
              {L(
                `${num(impact.meals)} meals have reached people instead of the bin.`,
                `${num(impact.meals)} প্লেট খাবার ডাস্টবিনে না গিয়ে মানুষের কাছে পৌঁছেছে।`,
              )}
            </p>
            <dl className="relative mt-10 grid max-w-3xl grid-cols-3 gap-4">
              {[
                [num(impact.kg), L('kg of food saved', 'কেজি খাবার রক্ষা')],
                [num(impact.donations), L('donations delivered', 'টি দান পৌঁছেছে')],
                [num(impact.volunteers + impact.partners), L('volunteers and groups', 'স্বেচ্ছাসেবক ও সংগঠন')],
              ].map(([n, label]) => (
                <div key={label} className="rounded-2xl bg-white/12 px-4 py-4 backdrop-blur">
                  <dd className="font-display text-3xl font-bold sm:text-4xl">{n}</dd>
                  <dt className="text-sm text-white/85">{label}</dt>
                </div>
              ))}
            </dl>
            <Link to="/impact" className="btn relative mt-8 bg-white px-5 text-leaf-dark hover:bg-turmeric-soft">{L('See where it went', 'কোথায় গেল দেখুন')}</Link>
          </div>
        </section>
      )}

      <section className="wrap pt-16">
        <h2 className="font-display text-2xl font-bold sm:text-3xl">{L('Who FoodBridge is for', 'খাদ্যসেতু কাদের জন্য')}</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {audiences.map(([icon, bg, fg, title, body, to, cta]) => (
            <div key={to} className={`flex flex-col rounded-[1.75rem] p-6 sm:p-7 ${bg}`}>
              <span className={`grid h-12 w-12 place-items-center rounded-2xl bg-white/80 ${fg}`}><Svg>{Icon[icon]}</Svg></span>
              <h3 className="mt-5 font-display text-xl font-semibold">{title}</h3>
              <p className="mt-2 flex-1 text-muted">{body}</p>
              <Link to={to} className={`mt-5 inline-block font-semibold hover:underline ${fg}`}>{cta}</Link>
            </div>
          ))}
        </div>
      </section>

      <section className="wrap pt-16">
        <div className="relative flex flex-col gap-6 overflow-hidden rounded-[2rem] bg-gradient-to-r from-saffron-soft via-rose-soft to-lilac-soft px-6 py-10 sm:px-10 md:flex-row md:items-center md:justify-between">
          <svg className="pointer-events-none absolute inset-x-0 top-0 h-6 w-full" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true">
            {Array.from({ length: 20 }, (_, i) => (
              <circle key={i} cx={10 + i * 20} cy={6 + (i % 2) * 6} r="4" fill={['#F08A4B', '#EC6F9A', '#F4B740', '#8C7AE6'][i % 4]} opacity=".55" />
            ))}
          </svg>
          <div className="relative max-w-2xl">
            <h2 className="font-display text-2xl font-bold sm:text-3xl">{L('Hosting a wedding or a milad?', 'বিয়ে বা মিলাদের আয়োজন করছেন?')}</h2>
            <p className="mt-2 text-muted">
              {L('Register the event before it starts. Volunteers sign up in advance, and when the guests leave you post the food with one tap.', 'অনুষ্ঠানের আগেই নিবন্ধন করুন। স্বেচ্ছাসেবকরা আগে থেকে প্রস্তুত থাকবেন, শেষে এক চাপে খাবার পোস্ট করুন।')}
            </p>
          </div>
          <Link to={user ? '/events' : '/register?role=donor'} className="btn-primary relative shrink-0 px-6 py-3">
            {L('Register an event', 'অনুষ্ঠান নিবন্ধন করুন')}
          </Link>
        </div>
      </section>
    </>
  );
}
