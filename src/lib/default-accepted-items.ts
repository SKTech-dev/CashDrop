export const ACCEPTED_ITEM_CATEGORIES = [
  "Calculators",
  "Audio",
  "Tech & PC",
  "Engineering & Hostel",
] as const;

export const DEFAULT_ACCEPTED_ITEM_IMAGE = "/images/default-item.svg";

export interface StarterAcceptedItem {
  name: string;
  category: (typeof ACCEPTED_ITEM_CATEGORIES)[number];
  estimatedValue: number;
  conditionNotes: string;
  imageUrl: string;
}

export const DEFAULT_ACCEPTED_ITEMS: StarterAcceptedItem[] = [
  {
    name: "Casio fx-991EX Scientific Calculator",
    category: "Calculators",
    estimatedValue: 5000,
    conditionNotes: "Original Casio only, working display & buttons, with slide cover.",
    imageUrl: DEFAULT_ACCEPTED_ITEM_IMAGE,
  },
  {
    name: "Casio fx-991CW Scientific Calculator",
    category: "Calculators",
    estimatedValue: 6000,
    conditionNotes: "Original Casio only, clean LCD screen & protective cover.",
    imageUrl: DEFAULT_ACCEPTED_ITEM_IMAGE,
  },
  {
    name: "Casio fx-991ES Plus / fx-570EX",
    category: "Calculators",
    estimatedValue: 3500,
    conditionNotes: "Original unit with responsive keys and working solar/battery power.",
    imageUrl: DEFAULT_ACCEPTED_ITEM_IMAGE,
  },
  {
    name: "Apple AirPods (2nd / 3rd Gen)",
    category: "Audio",
    estimatedValue: 18000,
    conditionNotes: "Authentic Apple only, charging case included, Find My turned OFF.",
    imageUrl: DEFAULT_ACCEPTED_ITEM_IMAGE,
  },
  {
    name: "Apple AirPods Pro (1st / 2nd Gen)",
    category: "Audio",
    estimatedValue: 26000,
    conditionNotes: "Original unit with working ANC, clean tips, Find My turned OFF.",
    imageUrl: DEFAULT_ACCEPTED_ITEM_IMAGE,
  },
  {
    name: "JBL Go 3 / Go 4 Portable Speaker",
    category: "Audio",
    estimatedValue: 7000,
    conditionNotes: "Original JBL only, clean grille, working Bluetooth & Type-C port.",
    imageUrl: DEFAULT_ACCEPTED_ITEM_IMAGE,
  },
  {
    name: "JBL Flip 5 / Flip 6 Speaker",
    category: "Audio",
    estimatedValue: 18000,
    conditionNotes: "Original JBL with distortion-free bass and strong battery hold.",
    imageUrl: DEFAULT_ACCEPTED_ITEM_IMAGE,
  },
  {
    name: "Sony WH-CH520 / Anker Soundcore Headphones",
    category: "Audio",
    estimatedValue: 9000,
    conditionNotes: "Clean ear cushions, unbroken headband, working Bluetooth & mic.",
    imageUrl: DEFAULT_ACCEPTED_ITEM_IMAGE,
  },
  {
    name: "Xiaomi / Redmi / Soundcore Wireless Earbuds",
    category: "Audio",
    estimatedValue: 4500,
    conditionNotes: "Both buds + charging case working properly, clean condition.",
    imageUrl: DEFAULT_ACCEPTED_ITEM_IMAGE,
  },
  {
    name: "Anker / Baseus / Xiaomi 20,000mAh Power Bank",
    category: "Tech & PC",
    estimatedValue: 6500,
    conditionNotes: "Original fast-charge / PD unit, zero battery swelling, all ports working.",
    imageUrl: DEFAULT_ACCEPTED_ITEM_IMAGE,
  },
  {
    name: "Mechanical Keyboard (Keychron / Redragon / RK)",
    category: "Tech & PC",
    estimatedValue: 8500,
    conditionNotes: "All switches & keycaps intact, USB cable/dongle included.",
    imageUrl: DEFAULT_ACCEPTED_ITEM_IMAGE,
  },
  {
    name: "Logitech G304 / MX Master / Razer Wireless Mouse",
    category: "Tech & PC",
    estimatedValue: 6500,
    conditionNotes: "Original mouse with USB receiver, zero double-click issues.",
    imageUrl: DEFAULT_ACCEPTED_ITEM_IMAGE,
  },
  {
    name: "External SSD / Portable HDD (1TB)",
    category: "Tech & PC",
    estimatedValue: 12000,
    conditionNotes: "Samsung/SanDisk/WD/Seagate, 100% drive health verified on laptop.",
    imageUrl: DEFAULT_ACCEPTED_ITEM_IMAGE,
  },
  {
    name: "PS4 DualShock / Xbox Wireless Controller",
    category: "Tech & PC",
    estimatedValue: 8000,
    conditionNotes: "Original controller only, no analog stick drift, working triggers.",
    imageUrl: DEFAULT_ACCEPTED_ITEM_IMAGE,
  },
  {
    name: "Wacom / Huion Drawing Tablet",
    category: "Tech & PC",
    estimatedValue: 9000,
    conditionNotes: "Includes stylus pen & USB cable, scratch-free active surface.",
    imageUrl: DEFAULT_ACCEPTED_ITEM_IMAGE,
  },
  {
    name: "Amazfit / Xiaomi Smart Watch / Band",
    category: "Tech & PC",
    estimatedValue: 7500,
    conditionNotes: "Charger included, screen scratch-free, unpaired from previous phone.",
    imageUrl: DEFAULT_ACCEPTED_ITEM_IMAGE,
  },
  {
    name: "Raspberry Pi 4 / Complete Arduino Kit",
    category: "Engineering & Hostel",
    estimatedValue: 9000,
    conditionNotes: "Working board tested with power, intact pins/sensors & box.",
    imageUrl: DEFAULT_ACCEPTED_ITEM_IMAGE,
  },
  {
    name: "Acoustic Guitar (Yamaha / Cort)",
    category: "Engineering & Hostel",
    estimatedValue: 16000,
    conditionNotes: "Straight neck, zero body cracks, all 6 tuning pegs & strings intact.",
    imageUrl: DEFAULT_ACCEPTED_ITEM_IMAGE,
  },
];
