import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { useDuration, useLang } from '../lib/i18n.jsx';
import { useAction } from '../lib/hooks.js';
import { DIVISIONS, HOTSPOT_TYPES, toLatLng } from '../lib/constants.js';
import Map from '../components/Map.jsx';
import { Empty, ErrorState, Field, Spinner } from '../components/ui.jsx';

const DAY = 86_400_000;
const TYPE_DOT = { station: 'bg-ocean', terminal: 'bg-lilac', slum: 'bg-saffron', shelter: 'bg-rose', street: 'bg-turmeric', other: 'bg-lime' };
const ALL_DISTRICTS = Object.values(DIVISIONS).flat().sort();

function AddHotspot({ onDone }) {
  const { L } = useLang();
  const [form, setForm] = useState({ name: '', type: 'station', district: 'Dhaka', people: 50, location: null });
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const add = useAction('/hotspots', { invalidate: [['hotspots']], success: L('Place added to the map.', 'স্থান মানচিত্রে যোগ হয়েছে।'), onSuccess: onDone });

  return (
    <form className="panel mt-6 space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); add.mutate({ ...form, people: Number(form.people) }); }}>
      <h2 className="font-display text-xl font-semibold">{L('Add a place where people need food', 'খাবারের প্রয়োজন এমন স্থান যোগ করুন')}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={L('Name', 'নাম')}>
          <input className="input" value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder={L('e.g. Kamalapur Railway Station', 'যেমন: কমলাপুর রেলস্টেশন')} required />
        </Field>
        <Field label={L('Type', 'ধরন')}>
          <select className="input" value={form.type} onChange={(e) => set({ type: e.target.value })}>
            {Object.entries(HOTSPOT_TYPES).map(([k, t]) => <option key={k} value={k}>{L(t.en, t.bn)}</option>)}
          </select>
        </Field>
        <Field label={L('District', 'জেলা')}>
          <select className="input" value={form.district} onChange={(e) => set({ district: e.target.value })}>
            {ALL_DISTRICTS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </Field>
        <Field label={L('About how many people?', 'আনুমানিক কতজন?')}>
          <input className="input" type="number" min="1" value={form.people} onChange={(e) => set({ people: e.target.value })} required />
        </Field>
      </div>
      <Map picked={form.location} onPick={(location) => set({ location })} className="h-56" />
      <p className="hint">{L('Tap the map to place it.', 'স্থান দিতে মানচিত্রে চাপুন।')}</p>
      <div className="flex gap-3">
        <button className="btn-primary" disabled={add.isPending || !form.location}>{L('Add place', 'যোগ করুন')}</button>
        <button type="button" className="btn-ghost" onClick={onDone}>{L('Cancel', 'বাতিল')}</button>
      </div>
    </form>
  );
}

export default function Hotspots() {
  const { user, isVerified } = useAuth();
  const { L, num } = useLang();
  const duration = useDuration();
  const [adding, setAdding] = useState(false);
  const [focus, setFocus] = useState(null);
  const { data, isLoading, error } = useQuery({ queryKey: ['hotspots'], queryFn: () => api('/hotspots') });
  const canAdd = user && isVerified && ['partner', 'volunteer', 'admin'].includes(user.role);
  const now = Date.now();

  // Places not served for longer are drawn redder, so they are reached first.
  const toneOf = (h) => {
    const days = h.lastServedAt ? (now - new Date(h.lastServedAt)) / DAY : Infinity;
    return days < 2 ? 'leaf' : days < 4 ? 'haldi' : 'chili';
  };
  const items = data?.items ?? [];

  return (
    <div className="wrap py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">{L('Where food is needed', 'যেখানে খাবার দরকার')}</h1>
          <p className="mt-1 max-w-2xl text-muted">
            {L('Stations, terminals, slums and shelters mapped by volunteers. Red places have gone longest without a delivery.', 'স্বেচ্ছাসেবকদের চিহ্নিত স্টেশন, টার্মিনাল, বস্তি ও আশ্রয়কেন্দ্র। লাল স্থানে সবচেয়ে বেশি দিন খাবার যায়নি।')}
          </p>
        </div>
        {canAdd && !adding && <button className="btn-primary" onClick={() => setAdding(true)}>{L('Add a place', 'স্থান যোগ করুন')}</button>}
      </div>

      {adding && <AddHotspot onDone={() => setAdding(false)} />}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Map
          center={focus}
          zoom={12}
          className="h-80 lg:h-[34rem]"
          markers={items.map((h) => ({
            id: h._id,
            ...toLatLng(h.location),
            tone: toneOf(h),
            radius: Math.min(18, 7 + Math.sqrt(h.people) / 2),
            popup: <span><strong>{h.name}</strong><br />{L(`About ${h.people} people`, `প্রায় ${num(h.people)} জন`)}</span>,
          }))}
        />
        <div>
          {isLoading ? <Spinner /> : error ? <ErrorState error={error} /> : items.length ? (
            <ul className="divide-y divide-line">
              {items.map((h) => {
                const t = HOTSPOT_TYPES[h.type];
                const tone = toneOf(h);
                return (
                  <li key={h._id}>
                    <button className="flex w-full items-start justify-between gap-4 py-3 text-left hover:text-leaf" onClick={() => setFocus(toLatLng(h.location))}>
                      <span className="flex items-start gap-3">
                        <span className={`mt-1 h-3 w-3 shrink-0 rounded-full ${TYPE_DOT[h.type] ?? 'bg-muted'}`} aria-hidden="true" />
                        <span>
                        <span className="block font-medium">{h.name}</span>
                        <span className="block text-sm text-muted">{L(t.en, t.bn)}, {h.district}, {L(`about ${h.people} people`, `প্রায় ${num(h.people)} জন`)}</span>
                        </span>
                      </span>
                      <span className={`shrink-0 text-sm font-medium ${tone === 'chili' ? 'text-chili-dark' : tone === 'haldi' ? 'text-haldi-dark' : 'text-leaf-dark'}`}>
                        {h.lastServedAt ? L(`served ${duration(now - new Date(h.lastServedAt))} ago`, `${duration(now - new Date(h.lastServedAt))} আগে`) : L('not served yet', 'এখনো যায়নি')}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty title={L('No places mapped yet', 'এখনো কোনো স্থান নেই')}>{L('Verified volunteers and organizations can add the places they serve.', 'যাচাইকৃত সদস্যরা স্থান যোগ করতে পারেন।')}</Empty>
          )}
        </div>
      </div>
    </div>
  );
}
