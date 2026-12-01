import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { useLang } from '../lib/i18n.jsx';
import { locate } from '../lib/hooks.js';
import { CATEGORIES, DHAKA, toLatLng } from '../lib/constants.js';
import Map from '../components/Map.jsx';
import DonationRow from '../components/DonationRow.jsx';
import CategoryChips from '../components/CategoryChips.jsx';
import { freshness } from '../components/FreshnessBar.jsx';
import { Empty, ErrorState, Spinner } from '../components/ui.jsx';

export default function Browse() {
  const { user } = useAuth();
  const { L, num } = useLang();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') === 'claimed' ? 'claimed' : 'available';
  const [category, setCategory] = useState('');
  const [radius, setRadius] = useState(10);
  const [center, setCenter] = useState(() => toLatLng(user?.location) ?? DHAKA);
  const [you, setYou] = useState(null);
  const [geoMsg, setGeoMsg] = useState('');

  const qs = new URLSearchParams({ lat: center.lat, lng: center.lng, radius, status, ...(category && { category }) });
  const { data, isLoading, error } = useQuery({
    queryKey: ['donations', 'browse', qs.toString()],
    queryFn: () => api(`/donations?${qs}`),
    refetchInterval: 60_000,
  });
  const items = data?.items ?? [];

  const findMe = async () => {
    setGeoMsg('');
    try {
      const p = await locate();
      setCenter(p);
      setYou(p);
    } catch (e) {
      setGeoMsg(e.message);
    }
  };

  const markers = items.map((d) => {
    const p = toLatLng(d.location);
    return {
      id: d._id,
      ...p,
      color: CATEGORIES[d.category].hex,
      tone: freshness(d.cookedAt, d.safeUntil).tone,
      radius: Math.min(16, 8 + Math.sqrt(d.servings) / 2),
      popup: (
        <div className="min-w-40">
          <p className="font-semibold">{d.title}</p>
          <p className="text-muted">{L(`${d.servings} servings`, `${num(d.servings)} জনের`)}, {d.address?.area}</p>
          <Link to={`/donations/${d._id}`} className="font-medium text-leaf">{L('View details', 'বিস্তারিত')}</Link>
        </div>
      ),
    };
  });

  return (
    <div className="wrap py-8">
      <div className="mesh -mx-4 -mt-8 mb-2 px-4 pt-8 pb-2 sm:-mx-6 sm:px-6 rounded-b-[2rem]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">{status === 'claimed' ? L('Deliveries that need a volunteer', 'স্বেচ্ছাসেবক প্রয়োজন এমন খাবার') : L('Food near you', 'আপনার কাছের খাবার')}</h1>
          <p className="mt-1 text-muted">
            {isLoading ? L('Searching…', 'খোঁজা হচ্ছে…') : L(`${items.length} within ${radius} km`, `${num(radius)} কিমির মধ্যে ${num(items.length)}টি।`)}
          </p>
        </div>
        {user?.role === 'volunteer' && (
          <div className="inline-flex rounded-full border border-line bg-surface p-1 text-sm" role="tablist">
            {[['available', L('Open food', 'উন্মুক্ত খাবার')], ['claimed', L('Needs a volunteer', 'স্বেচ্ছাসেবক দরকার')]].map(([v, label]) => (
              <button key={v} role="tab" aria-selected={status === v} onClick={() => setParams(v === 'claimed' ? { status: v } : {})} className={`rounded-full px-4 py-1.5 font-medium ${status === v ? 'bg-leaf text-white' : 'text-muted hover:text-ink'}`}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      </div>

      <CategoryChips value={category} onChange={setCategory} className="mt-6" />

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <select className="input w-auto" value={radius} onChange={(e) => setRadius(+e.target.value)} aria-label={L('Distance', 'দূরত্ব')}>
          {[3, 5, 10, 20, 50].map((r) => <option key={r} value={r}>{L(`Within ${r} km`, `${num(r)} কিমির মধ্যে`)}</option>)}
        </select>
        <button className="btn-secondary py-2 text-sm" onClick={findMe}>{L('Use my location', 'আমার অবস্থান')}</button>
        {geoMsg && <span className="text-sm text-chili-dark">{geoMsg}</span>}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.05fr]">
        <div className="lg:sticky lg:top-20 lg:self-start">
          <Map center={center} markers={markers} you={you} zoom={12} className="h-72 lg:h-[calc(100vh-9rem)]" />
          <p className="hint">{L('Exact addresses appear after you claim the food.', 'দাবি করার পর সঠিক ঠিকানা দেখা যাবে।')}</p>
        </div>
        <div>
          {isLoading ? (
            <Spinner />
          ) : error ? (
            <ErrorState error={error} />
          ) : items.length ? (
            <ul className="divide-y divide-line">{items.map((d, i) => <DonationRow key={d._id} d={d} distanceFrom={center} index={i} animate />)}</ul>
          ) : (
            <Empty title={L('Nothing nearby right now', 'এই মুহূর্তে কাছে কিছু নেই')}>
              {L('Widen the distance, or check back soon. Verified organizations and volunteers also get an alert the moment food is posted near them.', 'দূরত্ব বাড়িয়ে দেখুন। কাছে খাবার পোস্ট হলেই যাচাইকৃত সদস্যরা খবর পান।')}
            </Empty>
          )}
        </div>
      </div>
    </div>
  );
}
