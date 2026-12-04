export const ACCEPTED_ITEM_CATEGORIES = [
  "Study & Calculators",
  "Audio",
  "Tech & Power",
  "Hostel & Lifestyle",
] as const;

export interface StarterAcceptedItem {
  name: string;
  category: string;
}

export const DEFAULT_ACCEPTED_ITEMS: StarterAcceptedItem[] = [
  { name: "Scientific Calculators", category: "Study & Calculators" },
  { name: "Drawing Tablets", category: "Study & Calculators" },
  { name: "Engineering Instrument Sets", category: "Study & Calculators" },
  { name: "Arduino / Raspberry Pi Kits", category: "Study & Calculators" },
  { name: "Wireless Earbuds", category: "Audio" },
  { name: "Headphones", category: "Audio" },
  { name: "Portable Bluetooth Speakers", category: "Audio" },
  { name: "Power Banks", category: "Tech & Power" },
  { name: "Surge-Protected Multiplugs", category: "Tech & Power" },
  { name: "Keyboards & Mice", category: "Tech & Power" },
  { name: "External HDD / SSD", category: "Tech & Power" },
  { name: "Smartwatches & Fitness Bands", category: "Tech & Power" },
  { name: "Game Controllers", category: "Tech & Power" },
  { name: "Acoustic Guitars", category: "Hostel & Lifestyle" },
  { name: "Branded Watches", category: "Hostel & Lifestyle" },
];
