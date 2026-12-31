/* ============================================================
   Faris Car Rentals Site — Fleet, Hubs, Add-ons & Config
   All base prices are stored in MYR (RM).
   ============================================================ */

window.FCR_CONFIG = {
  siteName: "Faris Car Rentals Site",
  currencies: {
    MYR: { symbol: "RM", rate: 1 },
    SGD: { symbol: "S$", rate: 0.30 },
    USD: { symbol: "$", rate: 0.22 }
  },
  locations: [
    "KLIA / KLIA2 Airport",
    "KL Sentral Station",
    "Shah Alam City Hub",
    "Subang Airport (SZB)",
    "Penang George Town",
    "Johor Bahru Sentral"
  ],
  addons: [
    {
      id: "cdw",
      name: "Full Protection Waiver (CDW)",
      desc: "Reduces collision excess to RM0 for peace of mind.",
      priceMYR: 35,
      perDay: true
    },
    {
      id: "extra-driver",
      name: "Additional Driver",
      desc: "Register one extra licensed driver on your agreement.",
      priceMYR: 25,
      perDay: false
    },
    {
      id: "child-seat",
      name: "ISOFIX Child Safety Seat",
      desc: "Sanitized convertible seat suitable for ages 1–6.",
      priceMYR: 20,
      perDay: true
    },
    {
      id: "smarttag",
      name: "SmartTAG + Touch 'n Go Card",
      desc: "Ready for highway tolls (excludes toll balance).",
      priceMYR: 15,
      perDay: false
    },
    {
      id: "unlimited-km",
      name: "Unlimited Mileage Upgrade",
      desc: "No daily distance cap for interstate road trips.",
      priceMYR: 30,
      perDay: true
    }
  ],
  promoCodes: {
    DRIVE10: {
      type: "percent",
      value: 10,
      minMYR: 0,
      description: "10% off base rental"
    },
    WEEKEND25: {
      type: "fixed",
      value: 25,
      minMYR: 300,
      description: "RM25 off orders over RM300"
    }
  },
  fpxBanks: [
    "Maybank2u",
    "CIMB Clicks",
    "Public Bank",
    "RHB Now",
    "Hong Leong Connect",
    "Bank Islam",
    "AmBank Online"
  ]
};

window.FCR_CARS = [
  {
    id: "car-civic",
    brand: "Honda",
    model: "Civic 1.5L RS Turbo",
    year: 2024,
    category: "Sedan",
    bodyType: "sedan",
    colorName: "Lunar Silver Metallic",
    colorPrimary: "#B8C0CA",
    colorDark: "#6E7887",
    colorLight: "#E6EBF1",
    seats: 5,
    doors: 4,
    transmission: "CVT Auto",
    fuel: "Petrol",
    luggage: "3 bags",
    pricePerDayMYR: 185,
    depositMYR: 300,
    rating: 4.9,
    featuredRank: 1,
    description: "Sharp, responsive executive sedan with Honda Sensing safety suite, turbocharged punch, and generous rear legroom for city runs or highway cruising.",
    features: ["Apple CarPlay", "Honda Sensing", "Reverse Camera", "Cruise Control", "Keyless Entry", "LED Headlights"],
    specs: {
      Engine: "1.5L VTEC Turbo",
      "Fuel Economy": "16.5 km/L",
      Airbags: "6 Airbags",
      Mileage: "250 km / day"
    }
  },
  {
    id: "car-corolla-cross",
    brand: "Toyota",
    model: "Corolla Cross Hybrid",
    year: 2025,
    category: "SUV",
    bodyType: "suv",
    colorName: "Platinum Pearl White",
    colorPrimary: "#E7ECEF",
    colorDark: "#9BA7B2",
    colorLight: "#FFFFFF",
    seats: 5,
    doors: 5,
    transmission: "E-CVT Auto",
    fuel: "Hybrid",
    luggage: "4 bags",
    pricePerDayMYR: 210,
    depositMYR: 300,
    rating: 4.9,
    featuredRank: 2,
    description: "Ultra-efficient hybrid crossover combining quiet electric city gliding with SUV ground clearance, panoramic view monitor, and a wide family boot.",
    features: ["Hybrid Synergy", "360° Camera", "Dual-Zone AC", "Blind Spot Monitor", "Power Tailgate", "Android Auto"],
    specs: {
      Engine: "1.8L Hybrid",
      "Fuel Economy": "23.3 km/L",
      Airbags: "7 Airbags",
      Mileage: "250 km / day"
    }
  },
  {
    id: "car-myvi",
    brand: "Perodua",
    model: "Myvi 1.5L AV",
    year: 2024,
    category: "Compact",
    bodyType: "hatchback",
    colorName: "Electric Cobalt",
    colorPrimary: "#2466D8",
    colorDark: "#123882",
    colorLight: "#6AA0F8",
    seats: 5,
    doors: 5,
    transmission: "D-CVT Auto",
    fuel: "Petrol",
    luggage: "2 bags",
    pricePerDayMYR: 95,
    depositMYR: 200,
    rating: 4.8,
    featuredRank: 3,
    description: "Malaysia's favorite nimble daily driver. Effortless to park anywhere, impressively frugal on fuel, and packed with modern ASA 3.0 safety tech.",
    features: ["ASA 3.0 Safety", "Bluetooth Audio", "USB-C Fast Charge", "Reverse Sensors", "Eco Idle", "Fold-Flat Rear"],
    specs: {
      Engine: "1.5L Dual VVT-i",
      "Fuel Economy": "21.1 km/L",
      Airbags: "6 Airbags",
      Mileage: "250 km / day"
    }
  },
  {
    id: "car-staria",
    brand: "Hyundai",
    model: "Staria 2.2L CRDi",
    year: 2024,
    category: "MPV",
    bodyType: "mpv",
    colorName: "Graphite Titanium",
    colorPrimary: "#4A5462",
    colorDark: "#242B34",
    colorLight: "#8794A6",
    seats: 10,
    doors: 5,
    transmission: "8-Speed Auto",
    fuel: "Diesel",
    luggage: "6 bags",
    pricePerDayMYR: 340,
    depositMYR: 500,
    rating: 4.9,
    featuredRank: 4,
    description: "Spacious futuristic MPV designed for family holidays, corporate airport transfers, and group getaways with panoramic side windows and smooth diesel torque.",
    features: ["10 Full Seats", "Dual Sliding Doors", "Rear Roof AC", "Wireless CarPlay", "360° Surround Cam", "USB Every Row"],
    specs: {
      Engine: "2.2L Turbo Diesel",
      "Fuel Economy": "13.2 km/L",
      Airbags: "6 Airbags",
      Mileage: "300 km / day"
    }
  },
  {
    id: "car-cx5",
    brand: "Mazda",
    model: "CX-5 2.5G AWD",
    year: 2024,
    category: "SUV",
    bodyType: "suv",
    colorName: "Soul Crystal Crimson",
    colorPrimary: "#A3222F",
    colorDark: "#5A1019",
    colorLight: "#E05A67",
    seats: 5,
    doors: 5,
    transmission: "6-Speed Auto",
    fuel: "Petrol",
    luggage: "4 bags",
    pricePerDayMYR: 245,
    depositMYR: 400,
    rating: 4.9,
    featuredRank: 5,
    description: "Refined driver-focused SUV with leather cabin acoustics, head-up display, confident all-wheel traction, and effortless overtaking power for highland drives.",
    features: ["Full Leather Cabin", "Bose Sound", "Head-Up Display", "Adaptive Cruise", "Power Seats", "AWD Traction"],
    specs: {
      Engine: "2.5L Skyactiv-G",
      "Fuel Economy": "14.1 km/L",
      Airbags: "6 Airbags",
      Mileage: "250 km / day"
    }
  },
  {
    id: "car-bmw330i",
    brand: "BMW",
    model: "330i M Sport",
    year: 2025,
    category: "Luxury",
    bodyType: "coupe",
    colorName: "Midnight Sapphire",
    colorPrimary: "#1A325C",
    colorDark: "#0B172C",
    colorLight: "#4B6DA6",
    seats: 5,
    doors: 4,
    transmission: "8-Speed Steptronic",
    fuel: "Petrol",
    luggage: "3 bags",
    pricePerDayMYR: 420,
    depositMYR: 800,
    rating: 5.0,
    featuredRank: 6,
    description: "Executive sports sedan delivering razor-sharp rear-wheel dynamics, curved OLED cockpit, ambient cabin lighting, and standout presence for business or special events.",
    features: ["Curved OLED Display", "M Sport Package", "Parking Assistant", "Harman Kardon", "Ambient Lighting", "Sunroof"],
    specs: {
      Engine: "2.0L TwinPower Turbo",
      "Fuel Economy": "15.2 km/L",
      Airbags: "6 Airbags",
      Mileage: "250 km / day"
    }
  }
];
