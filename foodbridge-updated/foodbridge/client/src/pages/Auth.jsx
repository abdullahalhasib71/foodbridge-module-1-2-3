import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { useLang } from '../lib/i18n.jsx';
import { Field, Notice } from '../components/ui.jsx';

function AuthShell({ title, sub, children }) {
  return (
    <div className="wrap max-w-xl py-12 sm:py-16">
      <div className="panel p-6 sm:p-10">
        <h1 className="page-title">{title}</h1>
        {sub && <p className="mt-2 text-muted">{sub}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}

function useSubmit(fn) {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };
  return { submit, error, busy, fieldError: (k) => error?.details?.[k]?.[0] };
}

export function Login() {
  const { login } = useAuth();
  const { L } = useLang();
  const nav = useNavigate();
  const from = useLocation().state?.from ?? '/dashboard';
  const [form, setForm] = useState({ phone: '', password: '' });
  const { submit, error, busy, fieldError } = useSubmit(async () => {
    await login(form);
    nav(from, { replace: true });
  });

  return (
    <AuthShell title={L('Sign in', 'সাইন ইন')} sub={L('Use the mobile number you registered with.', 'নিবন্ধিত মোবাইল নম্বর দিয়ে প্রবেশ করুন।')}>
      <form onSubmit={submit} className="space-y-5" noValidate>
        {error && !error.details?.phone && !error.details?.password && <Notice tone="error">{error.message}</Notice>}
        <Field label={L('Mobile number', 'মোবাইল নম্বর')} error={fieldError('phone')}>
          <input className="input" inputMode="numeric" autoComplete="tel" placeholder="01712345678" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
        </Field>
        <Field label={L('Password', 'পাসওয়ার্ড')} error={fieldError('password')}>
          <input className="input" type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        </Field>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? L('Signing in…', 'প্রবেশ করা হচ্ছে…') : L('Sign in', 'সাইন ইন')}</button>
        <p className="text-center text-sm text-muted">
          {L('New to FoodBridge?', 'নতুন?')} <Link to="/register" className="font-medium text-leaf hover:underline">{L('Create an account', 'অ্যাকাউন্ট খুলুন')}</Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function Register() {
  const { register } = useAuth();
  const { L } = useLang();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({
    role: ['donor', 'partner', 'volunteer'].includes(params.get('role')) ? params.get('role') : 'donor',
    name: '', orgName: '', phone: '', email: '', password: '',
  });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const { submit, error, busy, fieldError } = useSubmit(async () => {
    const { orgName, ...rest } = form;
    await register(form.role === 'partner' ? form : rest);
    nav('/profile?welcome=1', { replace: true });
  });

  const roles = [
    ['donor', L('I have extra food', 'আমার বাড়তি খাবার আছে'), L('Community center, restaurant, caterer, family', 'কমিউনিটি সেন্টার, রেস্তোরাঁ, বাবুর্চি, পরিবার')],
    ['partner', L('We distribute food', 'আমরা খাবার বিতরণ করি'), L('NGO, orphanage, madrasa, shelter, club', 'এনজিও, এতিমখানা, মাদ্রাসা, আশ্রয়কেন্দ্র, ক্লাব')],
    ['volunteer', L('I can carry food', 'আমি খাবার পৌঁছে দিতে পারি'), L('Students and anyone with a little time', 'ছাত্র ও যাদের একটু সময় আছে')],
  ];

  return (
    <AuthShell title={L('Join FoodBridge', 'খাদ্যসেতুতে যোগ দিন')} sub={L('Organizations and volunteers are checked by an administrator before they can collect food.', 'খাবার সংগ্রহের আগে সংগঠন ও স্বেচ্ছাসেবকদের অ্যাডমিন যাচাই করেন।')}>
      <form onSubmit={submit} className="space-y-5" noValidate>
        {error && Object.keys(error.details ?? {}).length === 0 && <Notice tone="error">{error.message}</Notice>}
        <fieldset>
          <legend className="label">{L('How will you use FoodBridge?', 'আপনি কীভাবে যুক্ত হবেন?')}</legend>
          <div className="grid gap-2">
            {roles.map(([value, title, sub]) => (
              <label key={value} className={`flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 transition-colors ${form.role === value ? 'border-leaf/50 bg-leaf-soft shadow-soft' : 'border-line bg-surface hover:border-leaf/30'}`}>
                <input type="radio" name="role" value={value} checked={form.role === value} onChange={set('role')} className="mt-1.5 accent-leaf" />
                <span>
                  <span className="block font-medium">{title}</span>
                  <span className="block text-sm text-muted">{sub}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {form.role === 'partner' && (
          <Field label={L('Organization name', 'সংগঠনের নাম')} error={fieldError('orgName')}>
            <input className="input" value={form.orgName} onChange={set('orgName')} required />
          </Field>
        )}
        <Field label={form.role === 'partner' ? L('Contact person', 'যোগাযোগকারী') : L('Your name or business name', 'আপনার নাম বা প্রতিষ্ঠানের নাম')} error={fieldError('name')}>
          <input className="input" autoComplete="name" value={form.name} onChange={set('name')} required />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={L('Mobile number', 'মোবাইল নম্বর')} error={fieldError('phone')}>
            <input className="input" inputMode="numeric" autoComplete="tel" placeholder="01712345678" value={form.phone} onChange={set('phone')} required />
          </Field>
          <Field label={L('Email (optional)', 'ইমেইল (ঐচ্ছিক)')} error={fieldError('email')}>
            <input className="input" type="email" autoComplete="email" value={form.email} onChange={set('email')} />
          </Field>
        </div>
        <Field label={L('Password', 'পাসওয়ার্ড')} hint={L('At least 8 characters.', 'কমপক্ষে ৮ অক্ষর।')} error={fieldError('password')}>
          <input className="input" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} required />
        </Field>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? L('Creating account…', 'অ্যাকাউন্ট তৈরি হচ্ছে…') : L('Create account', 'অ্যাকাউন্ট খুলুন')}</button>
        <p className="text-center text-sm text-muted">
          {L('Already registered?', 'আগেই নিবন্ধিত?')} <Link to="/login" className="font-medium text-leaf hover:underline">{L('Sign in', 'সাইন ইন')}</Link>
        </p>
      </form>
    </AuthShell>
  );
}
