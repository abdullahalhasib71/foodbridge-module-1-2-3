import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { useLang } from '../lib/i18n.jsx';
import { useAction } from '../lib/hooks.js';
import { ROLES, toLatLng } from '../lib/constants.js';
import AddressFields, { emptyAddress } from '../components/AddressFields.jsx';
import LocationPicker from '../components/LocationPicker.jsx';
import { Field, Notice, fieldError } from '../components/ui.jsx';

export default function Profile() {
  const { user, setUser } = useAuth();
  const { L } = useLang();
  const welcome = useSearchParams()[0].get('welcome');
  const [form, setForm] = useState({
    name: user.name,
    email: user.email ?? '',
    orgName: user.orgName ?? '',
    capacity: user.capacity ?? 50,
    address: { ...emptyAddress, ...user.address },
    location: toLatLng(user.location),
  });
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const save = useAction('/users/me', {
    method: 'PATCH',
    success: L('Profile saved.', 'প্রোফাইল সংরক্ষিত।'),
    onSuccess: ({ user: u }) => setUser(u),
  });
  const partner = user.role === 'partner';
  const r = ROLES[user.role];

  const submit = (e) => {
    e.preventDefault();
    save.mutate({
      name: form.name,
      email: form.email,
      ...(partner && { orgName: form.orgName, capacity: Number(form.capacity) }),
      ...(form.address.area && { address: form.address }),
      ...(form.location && { location: form.location }),
    });
  };

  return (
    <div className="wrap max-w-3xl py-8">
      {welcome && (
        <Notice className="mb-6">
          {L('Welcome to FoodBridge. Set your location now so we can alert you about food near you.', 'খাদ্যসেতুতে স্বাগতম। কাছের খাবারের খবর পেতে এখনই অবস্থান দিন।')}
        </Notice>
      )}
      <p className="text-sm text-muted">{L(r.en, r.bn)}, {user.phone}</p>
      <h1 className="page-title mt-1">{L('Profile and location', 'প্রোফাইল ও অবস্থান')}</h1>

      <form className="mt-8 space-y-6" onSubmit={submit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={L('Name', 'নাম')} error={fieldError(save, 'name')}>
            <input className="input" value={form.name} onChange={(e) => set({ name: e.target.value })} required />
          </Field>
          <Field label={L('Email (optional)', 'ইমেইল (ঐচ্ছিক)')} error={fieldError(save, 'email')}>
            <input className="input" type="email" value={form.email} onChange={(e) => set({ email: e.target.value })} />
          </Field>
          {partner && (
            <>
              <Field label={L('Organization name', 'সংগঠনের নাম')} error={fieldError(save, 'orgName')}>
                <input className="input" value={form.orgName} onChange={(e) => set({ orgName: e.target.value })} />
              </Field>
              <Field label={L('Servings you can handle per day', 'দিনে কতজনের খাবার নিতে পারেন')} hint={L('Used to send you donations that fit.', 'উপযুক্ত দান পাঠাতে ব্যবহৃত হয়।')}>
                <input className="input" type="number" min="1" max="5000" value={form.capacity} onChange={(e) => set({ capacity: e.target.value })} />
              </Field>
            </>
          )}
        </div>

        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold">{L('Your usual location', 'আপনার সাধারণ অবস্থান')}</h2>
          <p className="text-muted">
            {user.role === 'donor'
              ? L('Pre-fills the pickup point when you share food.', 'খাবার দেওয়ার সময় সংগ্রহের স্থান আগেই বসে যাবে।')
              : L('You get alerts for food posted within a few kilometres of this point.', 'এই স্থানের কয়েক কিলোমিটারের মধ্যে খাবার পোস্ট হলে খবর পাবেন।')}
          </p>
          <AddressFields value={form.address} onChange={(address) => set({ address })} />
          <LocationPicker value={form.location} onChange={(location) => set({ location })} />
        </section>

        <div className="flex flex-wrap items-center gap-4">
          <button className="btn-primary px-8" disabled={save.isPending}>{save.isPending ? L('Saving…', 'সংরক্ষণ হচ্ছে…') : L('Save profile', 'প্রোফাইল সংরক্ষণ')}</button>
          {['volunteer', 'partner'].includes(user.role) && <Link to="/id-card" className="font-medium text-leaf hover:underline">{L('View my volunteer ID', 'আমার আইডি দেখুন')}</Link>}
        </div>
      </form>
    </div>
  );
}
