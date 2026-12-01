import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { useLang } from '../lib/i18n.jsx';
import { useAction } from '../lib/hooks.js';
import { ROLES } from '../lib/constants.js';
import { Logo } from './ui.jsx';

function useOutside(ref, onOutside) {
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && onOutside();
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [ref, onOutside]);
}

function Bell() {
  const { L, dateTime } = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = () => setOpen(false);
  useOutside(ref, close);
  const { data } = useQuery({ queryKey: ['notifications'], queryFn: () => api('/notifications'), refetchInterval: 30_000 });
  const readAll = useAction('/notifications/read-all', { invalidate: [['notifications']] });
  const unread = data?.unread ?? 0;

  return (
    <div className="relative" ref={ref}>
      <button
        className="relative rounded-full p-2 hover:bg-line/50"
        aria-label={L(`Notifications, ${unread} unread`, `নোটিফিকেশন, ${unread}টি নতুন`)}
        onClick={() => {
          setOpen(!open);
          if (!open && unread) readAll.mutate();
        }}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full border-2 border-paper bg-chili" />}
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-3xl border border-line/70 bg-surface shadow-lift">
          <p className="border-b border-line px-4 py-3 font-display font-semibold">{L('Notifications', 'নোটিফিকেশন')}</p>
          <ul className="max-h-96 divide-y divide-line overflow-y-auto">
            {data?.items?.length ? (
              data.items.map((n) => (
                <li key={n._id}>
                  <Link to={n.link ?? '#'} onClick={close} className="block px-4 py-3 hover:bg-paper">
                    <p className="text-sm font-medium">{n.title}</p>
                    {n.body && <p className="text-sm text-muted">{n.body}</p>}
                    <p className="mt-1 text-xs text-muted">{dateTime(n.createdAt)}</p>
                  </Link>
                </li>
              ))
            ) : (
              <li className="px-4 py-8 text-center text-sm text-muted">{L('Nothing yet. Alerts about food near you appear here.', 'এখনো কিছু নেই। কাছের খাবারের খবর এখানে আসবে।')}</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const { L } = useLang();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useOutside(ref, () => setOpen(false));
  const r = ROLES[user.role];

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 hover:bg-line/50" aria-expanded={open}>
        <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-ember to-berry font-display font-bold text-white">{user.name[0]}</span>
        <span className="hidden text-sm font-medium sm:inline">{user.name.split(' ')[0]}</span>
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-56 overflow-hidden rounded-2xl border border-line bg-surface py-2 shadow-xl" onClick={() => setOpen(false)}>
          <p className="px-4 pb-2 text-xs text-muted">{L(r.en, r.bn)}</p>
          <Link className="block px-4 py-2 text-sm hover:bg-paper" to="/dashboard">{L('Dashboard', 'ড্যাশবোর্ড')}</Link>
          <Link className="block px-4 py-2 text-sm hover:bg-paper" to="/profile">{L('Profile & location', 'প্রোফাইল ও অবস্থান')}</Link>
          {['volunteer', 'partner'].includes(user.role) && (
            <Link className="block px-4 py-2 text-sm hover:bg-paper" to="/id-card">{L('My volunteer ID', 'আমার স্বেচ্ছাসেবক আইডি')}</Link>
          )}
          {user.role === 'admin' && <Link className="block px-4 py-2 text-sm hover:bg-paper" to="/admin">{L('Admin', 'অ্যাডমিন')}</Link>}
          <button
            className="block w-full px-4 py-2 text-left text-sm text-chili-dark hover:bg-paper"
            onClick={() => {
              logout();
              nav('/');
            }}
          >
            {L('Sign out', 'সাইন আউট')}
          </button>
        </div>
      )}
    </div>
  );
}

export default function Layout() {
  const { user } = useAuth();
  const { L, toggle, lang } = useLang();
  const [menu, setMenu] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    setMenu(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  const links = [
    ['/browse', L('Find food', 'খাবার খুঁজুন')],
    ['/events', L('Events', 'অনুষ্ঠান')],
    ['/hotspots', L('Hotspots', 'প্রয়োজনের স্থান')],
    ['/impact', L('Impact', 'প্রভাব')],
  ];
  const linkCls = ({ isActive }) => `rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${isActive ? 'bg-gradient-to-r from-brand to-teal text-white shadow-glow' : 'text-muted hover:bg-paper hover:text-ink'}`;

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2">
        {L('Skip to content', 'মূল অংশে যান')}
      </a>
      <header className="sticky top-0 z-20 border-b border-line/70 bg-surface/80 backdrop-blur-md">
        <div className="wrap flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link to="/" aria-label="FoodBridge home"><Logo /></Link>
            <nav className="hidden items-center gap-1 md:flex">
              {links.map(([to, label]) => <NavLink key={to} to={to} className={linkCls}>{label}</NavLink>)}
            </nav>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <button onClick={toggle} className="rounded-full bg-leaf-soft px-3 py-1 text-sm font-medium text-leaf-dark hover:bg-leaf-soft/70" aria-label="Switch language">
              {lang === 'bn' ? 'English' : 'বাংলা'}
            </button>
            {user ? (
              <>
                <Bell />
                <UserMenu />
              </>
            ) : (
              <>
                <Link to="/login" className="btn-ghost hidden text-sm sm:inline-flex">{L('Sign in', 'সাইন ইন')}</Link>
                <Link to="/register" className="btn-primary px-4 py-2 text-sm">{L('Join', 'যোগ দিন')}</Link>
              </>
            )}
            <button className="rounded-full p-2 md:hidden" onClick={() => setMenu(!menu)} aria-label="Menu" aria-expanded={menu}>
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                {menu ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>
        </div>
        {menu && (
          <nav className="wrap flex flex-col gap-1 pb-4 md:hidden">
            {links.map(([to, label]) => <NavLink key={to} to={to} className={linkCls}>{label}</NavLink>)}
            {!user && <NavLink to="/login" className={linkCls}>{L('Sign in', 'সাইন ইন')}</NavLink>}
          </nav>
        )}
      </header>

      <main id="main" className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-24 border-t border-line/70 bg-surface/60">
        <div className="wrap flex flex-col gap-3 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <Logo />
          <p>{L('Donors are responsible for the safety of the food they share.', 'খাবারের নিরাপত্তার দায়িত্ব দাতার।')}</p>
        </div>
      </footer>
    </div>
  );
}
