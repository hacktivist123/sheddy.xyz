import { trackpadNote } from "@/data/uses";

export const equipment = [
  [
    "Desk",
    "Electric desk",
    "I can switch between sitting and standing.",
    "Desk",
    -0.04,
    0.45,
  ],
  [
    "Landscape",
    "Samsung S27A800U",
    "My 27-inch landscape display.",
    "Samsung",
    0,
    0.06,
  ],
  [
    "Portrait",
    "BenQ PD2705U",
    "I use this vertical 4K monitor for reading.",
    "BenQ",
    0.32,
    0.07,
  ],
  [
    "Keyboard",
    "AULA F75 Pro",
    "My mechanical keyboard with a rotary dial.",
    "AULA_F75_Pro",
    0.15,
    0.82,
  ],
  ["Trackpad", "Magic Trackpad", trackpadNote, "MagicTrackpad", -0.26, 1.1],
  [
    "Headphones",
    "Nothing Headphone (1)",
    "My everyday headphones.",
    "NothingHeadphone1",
    -0.27,
    0.95,
  ],
  [
    "Microphone",
    "FIFINE A6T",
    "My USB mic and boom arm.",
    "FIFINE_A6T",
    0.29,
    0.26,
  ],
  ["Webcam", "AnkerWork C310", "My 4K webcam.", "AnkerWorkC310", -0.18, 0.15],
  [
    "Notebook",
    "reMarkable 2",
    "I use it to take notes, read and review agent plans.",
    "Remarkable2",
    -0.25,
    1.08,
  ],
  [
    "Charger",
    "iTek wireless charger",
    "One stand for my iPhone and AirPods.",
    "iTek",
    -0.25,
    0.34,
  ],
  ["Clock", "Digital clock", "", "DigitalClock", -0.4, 0.14],
  [
    "Light",
    "TYUTE corner lamp",
    "This is where the pink glow comes from.",
    "TYUTE",
    0.05,
    0.51,
  ],
  [
    "Open MacBook",
    "MacBook Air",
    "My daily driver, the 15-inch M5 MacBook Air.",
    "MacBookOpen",
    -0.12,
    0.42,
  ],
  ["Closed MacBook", "MacBook Pro", "M5 Pro.", "MacBookClosed", -0.19, 0.95],
  [
    "Lenovo",
    "Lenovo X13 Gen 2",
    "My home server running Ubuntu.",
    "Lenovo",
    -0.82,
    0.42,
  ],
  [
    "Speaker",
    "HomePod mini",
    "I use it for music at my desk.",
    "Speaker",
    -0.28,
    0.54,
  ],
  ["Plant", "Succulent", "", "Succulent", -0.28, 0.57],
  ["Books", "Books", "", "Books", -0.62, 0.82],
  ["Stand", "Phone stand", "", "WirelessDock", 0.22, 0.53],
  [
    "Coffee",
    "Coffee mug",
    "Double Espresso Dolce from my Nespresso Vertuo Pop.",
    "CoffeeMug",
    -0.4,
    0.64,
  ],
] as const;
export function group(o: import("three").Object3D) {
  for (let n: import("three").Object3D | null = o; n; n = n.parent) {
    const match = equipment.findIndex((row) => row[3] === n.name);
    if (n.name === "HeightControls" || n.name === "MonitorArms") return 0;
    if (match >= 0) return match;
  }
  return -1;
}
