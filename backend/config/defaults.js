// Default store settings. They seed the Settings document on a fresh
// database; after that Khansa edits everything from the admin panel.
//
// Prices are in PKR and follow Karachi home-baker rates for 2026: classic
// cream cakes around Rs 1,600/lb, premium flavours +Rs 300-400/lb, fondant
// theme cakes around Rs 2,600/lb with a 3 lb minimum, and a 50% advance on
// custom work.

module.exports = {
  brand: {
    name: "Cake By Khansa",
    tagline: "Custom cakes, cupcakes & desserts — baked at home, made to remember.",
    city: "Karachi",
    area: "Gulshan-e-Iqbal",
    phone: "+92 300 0000000",
    whatsapp: "923000000000",
    email: "hello@cakebykhansa.pk",
    instagram: "cakebykhansa",
    tiktok: "cakebykhansa",
    hours: "Orders 10 AM – 9 PM, every day",
  },

  announcement: {
    enabled: true,
    text: "Now taking pre-orders for birthdays, nikkah & Eid boxes — book 24 hours ahead, theme cakes 3 days ahead.",
  },

  // Baking capacity and lead times.
  ordering: {
    dailyCapacity: 8, // cake orders per delivery date
    blockedDates: [], // "YYYY-MM-DD" days Khansa is not baking
    bookingWindowDays: 60,
    advancePercent: 50,
    codLimit: 7000, // COD only for ready-menu orders up to this total
    egglessPerLb: 250,
    figurinePrice: 650,
    shapeSurcharge: { round: 0, square: 300, heart: 400 },
  },

  delivery: {
    pickup: { enabled: true, label: "Self pickup — Gulshan-e-Iqbal", note: "Exact pickup point is shared on WhatsApp once your order is confirmed." },
    freeAbove: 12000,
    otherAreasNote: "Outside our zones? We book a Bykea / InDrive rider and you pay the fare at actuals.",
    zones: [
      { name: "Gulshan-e-Iqbal", fee: 250, active: true },
      { name: "Gulistan-e-Johar", fee: 300, active: true },
      { name: "University Road / Safoora", fee: 350, active: true },
      { name: "Scheme 33 / Gulzar-e-Hijri", fee: 400, active: true },
      { name: "PECHS / Bahadurabad / Tariq Road", fee: 400, active: true },
      { name: "North Nazimabad / Nazimabad", fee: 450, active: true },
      { name: "FB Area / Gulberg", fee: 400, active: true },
      { name: "Saddar / Garden", fee: 450, active: true },
      { name: "Malir / Model Colony", fee: 450, active: true },
      { name: "Clifton", fee: 550, active: true },
      { name: "DHA", fee: 550, active: true },
      { name: "Korangi / Landhi", fee: 550, active: true },
      { name: "North Karachi / Surjani", fee: 600, active: true },
      { name: "Bahria Town Karachi", fee: 950, active: true },
    ],
    slots: [
      { id: "noon", label: "12 PM – 3 PM", fee: 0, active: true },
      { id: "afternoon", label: "3 PM – 6 PM", fee: 0, active: true },
      { id: "evening", label: "6 PM – 9 PM", fee: 0, active: true },
      { id: "midnight", label: "Midnight surprise (11:30 PM – 12:15 AM)", fee: 600, active: true },
    ],
  },

  payment: {
    methods: [
      { id: "cod", label: "Cash on Delivery", active: true },
      { id: "jazzcash", label: "JazzCash", active: true },
      { id: "easypaisa", label: "Easypaisa", active: true },
      { id: "bank", label: "Bank transfer / Raast", active: true },
    ],
    accounts: {
      jazzcash: { title: "Khansa", number: "0300 0000000" },
      easypaisa: { title: "Khansa", number: "0300 0000000" },
      bank: { bankName: "Meezan Bank", title: "Khansa", account: "0000 0000000000", iban: "PK00 MEZN 0000 0000 0000 0000" },
    },
  },

  // Sponge + filling combinations. Surcharges are per pound.
  flavours: [
    { id: "chocolate-fudge", name: "Chocolate Fudge", tier: "classic", surchargePerLb: 0, notes: "Moist chocolate sponge, rich fudge ganache", available: true },
    { id: "vanilla-caramel", name: "Vanilla Caramel Crunch", tier: "classic", surchargePerLb: 0, notes: "Vanilla sponge, caramel sauce, praline crunch", available: true },
    { id: "pineapple", name: "Pineapple Cream", tier: "classic", surchargePerLb: 0, notes: "Light vanilla sponge, fresh cream, pineapple", available: true },
    { id: "black-forest", name: "Black Forest", tier: "classic", surchargePerLb: 0, notes: "Chocolate sponge, cream, cherries, shavings", available: true },
    { id: "coffee-caramel", name: "Coffee Caramel", tier: "classic", surchargePerLb: 0, notes: "Coffee sponge, caramel, mocha cream", available: true },
    { id: "oreo", name: "Oreo Cookies & Cream", tier: "classic", surchargePerLb: 0, notes: "Chocolate sponge, Oreo cream", available: true },
    { id: "chocolate-malt", name: "Belgian Chocolate Malt", tier: "special", surchargePerLb: 300, notes: "Malted chocolate cream, crunchy malt balls", available: true },
    { id: "kitkat", name: "KitKat Crunch", tier: "special", surchargePerLb: 300, notes: "Chocolate sponge, KitKat crunch layer", available: true },
    { id: "red-velvet", name: "Red Velvet", tier: "premium", surchargePerLb: 400, notes: "Cocoa velvet sponge, cream cheese frosting", available: true },
    { id: "lotus-biscoff", name: "Lotus Biscoff", tier: "premium", surchargePerLb: 400, notes: "Biscoff spread, cookie crumb, caramel cream", available: true },
    { id: "nutella", name: "Nutella Hazelnut", tier: "premium", surchargePerLb: 400, notes: "Chocolate sponge, Nutella, toasted hazelnut", available: true },
    { id: "ferrero", name: "Ferrero Rocher", tier: "premium", surchargePerLb: 400, notes: "Hazelnut praline, chocolate ganache", available: true },
    { id: "pistachio-kunafa", name: "Pistachio Kunafa", tier: "premium", surchargePerLb: 450, notes: "The Dubai-chocolate favourite: pistachio cream, crisp kunafa", available: true },
    { id: "tres-leches", name: "Tres Leches (Three Milk)", tier: "premium", surchargePerLb: 400, notes: "Milk-soaked sponge, whipped cream", available: true },
    { id: "mango", name: "Fresh Mango", tier: "special", surchargePerLb: 300, notes: "Seasonal (May–August): Sindhri mango and cream", available: false, seasonal: true },
  ],

  // How a custom cake is finished. Price per pound and the minimum weight.
  styles: [
    { id: "cream", name: "Classic Cream", pricePerLb: 1600, minLb: 2, leadHours: 24, description: "Whipped-cream finish with piped borders and a message. Light and everyday-perfect." },
    { id: "buttercream", name: "Vintage Buttercream", pricePerLb: 1900, minLb: 1, leadHours: 24, description: "Lambeth piping, ruffles, bows and pastel palettes. The vintage & bento look." },
    { id: "fondant", name: "Fondant Theme", pricePerLb: 2600, minLb: 3, leadHours: 72, description: "Smooth fondant with hand-modelled figures and theme details." },
    { id: "photo", name: "Photo Print", pricePerLb: 1800, minLb: 2, leadHours: 24, extra: 600, description: "Edible photo print of your picture, logo or character on a cream cake." },
    { id: "tiered", name: "Tiered Celebration", pricePerLb: 2800, minLb: 5, leadHours: 168, description: "Two or three tiers for nikkah, walima, mehndi and milestone birthdays." },
  ],

  occasions: [
    { id: "birthday", name: "Birthday" },
    { id: "first-birthday", name: "1st Birthday" },
    { id: "anniversary", name: "Anniversary" },
    { id: "nikkah", name: "Nikkah & Wedding" },
    { id: "mehndi", name: "Mehndi / Mayun / Dholki" },
    { id: "bride-to-be", name: "Bride to Be" },
    { id: "baby", name: "Baby Shower / Aqiqa" },
    { id: "eid", name: "Eid & Ramzan" },
    { id: "religious", name: "Umrah / Hajj Mubarak" },
    { id: "mothers-day", name: "Mother's / Father's Day" },
    { id: "love", name: "Just Because / Love" },
    { id: "apology", name: "Sorry" },
    { id: "congrats", name: "Congratulations / Result Day" },
    { id: "corporate", name: "Corporate & School" },
  ],

  addons: [
    { id: "candles", name: "Candle set (12)", price: 150, category: "candles", active: true },
    { id: "number-candle", name: "Gold number candle", price: 200, category: "candles", active: true },
    { id: "sparkler", name: "Sparkler candle", price: 300, category: "candles", active: true },
    { id: "topper-hbd", name: "Acrylic 'Happy Birthday' topper", price: 450, category: "toppers", active: true },
    { id: "topper-name", name: "Personalised name topper", price: 950, category: "toppers", active: true },
    { id: "butterflies", name: "Butterfly toppers (set of 6)", price: 400, category: "toppers", active: true },
    { id: "card", name: "Handwritten note card", price: 250, category: "gifts", active: true },
    { id: "bouquet", name: "Fresh rose bouquet", price: 2500, category: "gifts", active: true, image: "/images/cakes/rose-bouquet.webp" },
    { id: "gajra", name: "Gajra pair (mogra & rose)", price: 700, category: "gifts", active: true, image: "/images/cakes/gajra-pair.webp" },
    { id: "balloons", name: "Balloon bunch (6)", price: 800, category: "gifts", active: true },
    { id: "knife", name: "Cake knife & plates", price: 150, category: "extras", active: true },
  ],

  coupons: [
    { code: "WELCOME300", type: "flat", value: 300, minSubtotal: 3000, firstOrderOnly: true, active: true, description: "Rs. 300 off your first order of Rs. 3,000+" },
    { code: "SWEET10", type: "percent", value: 10, minSubtotal: 6000, firstOrderOnly: false, active: true, description: "10% off orders of Rs. 6,000+" },
  ],

  classes: {
    enabled: true,
    intro: "Small-batch, hands-on baking classes at home — perfect for beginners and future home bakers.",
    list: [
      { title: "Cake Basics", level: "Beginner", duration: "1 day · 4 hours", price: 6500, description: "Sponge, syrup, whipped cream, levelling, crumb coat and a clean piped finish." },
      { title: "Bento & Vintage Piping", level: "Beginner–Intermediate", duration: "1 day · 4 hours", price: 7500, description: "Buttercream that holds in Karachi heat, lambeth borders, bows, lettering." },
      { title: "Fondant & Figurines", level: "Intermediate", duration: "2 days · 8 hours", price: 14000, description: "Covering a cake, sharp edges, and modelling simple theme figures." },
      { title: "Brownies, Cupcakes & Dessert Boxes", level: "All levels", duration: "1 day · 3 hours", price: 5500, description: "Fudgy brownies, cupcakes, tubs and how to box and price them for sale." },
    ],
  },

  policies: {
    ordering:
      "Classic menu cakes, bento cakes, cupcakes and brownies need 24 hours. Fondant theme cakes need 3 days and tiered cakes 7 days. Eid, wedding season and weekends book out early, so order as soon as you can.",
    payment:
      "Ready-menu orders up to Rs. 7,000 can be paid cash on delivery. Custom, theme and tiered cakes need a 50% advance by JazzCash, Easypaisa or bank transfer to lock your date; the balance is paid on delivery or pickup.",
    delivery:
      "We deliver across Karachi in three daytime slots and a midnight surprise slot. Delivery fees depend on your area and are shown at checkout. Free delivery on orders above Rs. 12,000. Self pickup from Gulshan-e-Iqbal is free.",
    cancellation:
      "You can cancel free of charge until we start baking (usually the day before delivery). After that the advance can't be refunded because ingredients and decorations are already made for you.",
    quality:
      "Please check your cake when it arrives. If something isn't right, send a photo on WhatsApp within 2 hours and we'll make it right. Keep cream cakes refrigerated and out of the sun; take them out 15 minutes before serving.",
    ingredients:
      "Everything is 100% halal. We use no gelatin and no alcohol, and our vanilla is alcohol-free. Many cakes contain nuts, dairy, eggs and gluten. Eggless sponge is available on most cakes for a small extra charge.",
    customDesign:
      "Send us a reference photo or describe your idea. We recreate the theme in our own hand-made style. Licensed characters are made as hand-crafted tributes or edible prints. Very detailed designs may need a price adjustment, which we always confirm before baking.",
  },

  servingGuide: [
    { weight: "1 lb", serves: "4–6", size: '6" bento / single layer' },
    { weight: "2 lb", serves: "10–14", size: '7" round' },
    { weight: "3 lb", serves: "16–22", size: '8" round' },
    { weight: "4 lb", serves: "25–30", size: '9" round' },
    { weight: "5 lb", serves: "35–40", size: '10" round or 2 small tiers' },
    { weight: "8 lb", serves: "55–65", size: "2 tiers" },
    { weight: "12 lb", serves: "85–100", size: "3 tiers" },
  ],
};
