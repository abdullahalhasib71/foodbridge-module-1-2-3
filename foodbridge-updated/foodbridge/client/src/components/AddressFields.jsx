import { useLang } from '../lib/i18n.jsx';
import { DIVISIONS } from '../lib/constants.js';
import { Field } from './ui.jsx';

export const emptyAddress = { division: 'Dhaka', district: 'Dhaka', area: '', details: '' };

export default function AddressFields({ value, onChange, withDetails = true, errors = {} }) {
  const { L } = useLang();
  const set = (patch) => onChange({ ...value, ...patch });

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={L('Division', 'বিভাগ')}>
        <select className="input" value={value.division} onChange={(e) => set({ division: e.target.value, district: DIVISIONS[e.target.value][0] })}>
          {Object.keys(DIVISIONS).map((d) => <option key={d}>{d}</option>)}
        </select>
      </Field>
      <Field label={L('District', 'জেলা')}>
        <select className="input" value={value.district} onChange={(e) => set({ district: e.target.value })}>
          {DIVISIONS[value.division]?.map((d) => <option key={d}>{d}</option>)}
        </select>
      </Field>
      <Field label={L('Area or upazila', 'এলাকা বা উপজেলা')} error={errors.area} className={withDetails ? '' : 'sm:col-span-2'}>
        <input className="input" value={value.area} onChange={(e) => set({ area: e.target.value })} placeholder={L('e.g. Mirpur 10', 'যেমন: মিরপুর ১০')} required />
      </Field>
      {withDetails && (
        <Field label={L('Road, building, landmark', 'রাস্তা, ভবন, চিহ্ন')} hint={L('Shown only to the people collecting the food.', 'শুধু যারা খাবার সংগ্রহ করবে তারা দেখবে।')}>
          <input className="input" value={value.details ?? ''} onChange={(e) => set({ details: e.target.value })} placeholder={L('e.g. Road 5, Block C, gate 2', 'যেমন: রোড ৫, ব্লক সি, গেট ২')} />
        </Field>
      )}
    </div>
  );
}
