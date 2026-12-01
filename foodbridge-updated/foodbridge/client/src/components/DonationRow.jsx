import { Link } from 'react-router-dom';
import { useLang } from '../lib/i18n.jsx';
import { CATEGORIES, HUE } from '../lib/constants.js';
import FoodIcon from './FoodIcon.jsx';
import FreshnessBar from './FreshnessBar.jsx';
import { StatusPill } from './ui.jsx';

const ACTIVE = ['available', 'claimed', 'assigned'];

export default function DonationRow({ d, showStatus = false, distanceFrom, index = 0, animate = false }) {
  const { L, num } = useLang();
  const cat = CATEGORIES[d.category];
  const km = distanceFrom ? haversineKm(distanceFrom, d.location) : null;
  const donorName = d.onBehalf?.name ?? d.donor?.orgName ?? d.donor?.name;
  const active = ACTIVE.includes(d.status);
  const hue = HUE[cat.hue];

  return (
    <li className={animate ? 'rise' : undefined} style={animate ? { animationDelay: `${index * 90}ms` } : undefined}>
      <Link to={`/donations/${d._id}`} className="group -mx-3 grid grid-cols-[4.5rem_1fr] gap-4 rounded-2xl px-3 py-4 transition-colors hover:bg-leaf-soft/40 sm:grid-cols-[5.5rem_1fr]">
        <div className={`relative flex flex-col items-center justify-center rounded-2xl py-2 ${hue.tile}`}>
          <FoodIcon category={d.category} className="mb-0.5 h-6 w-7" />
          <span className="font-display text-xl font-bold leading-none sm:text-2xl">{num(d.servings)}</span>
          <span className="text-[11px] opacity-80">{L('servings', 'জনের')}</span>
        </div>
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-3">
            <h3 className="line-clamp-2 font-display text-lg font-semibold group-hover:text-leaf sm:truncate">{d.title}</h3>
            {showStatus && <StatusPill status={d.status} />}
          </div>
          <p className="truncate text-sm text-muted">
            {L(cat.en, cat.bn)}, {d.address?.area}, {d.address?.district}
            {km != null && L(` (${km.toFixed(1)} km)`, ` (${num(+km.toFixed(1))} কিমি)`)}
          </p>
          {donorName && <p className="truncate text-xs text-muted">{L('From', 'দাতা:')} {donorName}</p>}
          {active && (
            <div className="mt-2 max-w-md">
              <FreshnessBar cookedAt={d.cookedAt} safeUntil={d.safeUntil} />
            </div>
          )}
        </div>
      </Link>
    </li>
  );
}

export function haversineKm(a, point) {
  if (!a || !point?.coordinates) return null;
  const [lng, lat] = point.coordinates;
  const rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(lat - a.lat);
  const dLng = rad(lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}
