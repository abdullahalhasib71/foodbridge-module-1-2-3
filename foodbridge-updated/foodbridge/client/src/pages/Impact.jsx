import { useQuery } from '@tanstack/react-query';
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../lib/api.js';
import { useLang } from '../lib/i18n.jsx';
import { CATEGORIES } from '../lib/constants.js';
import FoodIcon from '../components/FoodIcon.jsx';
import { ErrorState, Spinner } from '../components/ui.jsx';

const DISTRICT_BARS = ['from-brand to-teal', 'from-saffron to-rose', 'from-ocean to-lilac', 'from-turmeric to-saffron', 'from-lime to-brand', 'from-rose to-lilac', 'from-caramel to-saffron', 'from-lilac to-ocean'];
const tooltipStyle = { borderRadius: 14, border: '1px solid #E2EAE4', boxShadow: '0 12px 32px -16px rgb(35 54 47 / 0.22)' };

export default function Impact() {
  const { L, num, date } = useLang();
  const { data, isLoading, error } = useQuery({ queryKey: ['impact'], queryFn: () => api('/stats/impact') });

  if (isLoading) return <div className="wrap"><Spinner /></div>;
  if (error) return <div className="wrap py-10"><ErrorState error={error} /></div>;

  const maxDistrict = Math.max(1, ...data.byDistrict.map((d) => d.meals));
  const series = data.series.map((s) => ({ ...s, label: date(s.day, { day: 'numeric', month: 'short' }) }));
  const cats = (data.byCategory ?? []).filter((c) => CATEGORIES[c.category]);
  const catTotal = cats.reduce((n, c) => n + c.meals, 0) || 1;

  const tiles = [
    [num(data.kg), L('kg of food saved', 'কেজি খাবার রক্ষা'), 'from-brand to-teal'],
    [num(data.donations), L('donations delivered', 'টি দান পৌঁছেছে'), 'from-ember to-berry'],
    [num(data.volunteers), L('active volunteers', 'সক্রিয় স্বেচ্ছাসেবক'), 'from-sea to-indigo'],
    [num(data.partners), L('partner organizations', 'সহযোগী সংগঠন'), 'from-amber to-ember'],
  ];

  return (
    <div className="pb-6">
      <section className="mesh">
        <div className="wrap pb-10 pt-12">
          <h1 className="max-w-4xl font-display text-4xl font-extrabold leading-tight sm:text-6xl">
            {L(`${num(data.meals)} meals delivered.`, `${num(data.meals)} প্লেট খাবার পৌঁছেছে।`)}
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            {L('Every delivery on FoodBridge adds to these numbers automatically.', 'খাদ্যসেতুর প্রতিটি বিতরণ স্বয়ংক্রিয়ভাবে এখানে যোগ হয়।')}
          </p>
          <dl className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {tiles.map(([n, label, g]) => (
              <div key={label} className={`relative overflow-hidden rounded-3xl bg-gradient-to-br px-5 py-5 text-white shadow-soft ${g}`}>
                <span className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-white/15" aria-hidden="true" />
                <dd className="font-display text-3xl font-bold sm:text-4xl">{n}</dd>
                <dt className="text-sm text-white/90">{label}</dt>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm text-muted">{L(`Weight is estimated at ${data.kgPerServing} kg per serving.`, `প্রতি প্লেট ${num(data.kgPerServing)} কেজি ধরে হিসাব।`)}</p>
        </div>
      </section>

      <div className="wrap mt-10 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="panel p-5 sm:p-6">
          <h2 className="font-display text-xl font-bold">{L('Servings delivered, last 14 days', 'গত ১৪ দিনে পৌঁছানো খাবার')}</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
                <defs>
                  <linearGradient id="mealsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0E7490" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#16795C" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="mealsLine" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#16795C" />
                    <stop offset="60%" stopColor="#0E7490" />
                    <stop offset="100%" stopColor="#8C7AE6" />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#E2EAE4" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#647369' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 12, fill: '#647369' }} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip formatter={(v) => [num(v), L('servings', 'প্লেট')]} contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="meals" stroke="url(#mealsLine)" strokeWidth={3} fill="url(#mealsFill)" dot={{ r: 3, fill: '#fff', stroke: '#0E7490', strokeWidth: 2 }} activeDot={{ r: 6 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel p-5 sm:p-6">
          <h2 className="font-display text-xl font-bold">{L('What was shared', 'কী ধরনের খাবার')}</h2>
          {cats.length ? (
            <>
              <div className="relative mx-auto mt-2 h-48 w-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={cats} dataKey="meals" nameKey="category" innerRadius={58} outerRadius={88} paddingAngle={3} cornerRadius={8} stroke="none">
                      {cats.map((c) => <Cell key={c.category} fill={CATEGORIES[c.category].hex} />)}
                    </Pie>
                    <Tooltip formatter={(v, n) => [num(v), L(CATEGORIES[n].en, CATEGORIES[n].bn)]} contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                  <div>
                    <p className="font-display text-2xl font-bold">{num(catTotal)}</p>
                    <p className="text-xs text-muted">{L('servings', 'প্লেট')}</p>
                  </div>
                </div>
              </div>
              <ul className="mt-4 space-y-2">
                {cats.map((c) => {
                  const meta = CATEGORIES[c.category];
                  return (
                    <li key={c.category} className="flex items-center gap-3 text-sm">
                      <FoodIcon category={c.category} className="h-5 w-6" />
                      <span className="flex-1">{L(meta.en, meta.bn)}</span>
                      <span className="tabular-nums text-muted">{num(Math.round((c.meals / catTotal) * 100))}%</span>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <p className="mt-4 text-muted">{L('No deliveries yet.', 'এখনো কোনো বিতরণ নেই।')}</p>
          )}
        </section>
      </div>

      <section className="wrap mt-6">
        <div className="panel p-5 sm:p-6">
          <h2 className="font-display text-xl font-bold">{L('By district', 'জেলা অনুযায়ী')}</h2>
          <ul className="mt-5 space-y-4">
            {data.byDistrict.map((d, i) => (
              <li key={d.district} className="grid grid-cols-[7rem_1fr_4rem] items-center gap-3 sm:grid-cols-[9rem_1fr_5rem]">
                <span className="font-medium">{d.district}</span>
                <span className="h-3.5 overflow-hidden rounded-full bg-paper">
                  <span className={`block h-full rounded-full bg-gradient-to-r ${DISTRICT_BARS[i % DISTRICT_BARS.length]}`} style={{ width: `${(d.meals / maxDistrict) * 100}%` }} />
                </span>
                <span className="text-right tabular-nums text-muted">{num(d.meals)}</span>
              </li>
            ))}
            {!data.byDistrict.length && <li className="text-muted">{L('No deliveries yet.', 'এখনো কোনো বিতরণ নেই।')}</li>}
          </ul>
        </div>
      </section>
    </div>
  );
}
