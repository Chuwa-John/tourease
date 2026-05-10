import admin from 'firebase-admin';
import { readFileSync } from 'fs';

const serviceAccount = JSON.parse(readFileSync('./serviceAccountKey.json', 'utf8'));

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

const destinations = [
  {
    id: 'maasai-mara',
    name: 'Maasai Mara',
    country: 'Kenya',
    city: 'Narok',
    category: 'Safari',
    description: 'Witness the Great Migration and encounter the Big Five in Kenya\'s most iconic wildlife reserve.',
    image: 'https://images.unsplash.com/photo-1546268060-2592ff93ee24?w=800&q=80',
    rating: 4.9,
    reviewCount: 284,
    featured: true
  },
  {
    id: 'zanzibar',
    name: 'Zanzibar',
    country: 'Tanzania',
    city: 'Stone Town',
    category: 'Beach',
    description: 'Crystal-clear waters, white sand beaches, and rich Swahili culture on this magical island.',
    image: 'https://images.unsplash.com/photo-1573843981267-be1999ff37cd?w=800&q=80',
    rating: 4.8,
    reviewCount: 197,
    featured: true
  },
  {
    id: 'serengeti',
    name: 'Serengeti',
    country: 'Tanzania',
    city: 'Arusha',
    category: 'Safari',
    description: 'Endless plains teeming with wildlife, dramatic sunsets, and the world\'s greatest animal spectacle.',
    image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?w=800&q=80',
    rating: 4.9,
    reviewCount: 312,
    featured: true
  },
  {
    id: 'cape-town',
    name: 'Cape Town',
    country: 'South Africa',
    city: 'Cape Town',
    category: 'Adventure',
    description: 'Table Mountain, stunning coastlines, world-class food and wine in Africa\'s most beautiful city.',
    image: 'https://images.unsplash.com/photo-1580060839134-75a5edca2e99?w=800&q=80',
    rating: 4.7,
    reviewCount: 156,
    featured: false
  },
  {
    id: 'bwindi',
    name: 'Bwindi Forest',
    country: 'Uganda',
    city: 'Kabale',
    category: 'Wildlife',
    description: 'Trek through ancient rainforest to encounter endangered mountain gorillas in their natural habitat.',
    image: 'https://images.unsplash.com/photo-1589308078059-be1415eab4c3?w=800&q=80',
    rating: 4.9,
    reviewCount: 98,
    featured: false
  },
  {
    id: 'victoria-falls',
    name: 'Victoria Falls',
    country: 'Zambia',
    city: 'Livingstone',
    category: 'Adventure',
    description: 'Stand at the edge of the world\'s largest waterfall â€” the Smoke that Thunders.',
    image: 'https://images.unsplash.com/photo-1590523278191-995cbcda646b?w=800&q=80',
    rating: 4.8,
    reviewCount: 143,
    featured: false
  },
  {
    id: 'amboseli',
    name: 'Amboseli',
    country: 'Kenya',
    city: 'Kajiado',
    category: 'Safari',
    description: 'Iconic views of Kilimanjaro framing vast elephant herds on the open savannah.',
    image: 'https://images.unsplash.com/photo-1611348524140-53c9a25263d6?w=800&q=80',
    rating: 4.7,
    reviewCount: 176,
    featured: false
  },
  {
    id: 'diani-beach',
    name: 'Diani Beach',
    country: 'Kenya',
    city: 'Kwale',
    category: 'Beach',
    description: 'Award-winning white sand beach on the Kenyan coast with turquoise waters and coral reefs.',
    image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80',
    rating: 4.6,
    reviewCount: 134,
    featured: false
  }
];

const packages = [
  {
    id: 'pkg-001',
    destinationId: 'maasai-mara',
    destination: 'Maasai Mara',
    country: 'Kenya',
    title: 'Mara Migration Safari',
    category: 'Safari',
    duration: 5,
    groupSize: 8,
    price: 85000,
    originalPrice: 102000,
    currency: 'KES',
    description: 'Experience the Great Wildebeest Migration up close. Game drives morning and evening, bush meals, and luxury tented camp.',
    highlights: ['Daily game drives', 'Great Migration viewing', 'Bush breakfast', 'Expert naturalist guide', 'All meals included'],
    includes: ['Accommodation', 'All meals', 'Game drives', 'Park fees', 'Airport transfers'],
    excludes: ['Flights', 'Travel insurance', 'Personal expenses', 'Tips'],
    image: 'https://images.unsplash.com/photo-1546268060-2592ff93ee24?w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1516426122078-c23e76319801?w=800&q=80',
      'https://images.unsplash.com/photo-1611348524140-53c9a25263d6?w=800&q=80'
    ],
    rating: 4.9,
    reviewCount: 124,
    featured: true,
    availability: true,
    startDates: ['2025-07-15', '2025-08-01', '2025-08-15', '2025-09-01']
  },
  {
    id: 'pkg-002',
    destinationId: 'zanzibar',
    destination: 'Zanzibar',
    country: 'Tanzania',
    title: 'Zanzibar Island Escape',
    category: 'Beach',
    duration: 7,
    groupSize: 12,
    price: 65000,
    originalPrice: 78000,
    currency: 'KES',
    description: 'A week of pure paradise â€” white beaches, spice tours, Stone Town exploration, and snorkeling in crystal waters.',
    highlights: ['Spice farm tour', 'Stone Town walk', 'Snorkeling trip', 'Sunset dhow cruise', 'Beach resort stay'],
    includes: ['Beach resort accommodation', 'Breakfast & dinner', 'Spice tour', 'Snorkeling gear', 'Airport transfers'],
    excludes: ['Flights', 'Lunch', 'Travel insurance', 'Personal expenses'],
    image: 'https://images.unsplash.com/photo-1573843981267-be1999ff37cd?w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80'
    ],
    rating: 4.8,
    reviewCount: 89,
    featured: true,
    availability: true,
    startDates: ['2025-06-20', '2025-07-04', '2025-07-18', '2025-08-08']
  },
  {
    id: 'pkg-003',
    destinationId: 'serengeti',
    destination: 'Serengeti',
    country: 'Tanzania',
    title: 'Serengeti Big Five Safari',
    category: 'Safari',
    duration: 6,
    groupSize: 6,
    price: 120000,
    originalPrice: 145000,
    currency: 'KES',
    description: 'Hunt for the Big Five across Serengeti\'s endless plains. Luxury lodge, hot air balloon option, and expert ranger guides.',
    highlights: ['Big Five tracking', 'Luxury lodge stay', 'Hot air balloon (optional)', 'Night game drive', 'Ngorongoro day trip'],
    includes: ['Luxury lodge', 'Full board', 'Game drives', 'Park fees', 'Flying doctors insurance'],
    excludes: ['Flights', 'Balloon safari', 'Visa fees', 'Tips'],
    image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?w=800&q=80',
    images: [],
    rating: 4.9,
    reviewCount: 156,
    featured: true,
    availability: true,
    startDates: ['2025-07-10', '2025-08-05', '2025-09-12']
  },
  {
    id: 'pkg-004',
    destinationId: 'bwindi',
    destination: 'Bwindi Forest',
    country: 'Uganda',
    title: 'Gorilla Trekking Adventure',
    category: 'Wildlife',
    duration: 4,
    groupSize: 8,
    price: 180000,
    originalPrice: 210000,
    currency: 'KES',
    description: 'A life-changing encounter with mountain gorillas. Guided trek through ancient forest with experienced trackers.',
    highlights: ['Gorilla trekking permit', 'Expert trackers', 'Forest lodge stay', 'Community village visit', 'Certificate of achievement'],
    includes: ['Gorilla permit', 'Lodge accommodation', 'All meals', 'Transfers', 'Park fees'],
    excludes: ['Flights', 'Travel insurance', 'Personal expenses', 'Tips'],
    image: 'https://images.unsplash.com/photo-1589308078059-be1415eab4c3?w=800&q=80',
    images: [],
    rating: 5.0,
    reviewCount: 67,
    featured: false,
    availability: true,
    startDates: ['2025-06-15', '2025-07-20', '2025-08-25']
  },
  {
    id: 'pkg-005',
    destinationId: 'cape-town',
    destination: 'Cape Town',
    country: 'South Africa',
    title: 'Cape Town Discovery',
    category: 'Adventure',
    duration: 8,
    groupSize: 10,
    price: 95000,
    originalPrice: 115000,
    currency: 'KES',
    description: 'Table Mountain, Cape Peninsula, wine estates, and the vibrant V&A Waterfront in Africa\'s most stunning city.',
    highlights: ['Table Mountain cable car', 'Cape Peninsula tour', 'Wine estate visits', 'Boulders penguin colony', 'Cape of Good Hope'],
    includes: ['Hotel accommodation', 'Breakfast', 'Guided tours', 'Cable car tickets', 'Airport transfers'],
    excludes: ['Flights', 'Lunches & dinners', 'Travel insurance', 'Personal shopping'],
    image: 'https://images.unsplash.com/photo-1580060839134-75a5edca2e99?w=800&q=80',
    images: [],
    rating: 4.7,
    reviewCount: 92,
    featured: false,
    availability: true,
    startDates: ['2025-06-28', '2025-07-26', '2025-08-30']
  },
  {
    id: 'pkg-006',
    destinationId: 'victoria-falls',
    destination: 'Victoria Falls',
    country: 'Zambia',
    title: 'Victoria Falls Explorer',
    category: 'Adventure',
    duration: 5,
    groupSize: 12,
    price: 75000,
    originalPrice: 90000,
    currency: 'KES',
    description: 'Stand at the edge of the world\'s largest waterfall, bungee jump, white-water raft, and cruise the Zambezi at sunset.',
    highlights: ['Falls guided tour', 'Sunset Zambezi cruise', 'Bungee jumping option', 'White water rafting', 'Chobe day trip'],
    includes: ['Hotel stay', 'Breakfast', 'Falls tour', 'Zambezi cruise', 'Airport transfers'],
    excludes: ['Flights', 'Adventure activities', 'Travel insurance', 'Visas'],
    image: 'https://images.unsplash.com/photo-1590523278191-995cbcda646b?w=800&q=80',
    images: [],
    rating: 4.8,
    reviewCount: 78,
    featured: false,
    availability: true,
    startDates: ['2025-07-05', '2025-08-02', '2025-09-06']
  },
  {
    id: 'pkg-007',
    destinationId: 'amboseli',
    destination: 'Amboseli',
    country: 'Kenya',
    title: 'Kilimanjaro View Safari',
    category: 'Safari',
    duration: 3,
    groupSize: 8,
    price: 45000,
    originalPrice: 54000,
    currency: 'KES',
    description: 'Short but spectacular â€” elephant herds against Kilimanjaro\'s snow-capped peak. Perfect weekend escape.',
    highlights: ['Elephant herds', 'Kilimanjaro views', 'Bird watching', 'Maasai cultural visit', 'Sundowner drinks'],
    includes: ['Lodge accommodation', 'Full board', 'Game drives', 'Park fees', 'Nairobi transfers'],
    excludes: ['Personal expenses', 'Tips', 'Travel insurance'],
    image: 'https://images.unsplash.com/photo-1611348524140-53c9a25263d6?w=800&q=80',
    images: [],
    rating: 4.7,
    reviewCount: 103,
    featured: false,
    availability: true,
    startDates: ['2025-06-07', '2025-06-21', '2025-07-05', '2025-07-19']
  },
  {
    id: 'pkg-008',
    destinationId: 'diani-beach',
    destination: 'Diani Beach',
    country: 'Kenya',
    title: 'Diani Beach Retreat',
    category: 'Beach',
    duration: 4,
    groupSize: 15,
    price: 38000,
    originalPrice: 46000,
    currency: 'KES',
    description: 'Relax on award-winning Diani Beach, snorkel coral reefs, and enjoy fresh seafood on the Kenyan coast.',
    highlights: ['Beach resort stay', 'Snorkeling trip', 'Glass bottom boat', 'Seafood dinner', 'Colobus monkey walk'],
    includes: ['Beach resort', 'Breakfast & dinner', 'Snorkeling gear', 'Boat trip', 'Mombasa transfers'],
    excludes: ['Flights to Mombasa', 'Lunch', 'Personal expenses'],
    image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80',
    images: [],
    rating: 4.6,
    reviewCount: 88,
    featured: false,
    availability: true,
    startDates: ['2025-06-13', '2025-06-27', '2025-07-11', '2025-07-25']
  }
];

async function seed() {
  console.log('ðŸŒ Seeding destinations...');
  for (const dest of destinations) {
    await db.collection('destinations').doc(dest.id).set(dest);
    console.log(`  âœ… ${dest.name}`);
  }

  console.log('\nðŸ“¦ Seeding packages...');
  for (const pkg of packages) {
    await db.collection('packages').doc(pkg.id).set(pkg);
    console.log(`  âœ… ${pkg.title}`);
  }

  console.log('\nðŸŽ‰ Seeding complete!');
  process.exit(0);
}


  const usersRef = db.collection('users');
  const snap = await usersRef.where('email', '==', email).get();
  if (snap.empty) {
    console.log('âš ï¸  No user doc found â€” creating one with admin role...');
    await usersRef.add({
      email: email,
      firstName: 'Pascal',
      lastName: 'Chuwa',
      role: 'admin',
      createdAt: new Date()
    });
    console.log('âœ… Admin user document created for ' + email);
  } else {
    await snap.docs[0].ref.update({ role: 'admin' });
    console.log('âœ… ' + email + ' is now an admin');
  }
}
seed().catch(err => {
  console.error('❌ Seed error:', err);
  process.exit(1);
});