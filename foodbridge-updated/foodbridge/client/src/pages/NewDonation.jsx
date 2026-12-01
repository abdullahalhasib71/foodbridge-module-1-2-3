import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, canUpload, uploadImage } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { useLang } from '../lib/i18n.jsx';
import { CATEGORIES, CHECKLIST, COOKED, FOOD_TYPES, toLatLng } from '../lib/constants.js';
import AddressFields, { emptyAddress } from '../components/AddressFields.jsx';
import LocationPicker from '../components/LocationPicker.jsx';
import FreshnessBar from '../components/FreshnessBar.jsx';
import { BackLink, Field, Notice, fieldError } from '../components/ui.jsx';

const HOUR_STEPS = [1, 2, 3, 4, 6, 8, 12, 24, 48, 72];

// Value for <input type="datetime-local"> in the browser's own timezone.
export const localInput = (d = new Date()) => {
  const x = new Date(d);
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 16);
};

/** Food fields shared by "Share food" and "post food from an event". */
export function FoodFields({ form, set, mutation }) {
  const { L, num } = useLang();
  const max = CATEGORIES[form.category].hours;
  const cooked = COOKED.includes(form.category);
  const cookedAt = new Date(form.cookedAt);
  const safeUntil = new Date(cookedAt.getTime() + Math.min(form.safeHours, max) * 3_600_000);
  const toggleCheck = (id) => set({ checklist: form.checklist.includes(id) ? form.checklist.filter((c) => c !== id) : [...form.checklist, id] });

  return (
    <>
      <Field label={L('What food is it?', 'কী খাবার?')} error={fieldError(mutation, 'title')}>
        <input className="input" value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder={L('e.g. Kacchi biryani and borhani from a wedding', 'যেমন: বিয়ের কাচ্চি বিরিয়ানি ও বোরহানি')} required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={L('Category', 'ধরন')}>
          <select className="input" value={form.category} onChange={(e) => set({ category: e.target.value, safeHours: CATEGORIES[e.target.value].hours })}>
            {Object.entries(CATEGORIES).map(([k, c]) => <option key={k} value={k}>{L(c.en, c.bn)}</option>)}
          </select>
        </Field>
        <Field label={L('How many people can it feed?', 'কতজনের খাবার?')} error={fieldError(mutation, 'servings')}>
          <input className="input" type="number" min="1" max="5000" value={form.servings} onChange={(e) => set({ servings: e.target.value })} required />
        </Field>
        <Field label={L('Meat or vegetarian', 'আমিষ না নিরামিষ')}>
          <select className="input" value={form.foodType} onChange={(e) => set({ foodType: e.target.value })}>
            {Object.entries(FOOD_TYPES).map(([k, f]) => <option key={k} value={k}>{L(f.en, f.bn)}</option>)}
          </select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={L('Cooked or prepared at', 'রান্না বা প্রস্তুতের সময়')} error={fieldError(mutation, 'cookedAt')}>
          <input className="input" type="datetime-local" max={localInput()} value={form.cookedAt} onChange={(e) => set({ cookedAt: e.target.value })} required />
        </Field>
        <Field label={L('Safe to eat for', 'কতক্ষণ খাওয়া নিরাপদ')} hint={L(`At most ${max} hours for this category.`, `এই ধরনের জন্য সর্বোচ্চ ${num(max)} ঘণ্টা।`)}>
          <select className="input" value={form.safeHours} onChange={(e) => set({ safeHours: +e.target.value })}>
            {HOUR_STEPS.filter((h) => h <= max).map((h) => <option key={h} value={h}>{L(`${h} hours after cooking`, `রান্নার ${num(h)} ঘণ্টা পর পর্যন্ত`)}</option>)}
          </select>
        </Field>
      </div>
      {!Number.isNaN(cookedAt.getTime()) && (
        <div className="rounded-2xl bg-surface p-4">
          <p className="mb-2 text-sm font-medium">{L('Collectors will see this freshness window', 'সংগ্রহকারীরা এই সময়সীমা দেখবেন')}</p>
          <FreshnessBar cookedAt={cookedAt} safeUntil={safeUntil} />
        </div>
      )}

      <Field label={L('Anything collectors should know? (optional)', 'সংগ্রহকারীদের জন্য কিছু? (ঐচ্ছিক)')}>
        <textarea className="input min-h-24" maxLength={500} value={form.notes} onChange={(e) => set({ notes: e.target.value })} placeholder={L('e.g. Packed in foil trays, bring bags. Ask for Rahim at the gate.', 'যেমন: ফয়েল ট্রেতে প্যাক করা, ব্যাগ আনবেন।')} />
      </Field>

      <fieldset className="rounded-2xl border border-line bg-surface p-4">
        <legend className="px-1 font-medium">{L('Food safety check', 'খাদ্য নিরাপত্তা যাচাই')}{cooked && <span className="text-chili-dark"> *</span>}</legend>
        <div className="space-y-2">
          {CHECKLIST.map((c) => (
            <label key={c.id} className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" className="mt-1.5 h-4 w-4 accent-leaf" checked={form.checklist.includes(c.id)} onChange={() => toggleCheck(c.id)} />
              <span>{L(c.en, c.bn)}</span>
            </label>
          ))}
        </div>
        {cooked && <p className="hint">{L('All three are required for cooked food.', 'রান্না করা খাবারের জন্য তিনটিই আবশ্যক।')}</p>}
      </fieldset>
    </>
  );
}

export const newFood = () => ({
  title: '', category: 'biryani', servings: '', foodType: 'mixed', cookedAt: localInput(), safeHours: 4, notes: '', checklist: [],
});

export const foodPayload = (form) => ({
  title: form.title,
  category: form.category,
  servings: Number(form.servings),
  foodType: form.foodType,
  cookedAt: new Date(form.cookedAt).toISOString(),
  safeHours: Number(form.safeHours),
  notes: form.notes || undefined,
  checklist: form.checklist,
});

export default function NewDonation() {
  const { user } = useAuth();
  const { L } = useLang();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [form, setForm] = useState(() => ({
    ...newFood(),
    imageUrl: '',
    address: user.address?.area ? { ...emptyAddress, ...user.address } : emptyAddress,
    location: toLatLng(user.location),
    onBehalf: { name: '', phone: '' },
  }));
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const operator = user.role === 'operator';

  const post = useMutation({
    mutationFn: () =>
      api('/donations', {
        method: 'POST',
        body: {
          ...foodPayload(form),
          imageUrl: form.imageUrl || undefined,
          address: form.address,
          location: form.location,
          onBehalf: operator ? form.onBehalf : undefined,
        },
      }),
    onSuccess: ({ donation, matched }) => {
      qc.invalidateQueries({ queryKey: ['donations'] });
      nav(`/donations/${donation._id}`, { state: { matched } });
    },
  });

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError('');
    try {
      set({ imageUrl: await uploadImage(file) });
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="wrap max-w-3xl py-8">
      <BackLink to="/dashboard">{L('Dashboard', 'ড্যাশবোর্ড')}</BackLink>
      <h1 className="page-title">{L('Share extra food', 'বাড়তি খাবার দিন')}</h1>
      <p className="mt-2 text-muted">{L('Verified organizations and volunteers near the pickup point are alerted as soon as you post.', 'পোস্ট করলেই কাছের যাচাইকৃত সংগঠন ও স্বেচ্ছাসেবকরা খবর পাবেন।')}</p>

      <form className="mt-8 space-y-6" onSubmit={(e) => { e.preventDefault(); post.mutate(); }}>
        {post.error && <Notice tone="error">{post.error.message}</Notice>}

        {operator && (
          <div className="grid gap-4 rounded-2xl bg-haldi-soft p-4 sm:grid-cols-2">
            <Field label={L('Caller’s name or business', 'ফোনকারীর নাম')}>
              <input className="input" value={form.onBehalf.name} onChange={(e) => set({ onBehalf: { ...form.onBehalf, name: e.target.value } })} required />
            </Field>
            <Field label={L('Caller’s mobile number', 'ফোনকারীর মোবাইল')}>
              <input className="input" inputMode="numeric" value={form.onBehalf.phone} onChange={(e) => set({ onBehalf: { ...form.onBehalf, phone: e.target.value } })} required />
            </Field>
          </div>
        )}

        <FoodFields form={form} set={set} mutation={post} />

        {canUpload && (
          <Field label={L('Photo (optional)', 'ছবি (ঐচ্ছিক)')} error={uploadError}>
            <div className="flex items-center gap-4">
              {form.imageUrl && <img src={form.imageUrl} alt="" className="h-16 w-16 rounded-xl object-cover" />}
              <input type="file" accept="image/*" onChange={onFile} className="text-sm" disabled={uploading} />
              {uploading && <span className="text-sm text-muted">{L('Uploading…', 'আপলোড হচ্ছে…')}</span>}
            </div>
          </Field>
        )}

        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold">{L('Where to collect it', 'কোথা থেকে নিতে হবে')}</h2>
          <AddressFields value={form.address} onChange={(address) => set({ address })} errors={{ area: fieldError(post, 'address') }} />
          <LocationPicker value={form.location} onChange={(location) => set({ location })} error={fieldError(post, 'location')} />
        </section>

        <button className="btn-primary w-full py-3 text-base sm:w-auto sm:px-10" disabled={post.isPending || uploading || !form.location}>
          {post.isPending ? L('Posting…', 'পোস্ট হচ্ছে…') : L('Post food', 'খাবার পোস্ট করুন')}
        </button>
        {!form.location && <p className="hint">{L('Set the pickup point on the map to post.', 'পোস্ট করতে মানচিত্রে স্থান দিন।')}</p>}
      </form>
    </div>
  );
}
