/* Demo data around Dhaka. Run with: npm run seed  (this ERASES existing FoodBridge data) */
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './db.js';
import User from './models/User.js';
import Donation from './models/Donation.js';
import Event from './models/Event.js';
import Hotspot from './models/Hotspot.js';
import Notification from './models/Notification.js';
import Expense from './models/Expense.js';
import { toPoint } from './utils/geo.js';
import { computeSafeUntil } from './services/lifecycle.js';

const PASSWORD = 'password123';
const H = 3_600_000;
const D = 24 * H;
const ago = (ms) => new Date(Date.now() - ms);

const place = {
  khilgaon: { lat: 23.7516, lng: 90.4255, division: 'Dhaka', district: 'Dhaka', area: 'Khilgaon' },
  dhanmondi: { lat: 23.7461, lng: 90.3742, division: 'Dhaka', district: 'Dhaka', area: 'Dhanmondi' },
  mirpur: { lat: 23.8069, lng: 90.3687, division: 'Dhaka', district: 'Dhaka', area: 'Mirpur 10' },
  mohammadpur: { lat: 23.7662, lng: 90.3589, division: 'Dhaka', district: 'Dhaka', area: 'Mohammadpur' },
  banani: { lat: 23.7937, lng: 90.4066, division: 'Dhaka', district: 'Dhaka', area: 'Banani' },
  uttara: { lat: 23.8759, lng: 90.3795, division: 'Dhaka', district: 'Dhaka', area: 'Uttara Sector 7' },
  birulia: { lat: 23.877, lng: 90.3209, division: 'Dhaka', district: 'Dhaka', area: 'Birulia, Savar' },
  tongi: { lat: 23.8915, lng: 90.4023, division: 'Dhaka', district: 'Gazipur', area: 'Tongi' },
  narayanganj: { lat: 23.6238, lng: 90.5, division: 'Dhaka', district: 'Narayanganj', area: 'Chashara' },
};
const addr = (p, details) => ({ division: p.division, district: p.district, area: p.area, details });
const loc = (p, dLat = 0, dLng = 0) => toPoint({ lat: p.lat + dLat, lng: p.lng + dLng });

async function run() {
  await connectDB();
  await Promise.all([User, Donation, Event, Hotspot, Notification, Expense].map((m) => m.deleteMany({})));
  await Promise.all([User, Donation, Event, Hotspot, Notification, Expense].map((m) => m.syncIndexes()));

  const password = await bcrypt.hash(PASSWORD, 10);
  const mk = (data) => User.create({ password, status: 'verified', ...data });

  const admin = await mk({ name: 'FoodBridge Admin', phone: '01700000000', role: 'admin' });
  const operator = await mk({ name: 'Hotline Desk', phone: '01700000001', role: 'operator' });

  const shapla = await mk({ name: 'Shapla Community Center', phone: '01711000001', role: 'donor', address: addr(place.khilgaon, 'Road 5, Block C'), location: loc(place.khilgaon) });
  const kacchi = await mk({ name: 'Kacchi Ghor Restaurant', phone: '01711000002', role: 'donor', address: addr(place.dhanmondi, 'Satmasjid Road'), location: loc(place.dhanmondi) });
  const hall = await mk({ name: 'University Hall Dining', phone: '01711000003', role: 'donor', address: addr(place.birulia, 'Smart City campus'), location: loc(place.birulia) });

  const hope = await mk({ name: 'Farhana Akter', orgName: 'Hope Food Bank', phone: '01811000001', role: 'partner', capacity: 300, address: addr(place.mirpur), location: loc(place.mirpur), accepted: 14, completed: 13 });
  const rahmania = await mk({ name: 'Abdul Karim', orgName: 'Rahmania Orphanage', phone: '01811000002', role: 'partner', capacity: 80, address: addr(place.mohammadpur), location: loc(place.mohammadpur), accepted: 6, completed: 6 });
  await mk({ name: 'Sajid Hasan', orgName: 'Tongi Youth Kitchen', phone: '01811000003', role: 'partner', status: 'pending', address: addr(place.tongi), location: loc(place.tongi) });

  const tanvir = await mk({ name: 'Tanvir Ahmed', phone: '01911000001', role: 'volunteer', address: addr(place.dhanmondi), location: loc(place.dhanmondi, 0.004, 0.003), accepted: 9, completed: 9 });
  const nusrat = await mk({ name: 'Nusrat Jahan', phone: '01911000002', role: 'volunteer', address: addr(place.mirpur), location: loc(place.mirpur, -0.003, 0.002), accepted: 5, completed: 4 });
  await mk({ name: 'Rakib Hossain', phone: '01911000003', role: 'volunteer', status: 'pending', address: addr(place.uttara), location: loc(place.uttara) });

  const hotspots = await Hotspot.insertMany([
    { name: 'Kamalapur Railway Station', type: 'station', district: 'Dhaka', people: 180, location: toPoint({ lat: 23.7326, lng: 90.4264 }), addedBy: hope._id, lastServedAt: ago(2 * D) },
    { name: 'Sadarghat Launch Terminal', type: 'terminal', district: 'Dhaka', people: 220, location: toPoint({ lat: 23.7058, lng: 90.4085 }), addedBy: hope._id, lastServedAt: ago(5 * D) },
    { name: 'Korail Basti', type: 'slum', district: 'Dhaka', people: 400, location: toPoint({ lat: 23.7808, lng: 90.4062 }), addedBy: tanvir._id, lastServedAt: ago(1 * D) },
    { name: 'Gabtoli Bus Terminal', type: 'terminal', district: 'Dhaka', people: 120, location: toPoint({ lat: 23.7837, lng: 90.3446 }), addedBy: nusrat._id },
    { name: 'Karwan Bazar footpath', type: 'street', district: 'Dhaka', people: 90, location: toPoint({ lat: 23.751, lng: 90.3935 }), addedBy: tanvir._id, lastServedAt: ago(3 * D) },
    { name: 'Rahmania Orphanage', type: 'shelter', district: 'Dhaka', people: 75, location: loc(place.mohammadpur), addedBy: rahmania._id, lastServedAt: ago(4 * D) },
  ]);

  const food = (donor, p, f) => {
    const cookedAt = f.cookedAt ?? ago(H);
    return {
      donor: donor._id,
      address: addr(p, f.details),
      location: loc(p, f.dLat ?? 0, f.dLng ?? 0),
      cookedAt,
      safeUntil: computeSafeUntil(f.category, cookedAt, f.safeHours),
      checklist: ['covered', 'fresh', 'hygienic'],
      foodType: f.foodType ?? 'mixed',
      ...f,
    };
  };

  // Open donations (fresh, so the board looks alive right after seeding)
  await Donation.insertMany([
    food(shapla, place.khilgaon, { title: 'Wedding kacchi biryani with borhani', category: 'biryani', servings: 120, foodType: 'nonveg', cookedAt: ago(0.5 * H), details: 'Hall 2, ground floor', notes: 'Packed in foil trays. Please bring bags.', history: [{ status: 'available', by: shapla._id }] }),
    food(kacchi, place.dhanmondi, { title: 'Chicken polao and egg curry', category: 'biryani', servings: 35, foodType: 'nonveg', cookedAt: ago(2.6 * H), details: 'Back kitchen door', history: [{ status: 'available', by: kacchi._id }] }),
    food(hall, place.birulia, { title: 'Rice, dal and mixed vegetables', category: 'rice_curry', servings: 60, foodType: 'veg', cookedAt: ago(1.2 * H), details: 'Dining hall, gate 3', history: [{ status: 'available', by: hall._id }] }),
    food(operator, place.banani, { title: 'Bakery bread and buns', category: 'bakery', servings: 40, foodType: 'veg', cookedAt: ago(6 * H), onBehalf: { name: 'Banani Bake House', phone: '01611000009' }, history: [{ status: 'available', by: operator._id, note: 'Posted by hotline' }] }),
    food(kacchi, place.dhanmondi, { title: 'Seasonal fruits (bananas, guava)', category: 'fruits', servings: 25, foodType: 'veg', cookedAt: ago(3 * H), dLat: 0.002, history: [{ status: 'available', by: kacchi._id }] }),
  ]);

  // A claimed donation waiting for a volunteer
  await Donation.create(
    food(shapla, place.khilgaon, {
      title: 'Milad mehmani: khichuri and beef',
      category: 'rice_curry', servings: 80, foodType: 'nonveg', cookedAt: ago(1 * H), dLat: -0.002,
      status: 'claimed', claimedBy: hope._id, hotspot: hotspots[0]._id, pickupCode: '482913',
      history: [{ status: 'available', by: shapla._id, at: ago(50 * 60_000) }, { status: 'claimed', by: hope._id, at: ago(40 * 60_000) }],
    }),
  );

  // Delivered history over the last two weeks, for the impact dashboard
  const delivered = [];
  const donors = [[shapla, place.khilgaon], [kacchi, place.dhanmondi], [hall, place.birulia]];
  const extra = [[place.tongi], [place.narayanganj]];
  for (let i = 0; i < 26; i++) {
    const [donor, p] = i % 5 === 3 ? [shapla, extra[i % 2][0]] : donors[i % 3];
    const deliveredAt = ago((i % 14) * D + (i % 4) * H + 2 * H);
    const collector = i % 2 ? tanvir : nusrat;
    delivered.push({
      donor: donor._id,
      title: ['Wedding biryani', 'Rice and chicken curry', 'Dal, rice and bhaji', 'Iftar items', 'Bread and cake'][i % 5],
      category: ['biryani', 'rice_curry', 'rice_curry', 'packaged', 'bakery'][i % 5],
      servings: [150, 40, 70, 30, 25][i % 5] + (i % 3) * 10,
      address: addr(p),
      location: loc(p),
      cookedAt: new Date(deliveredAt.getTime() - 3 * H),
      safeUntil: new Date(deliveredAt.getTime() + 1 * H),
      checklist: ['covered', 'fresh', 'hygienic'],
      status: 'delivered',
      claimedBy: i % 3 ? hope._id : rahmania._id,
      volunteer: collector._id,
      hotspot: hotspots[i % hotspots.length]._id,
      pickedUpAt: new Date(deliveredAt.getTime() - H),
      deliveredAt,
      history: [{ status: 'available', by: donor._id }, { status: 'claimed' }, { status: 'assigned', by: collector._id }, { status: 'picked_up' }, { status: 'delivered', by: collector._id, at: deliveredAt }],
    });
  }
  const done = await Donation.insertMany(delivered);
  await Expense.create({ donation: done[1]._id, user: tanvir._id, amount: 120, mode: 'rickshaw', note: 'Two rickshaw trips' });

  // An upcoming wedding, registered before it ends
  const tomorrow = new Date(Date.now() + D);
  tomorrow.setHours(19, 0, 0, 0);
  await Event.create({
    host: shapla._id, name: 'Rahman-Chowdhury wedding reception', type: 'wedding', venue: 'Shapla Community Center',
    address: addr(place.khilgaon, 'Road 5, Block C'), location: loc(place.khilgaon), startsAt: tomorrow,
    expectedEnd: new Date(tomorrow.getTime() + 4 * H), guests: 600, volunteers: [tanvir._id],
  });

  await Notification.create({ user: admin._id, title: '2 accounts are waiting for verification', link: '/admin' });

  console.log('\nSeed complete. Every account uses the password:', PASSWORD);
  console.table([
    ['Admin', '01700000000'], ['Hotline operator', '01700000001'],
    ['Donor: community center', '01711000001'], ['Donor: restaurant', '01711000002'],
    ['Organization: Hope Food Bank', '01811000001'], ['Volunteer: Tanvir', '01911000001'],
    ['Pending volunteer', '01911000003'],
  ].map(([role, phone]) => ({ role, phone })));
  await mongoose.disconnect();
}

run().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
