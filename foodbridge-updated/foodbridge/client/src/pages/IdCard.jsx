import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../lib/auth.jsx';
import { useLang } from '../lib/i18n.jsx';
import { ROLES } from '../lib/constants.js';
import { Logo, Notice } from '../components/ui.jsx';

export default function IdCard() {
  const { user, isVerified } = useAuth();
  const { L, num, date } = useLang();
  const url = `${window.location.origin}/verify/${user._id}`;
  const r = ROLES[user.role];

  return (
    <div className="wrap max-w-xl py-8">
      <h1 className="page-title no-print">{L('Your volunteer ID', 'আপনার স্বেচ্ছাসেবক আইডি')}</h1>
      <p className="no-print mt-2 text-muted">
        {L('Show this card when you collect food late at night. Anyone can scan the code to confirm who you are and what you are carrying.', 'রাতে খাবার সংগ্রহের সময় এই কার্ড দেখান। যে কেউ কোড স্ক্যান করে আপনার পরিচয় ও কাজ যাচাই করতে পারবেন।')}
      </p>
      {!isVerified && <Notice tone="warn" className="no-print mt-4">{L('This card shows “not verified” until an administrator approves your account.', 'অ্যাডমিন অনুমোদনের আগ পর্যন্ত কার্ডে “যাচাই হয়নি” দেখাবে।')}</Notice>}

      <div className="mt-8 overflow-hidden rounded-[2rem] border border-line/70 bg-surface shadow-lift">
        <div className="flex items-center justify-between bg-gradient-to-r from-brand via-teal to-lilac px-6 py-4 text-white">
          <span className="[&_span]:text-white"><Logo /></span>
          <span className="text-sm font-medium">{L('Volunteer ID', 'স্বেচ্ছাসেবক আইডি')}</span>
        </div>
        <div className="grid gap-6 p-6 sm:grid-cols-[1fr_auto] sm:items-center">
          <div>
            <p className="font-display text-3xl font-bold leading-tight">{user.name}</p>
            <p className="mt-1 text-muted">{L(r.en, r.bn)}{user.orgName ? `, ${user.orgName}` : ''}</p>
            <dl className="mt-5 space-y-1 text-sm">
              <div className="flex gap-2"><dt className="text-muted">{L('District', 'জেলা')}</dt><dd className="font-medium">{user.address?.district ?? '-'}</dd></div>
              <div className="flex gap-2"><dt className="text-muted">{L('Deliveries', 'বিতরণ')}</dt><dd className="font-medium">{num(user.completed)}</dd></div>
              <div className="flex gap-2"><dt className="text-muted">{L('Member since', 'সদস্য')}</dt><dd className="font-medium">{date(user.createdAt, { month: 'long', year: 'numeric' })}</dd></div>
            </dl>
            <p className={`mt-5 inline-block rounded-full px-3 py-1 text-sm font-semibold ${isVerified ? 'bg-leaf-soft text-leaf-dark' : 'bg-haldi-soft text-haldi-dark'}`}>
              {isVerified ? L('Verified by FoodBridge', 'খাদ্যসেতু দ্বারা যাচাইকৃত') : L('Not verified yet', 'এখনো যাচাই হয়নি')}
            </p>
          </div>
          <div className="justify-self-center rounded-3xl bg-leaf-soft p-4">
            <QRCodeSVG value={url} size={148} fgColor="#23362F" bgColor="#E6F2EC" level="M" />
          </div>
        </div>
      </div>

      <div className="no-print mt-6 flex flex-wrap gap-3">
        <button className="btn-primary" onClick={() => window.print()}>{L('Print card', 'কার্ড প্রিন্ট করুন')}</button>
        <a className="btn-secondary" href={url} target="_blank" rel="noreferrer">{L('Open the check page', 'যাচাই পাতা খুলুন')}</a>
      </div>
    </div>
  );
}
