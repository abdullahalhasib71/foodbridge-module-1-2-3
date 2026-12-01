// Mirrors server/models/shared.js
export const CATEGORIES = {
  rice_curry: { en: 'Rice & curry', bn: 'ভাত-তরকারি', hours: 4, hue: 'turmeric', hex: '#F4B740' },
  biryani: { en: 'Biryani / polao', bn: 'বিরিয়ানি / পোলাও', hours: 4, hue: 'saffron', hex: '#F08A4B' },
  bakery: { en: 'Bread & bakery', bn: 'রুটি ও বেকারি', hours: 12, hue: 'caramel', hex: '#D9A066' },
  sweets: { en: 'Sweets', bn: 'মিষ্টি', hours: 12, hue: 'rose', hex: '#EC6F9A' },
  fruits: { en: 'Fruits', bn: 'ফল', hours: 24, hue: 'lime', hex: '#7DBE4C' },
  dry: { en: 'Dry food', bn: 'শুকনো খাবার', hours: 48, hue: 'ocean', hex: '#4FA3D9' },
  packaged: { en: 'Packaged food', bn: 'প্যাকেটজাত খাবার', hours: 72, hue: 'lilac', hex: '#8C7AE6' },
};

// Full class names so Tailwind keeps them in the build.
export const HUE = {
  turmeric: { tile: 'bg-turmeric-soft text-turmeric-dark', chip: 'bg-turmeric-soft text-turmeric-dark ring-turmeric/40', fill: 'text-turmeric' },
  saffron: { tile: 'bg-saffron-soft text-saffron-dark', chip: 'bg-saffron-soft text-saffron-dark ring-saffron/40', fill: 'text-saffron' },
  caramel: { tile: 'bg-caramel-soft text-caramel-dark', chip: 'bg-caramel-soft text-caramel-dark ring-caramel/40', fill: 'text-caramel' },
  rose: { tile: 'bg-rose-soft text-rose-dark', chip: 'bg-rose-soft text-rose-dark ring-rose/40', fill: 'text-rose' },
  lime: { tile: 'bg-lime-soft text-lime-dark', chip: 'bg-lime-soft text-lime-dark ring-lime/40', fill: 'text-lime' },
  ocean: { tile: 'bg-ocean-soft text-ocean-dark', chip: 'bg-ocean-soft text-ocean-dark ring-ocean/40', fill: 'text-ocean' },
  lilac: { tile: 'bg-lilac-soft text-lilac-dark', chip: 'bg-lilac-soft text-lilac-dark ring-lilac/40', fill: 'text-lilac' },
};
export const COOKED = ['rice_curry', 'biryani'];

export const FOOD_TYPES = {
  veg: { en: 'Vegetarian', bn: 'নিরামিষ' },
  nonveg: { en: 'Non-vegetarian', bn: 'আমিষ' },
  mixed: { en: 'Mixed', bn: 'মিশ্র' },
};

export const STATUSES = {
  available: { en: 'Available', bn: 'পাওয়া যাচ্ছে', tone: 'leaf' },
  claimed: { en: 'Claimed', bn: 'দাবি করা হয়েছে', tone: 'turmeric' },
  assigned: { en: 'Volunteer assigned', bn: 'স্বেচ্ছাসেবক নির্ধারিত', tone: 'ocean' },
  picked_up: { en: 'On the way', bn: 'পথে আছে', tone: 'lilac' },
  delivered: { en: 'Delivered', bn: 'পৌঁছে গেছে', tone: 'brand' },
  expired: { en: 'Expired', bn: 'মেয়াদ শেষ', tone: 'muted' },
  cancelled: { en: 'Cancelled', bn: 'বাতিল', tone: 'muted' },
};

export const ROLES = {
  donor: { en: 'Donor', bn: 'দাতা' },
  partner: { en: 'Organization', bn: 'সংগঠন' },
  volunteer: { en: 'Volunteer', bn: 'স্বেচ্ছাসেবক' },
  operator: { en: 'Hotline operator', bn: 'হটলাইন অপারেটর' },
  admin: { en: 'Admin', bn: 'অ্যাডমিন' },
};

export const EVENT_TYPES = {
  wedding: { en: 'Wedding', bn: 'বিয়ে' },
  milad: { en: 'Milad / kulkhani', bn: 'মিলাদ / কুলখানি' },
  iftar: { en: 'Iftar party', bn: 'ইফতার মাহফিল' },
  corporate: { en: 'Corporate event', bn: 'অফিসের অনুষ্ঠান' },
  other: { en: 'Other', bn: 'অন্যান্য' },
};

export const HOTSPOT_TYPES = {
  station: { en: 'Railway station', bn: 'রেলস্টেশন' },
  terminal: { en: 'Bus or launch terminal', bn: 'বাস বা লঞ্চ টার্মিনাল' },
  slum: { en: 'Slum area', bn: 'বস্তি এলাকা' },
  shelter: { en: 'Shelter or orphanage', bn: 'আশ্রয়কেন্দ্র বা এতিমখানা' },
  street: { en: 'Street', bn: 'রাস্তা' },
  other: { en: 'Other', bn: 'অন্যান্য' },
};

export const CHECKLIST = [
  { id: 'covered', en: 'Food is covered and stored away from dust and flies', bn: 'খাবার ঢাকা আছে, ধুলা-মাছি থেকে দূরে রাখা' },
  { id: 'fresh', en: 'It has not spoiled, smelled off, or been reheated more than once', bn: 'নষ্ট হয়নি, গন্ধ নেই, একবারের বেশি গরম করা হয়নি' },
  { id: 'hygienic', en: 'It was cooked and handled hygienically', bn: 'স্বাস্থ্যসম্মতভাবে রান্না ও পরিবেশন করা হয়েছে' },
];

export const DHAKA = { lat: 23.8103, lng: 90.4125 };

export const DIVISIONS = {
  Dhaka: ['Dhaka', 'Faridpur', 'Gazipur', 'Gopalganj', 'Kishoreganj', 'Madaripur', 'Manikganj', 'Munshiganj', 'Narayanganj', 'Narsingdi', 'Rajbari', 'Shariatpur', 'Tangail'],
  Chattogram: ['Bandarban', 'Brahmanbaria', 'Chandpur', 'Chattogram', "Cox's Bazar", 'Cumilla', 'Feni', 'Khagrachhari', 'Lakshmipur', 'Noakhali', 'Rangamati'],
  Rajshahi: ['Bogura', 'Chapainawabganj', 'Joypurhat', 'Naogaon', 'Natore', 'Pabna', 'Rajshahi', 'Sirajganj'],
  Khulna: ['Bagerhat', 'Chuadanga', 'Jashore', 'Jhenaidah', 'Khulna', 'Kushtia', 'Magura', 'Meherpur', 'Narail', 'Satkhira'],
  Barishal: ['Barguna', 'Barishal', 'Bhola', 'Jhalokati', 'Patuakhali', 'Pirojpur'],
  Sylhet: ['Habiganj', 'Moulvibazar', 'Sunamganj', 'Sylhet'],
  Rangpur: ['Dinajpur', 'Gaibandha', 'Kurigram', 'Lalmonirhat', 'Nilphamari', 'Panchagarh', 'Rangpur', 'Thakurgaon'],
  Mymensingh: ['Jamalpur', 'Mymensingh', 'Netrokona', 'Sherpur'],
};

export const toLatLng = (p) => (p?.coordinates ? { lat: p.coordinates[1], lng: p.coordinates[0] } : null);
