import { useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { useLang } from '../lib/i18n.jsx';
import { useAction } from '../lib/hooks.js';
import { CATEGORIES, FOOD_TYPES, HUE, ROLES, STATUSES, toLatLng } from '../lib/constants.js';
import FoodIcon from '../components/FoodIcon.jsx';
import Map from '../components/Map.jsx';
import FreshnessBar from '../components/FreshnessBar.jsx';
import { BackLink, ErrorState, Field, Notice, Spinner, StatusPill } from '../components/ui.jsx';

const same = (a, b) => Boolean(a && b) && String(a._id ?? a) === String(b._id ?? b);

function HotspotSelect({ value, onChange }) {
  const { L } = useLang();
  const { data } = useQuery({ queryKey: ['hotspots'], queryFn: () => api('/hotspots') });
  return (
    <Field label={L('Where will it go? (optional)', 'কোথায় যাবে? (ঐচ্ছিক)')}>
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{L('Decide later', 'পরে ঠিক করব')}</option>
        {data?.items?.map((h) => <option key={h._id} value={h._id}>{h.name}</option>)}
      </select>
    </Field>
  );
}

function Person({ label, p }) {
  if (!p) return null;
  return (
    <div className="flex items-start justify-between gap-3 text-sm">
      <span className="text-muted">{label}</span>
      <span className="text-right">
        <span className="block font-medium">{p.orgName ?? p.name}</span>
        {p.phone && <a className="text-leaf hover:underline" href={`tel:${p.phone}`}>{p.phone}</a>}
      </span>
    </div>
  );
}

function TransportCost({ donationId }) {
  const { L } = useLang();
  const [form, setForm] = useState({ amount: '', mode: 'rickshaw', note: '' });
  const [sent, setSent] = useState(false);
  const save = useAction('/expenses', { success: L('Transport cost sent for approval.', 'যাতায়াত খরচ অনুমোদনের জন্য পাঠানো হয়েছে।'), onSuccess: () => setSent(true) });
  if (sent) return <Notice>{L('Your transport cost is waiting for admin approval.', 'আপনার যাতায়াত খরচ অনুমোদনের অপেক্ষায়।')}</Notice>;
  return (
    <form
      className="space-y-3 border-t border-line pt-4"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate({ donationId, amount: Number(form.amount), mode: form.mode, note: form.note || undefined });
      }}
    >
      <p className="font-medium">{L('Spent money on transport?', 'যাতায়াতে খরচ হয়েছে?')}</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label={L('Amount (৳)', 'পরিমাণ (৳)')}>
          <input className="input" type="number" min="1" max="5000" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
        </Field>
        <Field label={L('Transport', 'বাহন')}>
          <select className="input" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
            {[['rickshaw', 'Rickshaw', 'রিকশা'], ['cng', 'CNG', 'সিএনজি'], ['bus', 'Bus', 'বাস'], ['bike', 'Motorbike', 'মোটরসাইকেল'], ['other', 'Other', 'অন্যান্য']].map(([v, en, bn]) => <option key={v} value={v}>{L(en, bn)}</option>)}
          </select>
        </Field>
      </div>
      <button className="btn-secondary w-full" disabled={save.isPending}>{L('Request reimbursement', 'খরচ ফেরত চান')}</button>
    </form>
  );
}

// One mutation per lifecycle step; each refreshes the donation, lists and notifications.
function useStep(id, action, success) {
  return useAction(`/donations/${id}/${action}`, { invalidate: [['donation', id], ['donations'], ['notifications']], success });
}

function Actions({ d }) {
  const { user, isVerified } = useAuth();
  const { L } = useLang();
  const [hotspotId, setHotspotId] = useState('');
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');
  const claim = useStep(d._id, 'claim', L('Claimed. Show the pickup code at handover.', 'দাবি করা হয়েছে। হস্তান্তরের সময় কোড দেখান।'));
  const accept = useStep(d._id, 'accept', L('You are delivering this food. Thank you.', 'আপনি এই খাবার পৌঁছে দিচ্ছেন। ধন্যবাদ।'));
  const release = useStep(d._id, 'release', L('Released. Others nearby can take it now.', 'ছেড়ে দেওয়া হয়েছে।'));
  const pickup = useStep(d._id, 'pickup', L('Pickup confirmed.', 'সংগ্রহ নিশ্চিত হয়েছে।'));
  const deliver = useStep(d._id, 'deliver', L('Marked as delivered. Thank you.', 'পৌঁছে দেওয়া হয়েছে। ধন্যবাদ।'));
  const cancel = useStep(d._id, 'cancel', L('Donation cancelled.', 'দান বাতিল হয়েছে।'));

  const isDonor = same(d.donor, user);
  const collector = d.volunteer ?? d.claimedBy;
  const isCollector = same(d.claimedBy, user) || same(d.volunteer, user);
  const waitingPickup = ['claimed', 'assigned'].includes(d.status);
  const active = d.status === 'available' || waitingPickup;
  const dest = toLatLng(d.location);

  if (!user) {
    return d.status === 'available' ? (
      <Notice>{L('Sign in as a verified organization or volunteer to claim or deliver this food.', 'খাবার দাবি বা পৌঁছাতে যাচাইকৃত সংগঠন বা স্বেচ্ছাসেবক হিসেবে সাইন ইন করুন।')}</Notice>
    ) : null;
  }

  return (
    <div className="space-y-4">
      {!isVerified && ['partner', 'volunteer'].includes(user.role) && (
        <Notice tone="warn">{L('Your account is waiting for verification. You can claim food once an admin approves it.', 'আপনার অ্যাকাউন্ট যাচাইয়ের অপেক্ষায়। অনুমোদনের পর খাবার নিতে পারবেন।')}</Notice>
      )}

      {/* Organization claims */}
      {user.role === 'partner' && isVerified && d.status === 'available' && (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); claim.mutate({ hotspotId: hotspotId || undefined }); }}>
          <HotspotSelect value={hotspotId} onChange={setHotspotId} />
          <button className="btn-primary w-full py-3" disabled={claim.isPending}>{L('Claim this food', 'এই খাবার দাবি করুন')}</button>
        </form>
      )}

      {/* Volunteer takes the delivery */}
      {user.role === 'volunteer' && isVerified && ['available', 'claimed'].includes(d.status) && !d.volunteer && (
        <button className="btn-primary w-full py-3" onClick={() => accept.mutate()} disabled={accept.isPending}>{L('I will deliver this', 'আমি পৌঁছে দেব')}</button>
      )}

      {/* Collector: show the code and directions */}
      {isCollector && waitingPickup && (
        <div className="space-y-4">
          <div className="rounded-3xl border-2 border-dashed border-leaf/30 bg-leaf-soft p-5 text-center text-leaf-dark">
            <p className="text-sm text-leaf-dark/80">{L('Show this code to the donor at pickup', 'সংগ্রহের সময় দাতাকে এই কোড দেখান')}</p>
            <p className="mt-2 font-display text-5xl font-bold tracking-[0.3em]">{d.pickupCode}</p>
          </div>
          {dest && (
            <a className="btn-secondary w-full" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${dest.lat},${dest.lng}`}>
              {L('Get directions', 'পথ দেখুন')}
            </a>
          )}
          <button className="btn-ghost w-full text-sm" onClick={() => confirm(L('Release this so someone else can collect it?', 'অন্য কেউ নিতে পারবে এমনভাবে ছেড়ে দেবেন?')) && release.mutate()}>
            {L('I can’t make it, release it', 'আমি যেতে পারছি না, ছেড়ে দিন')}
          </button>
        </div>
      )}

      {/* Donor confirms handover */}
      {isDonor && waitingPickup && (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); pickup.mutate({ code }); }}>
          <Field label={L('Pickup code from the collector', 'সংগ্রহকারীর পিকআপ কোড')} hint={L('Ask the person collecting the food to show you their 6-digit code.', 'সংগ্রহকারীর কাছ থেকে ৬ অঙ্কের কোড নিন।')} error={pickup.error?.details?.code?.[0]}>
            <input className="input text-center font-display text-2xl tracking-[0.3em]" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="••••••" />
          </Field>
          <button className="btn-primary w-full py-3" disabled={code.length !== 6 || pickup.isPending}>{L('Confirm pickup', 'সংগ্রহ নিশ্চিত করুন')}</button>
        </form>
      )}

      {/* Collector marks delivery */}
      {same(collector, user) && d.status === 'picked_up' && (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); deliver.mutate({ hotspotId: hotspotId || undefined, note: note || undefined }); }}>
          <HotspotSelect value={hotspotId} onChange={setHotspotId} />
          <Field label={L('Note (optional)', 'মন্তব্য (ঐচ্ছিক)')}>
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder={L('e.g. Shared with 60 people near the station', 'যেমন: স্টেশনের কাছে ৬০ জনকে দেওয়া হয়েছে')} />
          </Field>
          <button className="btn-primary w-full py-3" disabled={deliver.isPending}>{L('Mark as delivered', 'পৌঁছে দেওয়া হয়েছে')}</button>
        </form>
      )}

      {isCollector && d.status === 'delivered' && <TransportCost donationId={d._id} />}

      {d.status === 'delivered' && !isCollector && <Notice>{L('This food was delivered. Thank you to everyone involved.', 'খাবার পৌঁছে গেছে। সবাইকে ধন্যবাদ।')}</Notice>}
      {d.status === 'expired' && <Notice tone="warn">{L('The safe time window ended before this food was collected.', 'সংগ্রহের আগেই নিরাপদ সময় শেষ হয়েছে।')}</Notice>}

      {isDonor && active && (
        <button className="btn-danger w-full" onClick={() => confirm(L('Cancel this donation?', 'এই দান বাতিল করবেন?')) && cancel.mutate()} disabled={cancel.isPending}>
          {L('Cancel donation', 'দান বাতিল করুন')}
        </button>
      )}
    </div>
  );
}

export default function DonationDetail() {
  const { id } = useParams();
  const { L, num, dateTime, time } = useLang();
  const matched = useLocation().state?.matched;
  const { data, isLoading, error } = useQuery({ queryKey: ['donation', id], queryFn: () => api(`/donations/${id}`), refetchInterval: 30_000 });

  if (isLoading) return <div className="wrap"><Spinner /></div>;
  if (error) return <div className="wrap py-10"><ErrorState error={error} /></div>;

  const d = data.donation;
  const cat = CATEGORIES[d.category];
  const ft = FOOD_TYPES[d.foodType];
  const point = toLatLng(d.location);
  const active = ['available', 'claimed', 'assigned'].includes(d.status);

  return (
    <div className="wrap py-8">
      <BackLink to="/browse">{L('All food', 'সব খাবার')}</BackLink>

      {matched && (
        <Notice className="mb-6">
          {matched.count
            ? L(`Posted. ${matched.count} verified organizations and volunteers within ${matched.radiusKm} km were alerted.`, `পোস্ট হয়েছে। ${num(matched.radiusKm)} কিমির মধ্যে ${num(matched.count)} জনকে জানানো হয়েছে।`)
            : L('Posted. Nobody verified is nearby yet, so your food is listed on the public map.', 'পোস্ট হয়েছে। কাছে এখনো কেউ নেই, তাই খাবারটি মানচিত্রে দেখানো হচ্ছে।')}
        </Notice>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem] lg:gap-x-10">
        <header className="lg:col-start-1 lg:row-start-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={d.status} />
            <span className={`inline-flex items-center gap-1.5 rounded-full py-0.5 pl-1 pr-3 text-xs font-semibold ${HUE[cat.hue].tile}`}>
              <FoodIcon category={d.category} className="h-4 w-5" />
              {L(cat.en, cat.bn)}
            </span>
            <span className="text-sm text-muted">{L(ft.en, ft.bn)}</span>
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold sm:text-5xl">{d.title}</h1>
          <p className="mt-3 text-lg">
            <span className="bg-gradient-to-r from-brand to-teal bg-clip-text font-display text-3xl font-bold text-transparent">{num(d.servings)}</span> {L('servings', 'জনের খাবার')}
            <span className="text-muted">
              {' '}{L('from', 'দাতা:')} {d.onBehalf?.name ?? d.donor?.orgName ?? d.donor?.name}
            </span>
          </p>

          {active && (
            <div className="mt-6 max-w-xl">
              <FreshnessBar cookedAt={d.cookedAt} safeUntil={d.safeUntil} size="lg" />
              <p className="hint">{L(`Cooked or prepared at ${time(d.cookedAt)}.`, `${time(d.cookedAt)} এ রান্না বা প্রস্তুত।`)}</p>
            </div>
          )}

        </header>

        <aside className="lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
          <div className="panel space-y-4 p-5">
            <Person label={L('Donor', 'দাতা')} p={d.onBehalf?.name ? { name: d.onBehalf.name, phone: d.onBehalf.phone } : d.donor} />
            <Person label={L(ROLES.partner.en, ROLES.partner.bn)} p={d.claimedBy} />
            <Person label={L(ROLES.volunteer.en, ROLES.volunteer.bn)} p={d.volunteer} />
            {d.hotspot && (
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-muted">{L('Going to', 'যাচ্ছে')}</span>
                <span className="text-right font-medium">{d.hotspot.name}</span>
              </div>
            )}
            <div className="border-t border-line pt-4">
              <Actions d={d} />
            </div>
          </div>
        </aside>

        <article className="lg:col-start-1 lg:row-start-2 [&>*:first-child]:mt-0">
          {d.imageUrl && <img src={d.imageUrl} alt={d.title} className="mt-6 max-h-96 w-full rounded-2xl object-cover" />}
          {d.notes && <p className="mt-6 max-w-2xl whitespace-pre-line">{d.notes}</p>}

          <div className="mt-8">
            <h2 className="font-display text-xl font-semibold">{L('Pickup point', 'সংগ্রহের স্থান')}</h2>
            <p className="mt-1">
              {[d.address?.details, d.address?.area, d.address?.district].filter(Boolean).join(', ')}
            </p>
            {d.approximate && <p className="hint">{L('Location shown within about 1 km. The exact point is shared after a claim.', 'প্রায় ১ কিমির মধ্যে দেখানো হচ্ছে। দাবি করার পর সঠিক স্থান দেখা যাবে।')}</p>}
            {point && <Map center={point} zoom={d.approximate ? 13 : 16} markers={[{ id: 'd', ...point, radius: d.approximate ? 30 : 12, tone: 'leaf' }]} className="mt-3 h-64" />}
          </div>

          <div className="mt-8">
            <h2 className="font-display text-xl font-semibold">{L('History', 'ইতিহাস')}</h2>
            <ol className="mt-3 space-y-3 border-l-2 border-line pl-5">
              {d.history.map((h, i) => (
                <li key={i} className="relative">
                  <span className="absolute -left-[1.62rem] top-1.5 h-3 w-3 rounded-full border-2 border-paper bg-leaf/80" />
                  <p className="font-medium">{L(STATUSES[h.status].en, STATUSES[h.status].bn)}</p>
                  <p className="text-sm text-muted">{dateTime(h.at)}{h.note ? `. ${h.note}` : ''}</p>
                </li>
              ))}
            </ol>
          </div>
        </article>

      </div>
    </div>
  );
}
