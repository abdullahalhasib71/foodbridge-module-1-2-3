import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { useLang } from '../lib/i18n.jsx';
import { useAction } from '../lib/hooks.js';
import { EVENT_TYPES, toLatLng } from '../lib/constants.js';
import AddressFields, { emptyAddress } from '../components/AddressFields.jsx';
import LocationPicker from '../components/LocationPicker.jsx';
import { Empty, ErrorState, Field, Notice, Spinner, fieldError } from '../components/ui.jsx';
import { FoodFields, foodPayload, localInput, newFood } from './NewDonation.jsx';

function CreateEvent({ onDone }) {
  const { user } = useAuth();
  const { L } = useLang();
  const qc = useQueryClient();
  const tomorrow = new Date(Date.now() + 86_400_000);
  tomorrow.setHours(19, 0, 0, 0);
  const [form, setForm] = useState({
    name: '', type: 'wedding', venue: '', guests: '',
    startsAt: localInput(tomorrow), expectedEnd: localInput(new Date(tomorrow.getTime() + 4 * 3_600_000)),
    address: user.address?.area ? { ...emptyAddress, ...user.address } : emptyAddress,
    location: toLatLng(user.location),
  });
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const create = useMutation({
    mutationFn: () => api('/events', {
      method: 'POST',
      body: { ...form, guests: form.guests ? Number(form.guests) : undefined, startsAt: new Date(form.startsAt).toISOString(), expectedEnd: new Date(form.expectedEnd).toISOString() },
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['events'] });
      onDone();
    },
  });

  return (
    <form className="panel mt-6 space-y-5 p-5 sm:p-6" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
      <h2 className="font-display text-xl font-semibold">{L('Register an upcoming event', 'আসন্ন অনুষ্ঠান নিবন্ধন')}</h2>
      {create.error && <Notice tone="error">{create.error.message}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={L('Event name', 'অনুষ্ঠানের নাম')} error={fieldError(create, 'name')}>
          <input className="input" value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder={L('e.g. Rahman family wedding reception', 'যেমন: রহমান পরিবারের বিয়ের অনুষ্ঠান')} required />
        </Field>
        <Field label={L('Type', 'ধরন')}>
          <select className="input" value={form.type} onChange={(e) => set({ type: e.target.value })}>
            {Object.entries(EVENT_TYPES).map(([k, t]) => <option key={k} value={k}>{L(t.en, t.bn)}</option>)}
          </select>
        </Field>
        <Field label={L('Venue', 'ভেন্যু')} error={fieldError(create, 'venue')}>
          <input className="input" value={form.venue} onChange={(e) => set({ venue: e.target.value })} placeholder={L('e.g. Shapla Community Center', 'যেমন: শাপলা কমিউনিটি সেন্টার')} required />
        </Field>
        <Field label={L('Expected guests', 'আনুমানিক অতিথি')}>
          <input className="input" type="number" min="1" value={form.guests} onChange={(e) => set({ guests: e.target.value })} />
        </Field>
        <Field label={L('Starts', 'শুরু')}>
          <input className="input" type="datetime-local" value={form.startsAt} onChange={(e) => set({ startsAt: e.target.value })} required />
        </Field>
        <Field label={L('Expected to end', 'আনুমানিক শেষ')} error={fieldError(create, 'expectedEnd')}>
          <input className="input" type="datetime-local" value={form.expectedEnd} onChange={(e) => set({ expectedEnd: e.target.value })} required />
        </Field>
      </div>
      <AddressFields value={form.address} onChange={(address) => set({ address })} errors={{ area: fieldError(create, 'address') }} />
      <LocationPicker value={form.location} onChange={(location) => set({ location })} error={fieldError(create, 'location')} />
      <div className="flex gap-3">
        <button className="btn-primary" disabled={create.isPending || !form.location}>{L('Register event', 'নিবন্ধন করুন')}</button>
        <button type="button" className="btn-ghost" onClick={onDone}>{L('Cancel', 'বাতিল')}</button>
      </div>
    </form>
  );
}

function PostFromEvent({ event, onDone }) {
  const { L } = useLang();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [form, setForm] = useState(() => ({ ...newFood(), title: `${event.name}: ` }));
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const post = useMutation({
    mutationFn: () => api(`/events/${event._id}/convert`, { method: 'POST', body: foodPayload(form) }),
    onSuccess: ({ donation, matched }) => {
      qc.invalidateQueries({ queryKey: ['events'] });
      qc.invalidateQueries({ queryKey: ['donations'] });
      nav(`/donations/${donation._id}`, { state: { matched } });
    },
  });
  return (
    <form className="mt-4 space-y-5 rounded-3xl bg-leaf-soft/50 p-4 sm:p-6" onSubmit={(e) => { e.preventDefault(); post.mutate(); }}>
      {post.error && <Notice tone="error">{post.error.message}</Notice>}
      <FoodFields form={form} set={set} mutation={post} />
      <div className="flex gap-3">
        <button className="btn-primary" disabled={post.isPending}>{L('Post the food', 'খাবার পোস্ট করুন')}</button>
        <button type="button" className="btn-ghost" onClick={onDone}>{L('Not yet', 'এখন না')}</button>
      </div>
    </form>
  );
}

const TYPE_TONES = { wedding: 'from-ember to-berry', milad: 'from-brand to-teal', iftar: 'from-indigo to-sea', corporate: 'from-sea to-teal', other: 'from-amber to-ember' };

function EventItem({ e }) {
  const { user, isVerified } = useAuth();
  const { L, num, date, time } = useLang();
  const [posting, setPosting] = useState(false);
  const join = useAction(`/events/${e._id}/join`, { invalidate: [['events']], success: (r) => (r.joined ? L('You are signed up. You will be alerted when the food is ready.', 'আপনি যুক্ত হয়েছেন। খাবার প্রস্তুত হলে জানানো হবে।') : L('You left this event.', 'আপনি অনুষ্ঠান থেকে সরে গেছেন।')) });
  const cancel = useAction(`/events/${e._id}`, { method: 'DELETE', invalidate: [['events']], success: L('Event cancelled.', 'অনুষ্ঠান বাতিল হয়েছে।') });
  const t = EVENT_TYPES[e.type];

  return (
    <li className="py-6">
      <div className="grid gap-4 sm:grid-cols-[8rem_1fr_auto] sm:items-start">
        <div className={`rounded-2xl bg-gradient-to-br px-3 py-3 text-center text-white shadow-soft ${TYPE_TONES[e.type] ?? TYPE_TONES.other}`}>
          <p className="font-display text-lg font-bold leading-tight">{date(e.expectedEnd, { weekday: 'short', day: 'numeric', month: 'short' })}</p>
          <p className="text-sm text-white/90">{L(`ends ~${time(e.expectedEnd)}`, `শেষ ~${time(e.expectedEnd)}`)}</p>
        </div>
        <div>
          <h3 className="font-display text-xl font-semibold">{e.name}</h3>
          <p className="text-muted">{L(t.en, t.bn)}, {e.venue}, {e.address?.area}</p>
          <p className="mt-1 text-sm text-muted">
            {e.guests ? L(`${e.guests} guests expected. `, `${num(e.guests)} অতিথি। `) : ''}
            {e.volunteers.length
              ? L(`${e.volunteers.length} volunteer${e.volunteers.length > 1 ? 's' : ''} ready: ${e.volunteers.map((v) => v.name.split(' ')[0]).join(', ')}`, `${num(e.volunteers.length)} জন স্বেচ্ছাসেবক প্রস্তুত`)
              : L('No volunteers yet', 'এখনো কোনো স্বেচ্ছাসেবক নেই')}
          </p>
          {e.status === 'converted' && <p className="mt-1 text-sm font-medium text-leaf">{L('Food posted', 'খাবার পোস্ট হয়েছে')}</p>}
        </div>
        <div className="flex flex-wrap gap-2 sm:justify-end">
          {user.role === 'volunteer' && isVerified && e.status === 'upcoming' && (
            <button className={e.joined ? 'btn-secondary' : 'btn-primary'} onClick={() => join.mutate()} disabled={join.isPending}>
              {e.joined ? L('Leave', 'সরে যান') : L('I will help', 'আমি সাহায্য করব')}
            </button>
          )}
          {e.isHost && e.status === 'upcoming' && !posting && (
            <>
              <button className="btn-primary" onClick={() => setPosting(true)}>{L('Food is ready', 'খাবার প্রস্তুত')}</button>
              <button className="btn-ghost text-sm" onClick={() => confirm(L('Cancel this event?', 'অনুষ্ঠান বাতিল করবেন?')) && cancel.mutate()}>{L('Cancel', 'বাতিল')}</button>
            </>
          )}
        </div>
      </div>
      {posting && <PostFromEvent event={e} onDone={() => setPosting(false)} />}
    </li>
  );
}

export default function Events() {
  const { user, isVerified } = useAuth();
  const { L } = useLang();
  const [creating, setCreating] = useState(false);
  const { data, isLoading, error } = useQuery({ queryKey: ['events'], queryFn: () => api('/events') });
  const canHost = ['donor', 'operator', 'admin'].includes(user.role) && isVerified;

  return (
    <div className="wrap max-w-4xl py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">{L('Upcoming events', 'আসন্ন অনুষ্ঠান')}</h1>
          <p className="mt-1 max-w-2xl text-muted">
            {L('Weddings, milads and iftar parties registered before they end, so volunteers are ready when the guests leave.', 'বিয়ে, মিলাদ ও ইফতার আগেই নিবন্ধিত, যাতে অতিথিরা গেলেই স্বেচ্ছাসেবকরা প্রস্তুত থাকেন।')}
          </p>
        </div>
        {canHost && !creating && <button className="btn-primary" onClick={() => setCreating(true)}>{L('Register an event', 'অনুষ্ঠান নিবন্ধন')}</button>}
      </div>

      {creating && <CreateEvent onDone={() => setCreating(false)} />}

      <div className="mt-6">
        {isLoading ? <Spinner /> : error ? <ErrorState error={error} /> : data.items.length ? (
          <ul className="divide-y divide-line">{data.items.map((e) => <EventItem key={e._id} e={e} />)}</ul>
        ) : (
          <Empty title={L('No upcoming events', 'কোনো আসন্ন অনুষ্ঠান নেই')}>
            {canHost ? L('Hosting a wedding or milad? Register it here before it starts.', 'বিয়ে বা মিলাদ আয়োজন করছেন? শুরুর আগেই এখানে নিবন্ধন করুন।') : L('When hosts register events near you, they appear here.', 'কাছের অনুষ্ঠান নিবন্ধিত হলে এখানে দেখা যাবে।')}
          </Empty>
        )}
      </div>
    </div>
  );
}
