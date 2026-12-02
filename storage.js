/**
 * PetPal - Shared localStorage Database & Seed Layer
 * Provides CRUD helper functions and initial demo data seeding.
 */

(function (global) {
  'use strict';

  var KEY_PREFIX = 'petpal_';

  /**
   * Resolves a collection name into a consistent localStorage key.
   * @param {string} key
   * @returns {string}
   */
  function resolveKey(key) {
    if (!key) return KEY_PREFIX + 'unknown';
    return key.indexOf(KEY_PREFIX) === 0 ? key : KEY_PREFIX + key;
  }

  /**
   * Reads and parses JSON data from localStorage.
   * @param {string} key
   * @param {*} fallback
   * @returns {*}
   */
  function getData(key, fallback) {
    if (fallback === undefined) fallback = [];
    try {
      var raw = localStorage.getItem(resolveKey(key));
      if (raw === null || raw === undefined) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      console.error('PetPal Storage read error for key:', key, err);
      return fallback;
    }
  }

  /**
   * Serializes and writes data to localStorage.
   * @param {string} key
   * @param {*} value
   * @returns {boolean}
   */
  function setData(key, value) {
    try {
      localStorage.setItem(resolveKey(key), JSON.stringify(value));
      return true;
    } catch (err) {
      console.error('PetPal Storage write error for key:', key, err);
      return false;
    }
  }

  /**
   * Generates a unique ID with an optional prefix.
   * @param {string} prefix
   * @returns {string}
   */
  function generateId(prefix) {
    var cleanPrefix = prefix ? String(prefix) + '_' : 'id_';
    var timePart = Date.now().toString(36);
    var randPart = Math.random().toString(36).substring(2, 7);
    return cleanPrefix + timePart + randPart;
  }

  /**
   * Appends a new item to a stored array collection.
   * @param {string} key
   * @param {Object} item
   * @returns {Object} The added item (with generated id if absent)
   */
  function addItem(key, item) {
    var list = getData(key, []);
    if (!Array.isArray(list)) list = [];
    var record = Object.assign({}, item);
    if (!record.id) {
      record.id = generateId(key.replace(KEY_PREFIX, '').slice(0, 4));
    }
    if (!record.createdAt) {
      record.createdAt = new Date().toISOString();
    }
    list.unshift(record);
    setData(key, list);
    return record;
  }

  /**
   * Updates an item by ID in a stored array collection.
   * @param {string} key
   * @param {string} id
   * @param {Object} updates
   * @returns {Object|null} The updated item, or null if not found
   */
  function updateItem(key, id, updates) {
    var list = getData(key, []);
    if (!Array.isArray(list)) return null;
    var updatedRecord = null;
    var nextList = list.map(function (item) {
      if (item && item.id === id) {
        updatedRecord = Object.assign({}, item, updates, {
          updatedAt: new Date().toISOString()
        });
        return updatedRecord;
      }
      return item;
    });
    if (updatedRecord) {
      setData(key, nextList);
    }
    return updatedRecord;
  }

  /**
   * Deletes an item by ID from a stored array collection.
   * @param {string} key
   * @param {string} id
   * @returns {boolean} True if an item was removed
   */
  function deleteItem(key, id) {
    var list = getData(key, []);
    if (!Array.isArray(list)) return false;
    var nextList = list.filter(function (item) {
      return item && item.id !== id;
    });
    if (nextList.length === list.length) return false;
    setData(key, nextList);
    return true;
  }

  /**
   * Escapes HTML special characters to prevent XSS in template strings.
   * @param {*} value
   * @returns {string}
   */
  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Formats a numeric price as currency (or Free Adoption).
   * @param {number|string} amount
   * @param {boolean} freeLabel
   * @returns {string}
   */
  function formatPrice(amount, freeLabel) {
    var num = Number(amount) || 0;
    if (freeLabel && num === 0) return 'Free Adoption';
    return '$' + num.toFixed(2).replace(/\.00$/, '');
  }

  /**
   * Formats an ISO date string into a readable date.
   * @param {string} dateStr
   * @returns {string}
   */
  function formatDate(dateStr) {
    if (!dateStr) return 'N/A';
    var date = new Date(dateStr);
    if (isNaN(date.getTime())) return String(dateStr);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  /**
   * Returns an ISO YYYY-MM-DD date offset by days from today.
   * @param {number} offsetDays
   * @returns {string}
   */
  function relativeDateISO(offsetDays) {
    var d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().split('T')[0];
  }

  /**
   * Seeds realistic initial data on first load.
   */
  function seedInitialData() {
    if (localStorage.getItem(resolveKey('seeded_v2')) === 'true') {
      return;
    }

    var adminUser = {
      id: 'user_admin_1',
      name: 'PetPal Admin',
      email: 'admin@petpal.com',
      password: 'admin123',
      role: 'admin',
      phone: '555-0100',
      city: 'Austin',
      status: 'Active',
      blocked: false,
      createdAt: new Date(Date.now() - 86400000 * 30).toISOString()
    };

    var sampleOwner1 = {
      id: 'user_owner_1',
      name: 'Sarah Jenkins',
      email: 'owner@petpal.com',
      password: 'owner123',
      role: 'owner',
      phone: '555-0142',
      city: 'Austin',
      status: 'Active',
      blocked: false,
      createdAt: new Date(Date.now() - 86400000 * 20).toISOString()
    };

    var sampleOwner2 = {
      id: 'user_owner_2',
      name: 'David Miller',
      email: 'owner2@petpal.com',
      password: 'owner123',
      role: 'owner',
      phone: '555-0165',
      city: 'Denver',
      status: 'Active',
      blocked: false,
      createdAt: new Date(Date.now() - 86400000 * 16).toISOString()
    };

    var sampleSeller1 = {
      id: 'user_seller_1',
      name: 'Emily Clark (Paws Kennel)',
      email: 'seller@petpal.com',
      password: 'seller123',
      role: 'seller',
      phone: '555-0177',
      city: 'Seattle',
      status: 'Active',
      blocked: false,
      createdAt: new Date(Date.now() - 86400000 * 14).toISOString()
    };

    var sampleSeller2 = {
      id: 'user_seller_2',
      name: 'Lucas Reed (Happy Tails)',
      email: 'seller2@petpal.com',
      password: 'seller123',
      role: 'seller',
      phone: '555-0188',
      city: 'Chicago',
      status: 'Active',
      blocked: false,
      createdAt: new Date(Date.now() - 86400000 * 12).toISOString()
    };

    setData('users', [adminUser, sampleOwner1, sampleOwner2, sampleSeller1, sampleSeller2]);

    // 12 Realistic Sample Pets: 8 Approved, 3 Pending, 1 Rejected (with reason)
    var pets = [
      {
        id: 'pet_1',
        name: 'Bella',
        type: 'Dog',
        breed: 'Golden Retriever',
        age: 2,
        ageLabel: '2 years',
        price: 0,
        listingType: 'Adoption',
        city: 'Austin',
        gender: 'Female',
        vaccinated: true,
        characteristics: ['Friendly', 'Playful', 'Great with kids', 'House-trained'],
        description: 'Bella is a gentle, affectionate Golden Retriever who loves morning walks, swimming, and playing fetch in the yard.',
        image: 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=700&q=80',
        status: 'Approved',
        ownerId: 'user_owner_1',
        ownerName: 'Sarah Jenkins',
        createdAt: new Date(Date.now() - 86400000 * 10).toISOString()
      },
      {
        id: 'pet_2',
        name: 'Milo',
        type: 'Dog',
        breed: 'French Bulldog',
        age: 1,
        ageLabel: '1 year',
        price: 450,
        listingType: 'Sale',
        city: 'Seattle',
        gender: 'Male',
        vaccinated: true,
        characteristics: ['Affectionate', 'Apartment-friendly', 'Low shedding', 'Curious'],
        description: 'Milo is a cheerful French Bulldog pup with adorable bat ears. Loves short strolls and cozy afternoon naps on the couch.',
        image: 'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=700&q=80',
        status: 'Approved',
        ownerId: 'user_seller_1',
        ownerName: 'Emily Clark (Paws Kennel)',
        createdAt: new Date(Date.now() - 86400000 * 9).toISOString()
      },
      {
        id: 'pet_3',
        name: 'Luna',
        type: 'Cat',
        breed: 'Siamese',
        age: 1.5,
        ageLabel: '1.5 years',
        price: 0,
        listingType: 'Adoption',
        city: 'Denver',
        gender: 'Female',
        vaccinated: true,
        characteristics: ['Vocal', 'Intelligent', 'Indoor cat', 'Affectionate'],
        description: 'Luna has striking blue eyes and a curious personality. She loves interactive feather wands and sunny windowsills.',
        image: 'https://images.unsplash.com/photo-1513245543132-31f507417b26?auto=format&fit=crop&w=700&q=80',
        status: 'Approved',
        ownerId: 'user_owner_2',
        ownerName: 'David Miller',
        createdAt: new Date(Date.now() - 86400000 * 8).toISOString()
      },
      {
        id: 'pet_4',
        name: 'Oliver',
        type: 'Cat',
        breed: 'British Shorthair',
        age: 3,
        ageLabel: '3 years',
        price: 250,
        listingType: 'Sale',
        city: 'Chicago',
        gender: 'Male',
        vaccinated: true,
        characteristics: ['Calm', 'Independent', 'Plush coat', 'Gentle'],
        description: 'Oliver is a laid-back British Shorthair with a velvety blue-gray coat. Ideal for quiet homes and remote workers.',
        image: 'https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=700&q=80',
        status: 'Approved',
        ownerId: 'user_seller_2',
        ownerName: 'Lucas Reed (Happy Tails)',
        createdAt: new Date(Date.now() - 86400000 * 7).toISOString()
      },
      {
        id: 'pet_5',
        name: 'Clover',
        type: 'Rabbit',
        breed: 'Holland Lop',
        age: 0.8,
        ageLabel: '10 months',
        price: 60,
        listingType: 'Adoption',
        city: 'Austin',
        gender: 'Female',
        vaccinated: true,
        characteristics: ['Gentle', 'Litter-trained', 'Quiet', 'Loves greens'],
        description: 'Clover is an adorable floppy-eared Holland Lop who enjoys fresh romaine, timothy hay, and gentle head rubs.',
        image: 'https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?auto=format&fit=crop&w=700&q=80',
        status: 'Approved',
        ownerId: 'user_owner_1',
        ownerName: 'Sarah Jenkins',
        createdAt: new Date(Date.now() - 86400000 * 6).toISOString()
      },
      {
        id: 'pet_6',
        name: 'Kiwi',
        type: 'Bird',
        breed: 'Cockatiel',
        age: 1,
        ageLabel: '1 year',
        price: 120,
        listingType: 'Sale',
        city: 'Portland',
        gender: 'Male',
        vaccinated: false,
        characteristics: ['Musical', 'Hand-tamed', 'Social', 'Whistles tunes'],
        description: 'Kiwi is a bright, hand-tamed Cockatiel who whistles cheerful melodies and loves sitting on your shoulder.',
        image: 'https://images.unsplash.com/photo-1552728089-57bdde30beb3?auto=format&fit=crop&w=700&q=80',
        status: 'Approved',
        ownerId: 'user_seller_1',
        ownerName: 'Emily Clark (Paws Kennel)',
        createdAt: new Date(Date.now() - 86400000 * 5).toISOString()
      },
      {
        id: 'pet_7',
        name: 'Max',
        type: 'Dog',
        breed: 'Beagle',
        age: 4,
        ageLabel: '4 years',
        price: 0,
        listingType: 'Adoption',
        city: 'Denver',
        gender: 'Male',
        vaccinated: true,
        characteristics: ['Energetic', 'Scent hound', 'Friendly', 'Leash-trained'],
        description: 'Max is a happy-go-lucky Beagle with endless tail wags. He thrives in an active household with daily walks.',
        image: 'https://images.unsplash.com/photo-1505628346881-b72b27e84530?auto=format&fit=crop&w=700&q=80',
        status: 'Approved',
        ownerId: 'user_owner_2',
        ownerName: 'David Miller',
        createdAt: new Date(Date.now() - 86400000 * 4).toISOString()
      },
      {
        id: 'pet_8',
        name: 'Cleo',
        type: 'Cat',
        breed: 'Maine Coon',
        age: 2.5,
        ageLabel: '2.5 years',
        price: 380,
        listingType: 'Sale',
        city: 'Seattle',
        gender: 'Female',
        vaccinated: true,
        characteristics: ['Gentle giant', 'Fluffy', 'Dog-like loyalty', 'Social'],
        description: 'Cleo is a majestic Maine Coon with tufted ears and a sweet temperament. She gets along well with calm dogs.',
        image: 'https://images.unsplash.com/photo-1533738363-b7f5aef12965?auto=format&fit=crop&w=700&q=80',
        status: 'Approved',
        ownerId: 'user_seller_2',
        ownerName: 'Lucas Reed (Happy Tails)',
        createdAt: new Date(Date.now() - 86400000 * 3).toISOString()
      },
      {
        id: 'pet_9',
        name: 'Snowball',
        type: 'Rabbit',
        breed: 'Lionhead',
        age: 0.6,
        ageLabel: '7 months',
        price: 0,
        listingType: 'Adoption',
        city: 'Chicago',
        gender: 'Male',
        vaccinated: true,
        characteristics: ['Fluffy mane', 'Playful', 'Indoor bunny', 'Gentle'],
        description: 'Snowball has a cute fluffy mane and loves exploring safe indoor playpens and chewing applewood sticks.',
        image: 'https://images.unsplash.com/photo-1535241749838-299277b6305f?auto=format&fit=crop&w=700&q=80',
        status: 'Pending',
        ownerId: 'user_owner_1',
        ownerName: 'Sarah Jenkins',
        createdAt: new Date(Date.now() - 86400000 * 2.5).toISOString()
      },
      {
        id: 'pet_10',
        name: 'Sunny',
        type: 'Bird',
        breed: 'Budgerigar',
        age: 0.5,
        ageLabel: '6 months',
        price: 45,
        listingType: 'Sale',
        city: 'Austin',
        gender: 'Female',
        vaccinated: false,
        characteristics: ['Vibrant feathers', 'Chirpy', 'Easy care', 'Curious'],
        description: 'Sunny is a colorful yellow-green budgie who loves millet treats, mirrors, and morning chatter.',
        image: 'https://images.unsplash.com/photo-1452570053594-1b985d6ea890?auto=format&fit=crop&w=700&q=80',
        status: 'Pending',
        ownerId: 'user_seller_1',
        ownerName: 'Emily Clark (Paws Kennel)',
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString()
      },
      {
        id: 'pet_11',
        name: 'Rocky',
        type: 'Dog',
        breed: 'Australian Shepherd',
        age: 6,
        ageLabel: '6 years',
        price: 220,
        listingType: 'Sale',
        city: 'Portland',
        gender: 'Male',
        vaccinated: true,
        characteristics: ['Smart', 'Loyal', 'Obedience trained', 'Hiking buddy'],
        description: 'Rocky is a wise, loyal Aussie who already knows 10+ commands and loves trail adventures.',
        image: 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=700&q=80',
        status: 'Pending',
        ownerId: 'user_seller_2',
        ownerName: 'Lucas Reed (Happy Tails)',
        createdAt: new Date(Date.now() - 86400000 * 1.5).toISOString()
      },
      {
        id: 'pet_12',
        name: 'Nala',
        type: 'Cat',
        breed: 'Orange Tabby',
        age: 5,
        ageLabel: '5 years',
        price: 0,
        listingType: 'Adoption',
        city: 'Austin',
        gender: 'Female',
        vaccinated: true,
        characteristics: ['Sweet', 'Cuddly', 'Litter-trained', 'Calm'],
        description: 'Nala is a sweet senior tabby looking for a warm lap and a peaceful home. Very affectionate and gentle.',
        image: 'https://images.unsplash.com/photo-1574158622682-e40e69881006?auto=format&fit=crop&w=700&q=80',
        status: 'Rejected',
        rejectionReason: 'Please include recent vaccination verification and a clearer description of her indoor diet.',
        ownerId: 'user_owner_1',
        ownerName: 'Sarah Jenkins',
        createdAt: new Date(Date.now() - 86400000).toISOString()
      }
    ];
    setData('pets', pets);

    // 8 Pet Shop Products
    var products = [
      {
        id: 'prod_1',
        name: 'Wholesome Salmon & Sweet Potato Kibble',
        category: 'Food',
        price: 42.99,
        stock: 30,
        rating: 4.9,
        description: 'Grain-free, omega-rich dry dog food formulated for shiny coats and strong immunity (12 lb bag).',
        image: 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=600&q=80'
      },
      {
        id: 'prod_2',
        name: 'Organic Tuna & Pumpkin Cat Feast (12-Pack)',
        category: 'Food',
        price: 26.50,
        stock: 45,
        rating: 4.8,
        description: 'High-protein wet cat food with digestive pumpkin fiber and essential taurine.',
        image: 'https://images.unsplash.com/photo-1623387641168-d9803ddd3f35?auto=format&fit=crop&w=600&q=80'
      },
      {
        id: 'prod_3',
        name: 'Interactive Puzzle Treat Dispenser',
        category: 'Toys',
        price: 21.99,
        stock: 25,
        rating: 4.7,
        description: 'Mental stimulation puzzle toy that slows eating and keeps dogs and cats engaged for hours.',
        image: 'https://images.unsplash.com/photo-1576201836106-db1758fd1c97?auto=format&fit=crop&w=600&q=80'
      },
      {
        id: 'prod_4',
        name: 'Feather Teaser Wand & Crinkle Ball Set',
        category: 'Toys',
        price: 14.99,
        stock: 60,
        rating: 4.6,
        description: 'Natural feather wand with 3 replaceable lures and crinkle balls to spark your cat’s hunting instincts.',
        image: 'https://images.unsplash.com/photo-1545249390-6bdfa286032f?auto=format&fit=crop&w=600&q=80'
      },
      {
        id: 'prod_5',
        name: 'Breathable No-Pull Mesh Harness',
        category: 'Accessories',
        price: 28.00,
        stock: 35,
        rating: 4.8,
        description: 'Soft padded reflective dog harness with dual D-rings for stress-free, comfortable daily walks.',
        image: 'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=600&q=80'
      },
      {
        id: 'prod_6',
        name: 'Orthopedic Memory Foam Pet Bed',
        category: 'Accessories',
        price: 59.99,
        stock: 18,
        rating: 4.9,
        description: 'Ultra-plush washable bolster bed with supportive memory foam for restful joint relief.',
        image: 'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?auto=format&fit=crop&w=600&q=80'
      },
      {
        id: 'prod_7',
        name: 'Oatmeal & Aloe Soothing Pet Shampoo',
        category: 'Grooming',
        price: 16.50,
        stock: 50,
        rating: 4.7,
        description: 'Tear-free, hypoallergenic botanical wash that calms dry, itchy skin and leaves fur silky.',
        image: 'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&w=600&q=80'
      },
      {
        id: 'prod_8',
        name: 'Self-Cleaning Deshedding Slicker Brush',
        category: 'Grooming',
        price: 19.99,
        stock: 40,
        rating: 4.8,
        description: 'One-click bristle retraction brush that gently removes loose undercoat and tangles without scratching.',
        image: 'https://images.unsplash.com/photo-1591946614720-90a587da4a36?auto=format&fit=crop&w=600&q=80'
      }
    ];
    setData('products', products);

    // 6 Vet Slots / Veterinary Specialists
    var vets = [
      {
        id: 'vet_1',
        name: 'Dr. Elena Rostova',
        clinic: 'Paws & Claws Wellness Clinic',
        specialty: 'General Practice & Preventive Care',
        city: 'Austin',
        experience: '9 years',
        rating: 4.9,
        fee: 55,
        image: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=500&q=80',
        timeSlots: ['09:00 AM', '10:30 AM', '01:00 PM', '03:30 PM']
      },
      {
        id: 'vet_2',
        name: 'Dr. Marcus Chen',
        clinic: 'Emerald City Vet Hospital',
        specialty: 'Vaccinations & Internal Medicine',
        city: 'Seattle',
        experience: '12 years',
        rating: 4.8,
        fee: 65,
        image: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=500&q=80',
        timeSlots: ['09:30 AM', '11:00 AM', '02:00 PM', '04:00 PM']
      },
      {
        id: 'vet_3',
        name: 'Dr. Priya Patel',
        clinic: 'Mile High Exotic & Small Pet Care',
        specialty: 'Rabbits, Birds & Small Mammals',
        city: 'Denver',
        experience: '7 years',
        rating: 4.9,
        fee: 60,
        image: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=500&q=80',
        timeSlots: ['10:00 AM', '11:30 AM', '01:30 PM', '03:00 PM']
      },
      {
        id: 'vet_4',
        name: 'Dr. Liam O’Connor',
        clinic: 'Lakeshore Pet Dental & Surgery',
        specialty: 'Dental Care & Orthopedic Checkups',
        city: 'Chicago',
        experience: '14 years',
        rating: 4.7,
        fee: 75,
        image: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=500&q=80',
        timeSlots: ['08:30 AM', '10:00 AM', '02:30 PM', '04:30 PM']
      },
      {
        id: 'vet_5',
        name: 'Dr. Maya Alvarez',
        clinic: 'Rose City Feline & Canine Center',
        specialty: 'Dermatology & Allergy Care',
        city: 'Portland',
        experience: '8 years',
        rating: 4.8,
        fee: 58,
        image: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=500&q=80',
        timeSlots: ['09:00 AM', '11:00 AM', '01:00 PM', '03:00 PM']
      },
      {
        id: 'vet_6',
        name: 'Dr. Noah Brooks',
        clinic: 'Heartland Mobile & Clinic Vets',
        specialty: 'Puppy/Kitten Wellness & Nutrition',
        city: 'Austin',
        experience: '6 years',
        rating: 4.9,
        fee: 50,
        image: 'https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&w=500&q=80',
        timeSlots: ['10:00 AM', '12:00 PM', '02:00 PM', '05:00 PM']
      }
    ];
    setData('vets', vets);

    // 3 Lost & Found Posts
    var lostFound = [
      {
        id: 'lf_1',
        petName: 'Cooper (Corgi)',
        petType: 'Dog',
        status: 'Lost',
        image: 'https://images.unsplash.com/photo-1612536057832-2ff7ead58194?auto=format&fit=crop&w=600&q=80',
        description: 'Lost near Zilker Park wearing a blue collar with a brass bone tag. Very friendly and responds to "Cooper".',
        city: 'Austin',
        contact: '555-0142 (Sarah)',
        date: relativeDateISO(-2),
        userId: 'user_owner_1',
        userName: 'Sarah Jenkins',
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString()
      },
      {
        id: 'lf_2',
        petName: 'Tuxedo Cat with White Paws',
        petType: 'Cat',
        status: 'Found',
        image: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=600&q=80',
        description: 'Found wandering safely around Capitol Hill. Wearing a green breakaway collar without a tag. Currently safe indoors.',
        city: 'Seattle',
        contact: 'foundpets.sea@example.com',
        date: relativeDateISO(-1),
        userId: 'user_admin_1',
        userName: 'PetPal Admin',
        createdAt: new Date(Date.now() - 86400000).toISOString()
      },
      {
        id: 'lf_3',
        petName: 'Peanut (Lop Rabbit)',
        petType: 'Rabbit',
        status: 'Lost',
        image: 'https://images.unsplash.com/photo-1452857297128-d9c29adba80b?auto=format&fit=crop&w=600&q=80',
        description: 'Escaped from backyard hutch near Cherry Creek Trail. Caramel brown coat, gentle and likes carrots.',
        city: 'Denver',
        contact: '555-0198',
        date: relativeDateISO(-3),
        userId: 'user_owner_1',
        userName: 'Sarah Jenkins',
        createdAt: new Date(Date.now() - 86400000 * 3).toISOString()
      }
    ];
    setData('lostfound', lostFound);

    // Sample Health Pet Profiles for the seeded Pet Owner (includes an overdue vaccination!)
    var healthPets = [
      {
        id: 'hp_1',
        ownerId: 'user_owner_1',
        name: 'Bella',
        type: 'Dog',
        breed: 'Golden Retriever',
        age: '2 years',
        weight: '28 kg',
        image: 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=400&q=80',
        vaccinations: [
          {
            id: 'vac_1',
            vaccine: 'Rabies Booster',
            dateGiven: relativeDateISO(-380),
            nextDue: relativeDateISO(-15),
            vet: 'Dr. Elena Rostova',
            notes: 'Annual booster needed immediately'
          },
          {
            id: 'vac_2',
            vaccine: 'DHPP (Distemper/Parvo)',
            dateGiven: relativeDateISO(-180),
            nextDue: relativeDateISO(185),
            vet: 'Dr. Elena Rostova',
            notes: 'All good, no side effects'
          }
        ],
        dewormings: [
          {
            id: 'dew_1',
            medication: 'Heartgard Plus',
            dateGiven: relativeDateISO(-25),
            nextDue: relativeDateISO(5),
            notes: 'Monthly chewable tablet'
          }
        ],
        medicalHistory: [
          {
            id: 'med_1',
            title: 'Seasonal Pollen Sensitivity',
            recordType: 'Allergy',
            date: relativeDateISO(-90),
            notes: 'Mild paw licking in spring; managed with oatmeal bath.'
          }
        ],
        createdAt: new Date(Date.now() - 86400000 * 15).toISOString()
      }
    ];
    setData('health_pets', healthPets);

    // Sample Adoption Requests, Appointments, Orders, Notifications
    setData('adoptions', []);
    setData('appointments', [
      {
        id: 'appt_1',
        vetId: 'vet_1',
        vetName: 'Dr. Elena Rostova',
        clinic: 'Paws & Claws Wellness Clinic',
        userId: 'user_owner_1',
        userName: 'Sarah Jenkins',
        petName: 'Bella',
        date: relativeDateISO(2),
        timeSlot: '10:30 AM',
        reason: 'Annual Rabies booster & wellness check',
        fee: 55,
        status: 'Confirmed',
        createdAt: new Date().toISOString()
      }
    ]);
    setData('orders', []);
    setData('cart', []);
    setData('inquiries', []);
    setData('notifications', [
      {
        id: 'notif_1',
        userId: 'user_owner_1',
        title: 'Vaccination Overdue',
        message: 'Bella’s Rabies Booster was due on ' + relativeDateISO(-15) + '. Please book a vet visit.',
        type: 'warning',
        read: false,
        link: 'health.html',
        createdAt: new Date().toISOString()
      },
      {
        id: 'notif_2',
        userId: 'user_owner_1',
        title: 'Appointment Confirmed',
        message: 'Booked with Dr. Elena Rostova for Bella on ' + relativeDateISO(2) + ' at 10:30 AM.',
        type: 'success',
        read: false,
        link: 'vets.html',
        createdAt: new Date().toISOString()
      },
      {
        id: 'notif_3',
        userId: 'user_admin_1',
        title: '3 Pets Awaiting Approval',
        message: 'Snowball, Sunny, and Rocky are pending review in Pet Approvals.',
        type: 'info',
        read: false,
        link: 'admin-dashboard.html',
        createdAt: new Date().toISOString()
      },
      {
        id: 'notif_4',
        userId: 'user_owner_1',
        title: 'Listing Rejected: Nala',
        message: 'Nala was rejected: Please include recent vaccination verification and a clearer description of her indoor diet.',
        type: 'warning',
        read: false,
        link: 'owner-dashboard.html',
        createdAt: new Date().toISOString()
      }
    ]);

    localStorage.setItem(resolveKey('seeded_v2'), 'true');
  }

  // Seed immediately on script load
  seedInitialData();

  var api = {
    getData: getData,
    setData: setData,
    addItem: addItem,
    updateItem: updateItem,
    deleteItem: deleteItem,
    generateId: generateId,
    escapeHtml: escapeHtml,
    formatPrice: formatPrice,
    formatDate: formatDate,
    relativeDateISO: relativeDateISO,
    seedInitialData: seedInitialData
  };

  global.PetPalStorage = api;
  global.getData = getData;
  global.setData = setData;
  global.addItem = addItem;
  global.updateItem = updateItem;
  global.deleteItem = deleteItem;
  global.generateId = generateId;
})(window);
