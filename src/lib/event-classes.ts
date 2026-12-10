export type EventClassGroup = {
  id: string;
  label: string;
  eventCategories: string[];
  classes: string[];
};

export const EVENT_CLASS_GROUPS: EventClassGroup[] = [
  {
    id: "balap-motor",
    label: "Balap Motor",
    eventCategories: ["Kejuaraan", "Balap Motor"],
    classes: [
      "Bebek 4T 150cc Expert (MP1)",
      "Bebek 4T 150cc Novice (MP2)",
      "Bebek 4T 150cc Rookie (MP3)",
      "Bebek 4T 150cc Beginner (MP4)",
      "Bebek 2T 125cc Standar",
      "Bebek 2T 116cc Underbone",
      "Sport 2T 150cc Standar",
      "Matic 130cc Standar",
      "Matic 150cc Tune Up",
      "Supermoto 180cc Open",
    ],
  },
  {
    id: "drag-bike",
    label: "Drag Bike",
    eventCategories: ["Drag Race", "Drag Bike"],
    classes: [
      "Bracket 8 Detik (Motor)",
      "Bracket 9 Detik (Motor)",
      "Bracket 10 Detik (Motor)",
      "Sport 2T 155cc Frame Standar",
      "Bebek 4T 130cc Tune Up",
      "Bebek 4T 200cc Sleep Engine",
      "Matic 200cc Tune Up",
      "FFA (Free For All) 350cc",
    ],
  },
  {
    id: "motocross",
    label: "Motocross & GTX",
    eventCategories: ["Motocross"],
    classes: [
      "MX1 (250cc–450cc Open)",
      "MX2 Open",
      "MX 85cc",
      "MX 65cc",
      "SE 50cc (Usia Dini)",
      "Grasstrack Bebek Standar 116cc/125cc",
      "Grasstrack Bebek Modifikasi 4T 130cc",
      "Grasstrack Sport & Trail 155cc",
      "Adventure Trail / Enduro Open",
    ],
  },
  {
    id: "balap-mobil",
    label: "Balap Mobil & Slalom",
    eventCategories: ["Kejuaraan", "Balap Mobil"],
    classes: [
      "ITCR 1200",
      "ITCR 1500",
      "ITCR 1600 Max",
      "Slalom Kelas A (Standard)",
      "Slalom Kelas B (RWD)",
      "Slalom Kelas F (Modifikasi)",
      "Drifting Pro / Pro 2",
      "Time Attack / Touring Open",
    ],
  },
  {
    id: "drag-race",
    label: "Drag Race Mobil",
    eventCategories: ["Drag Race"],
    classes: [
      "Drag Race Bracket 9 Detik",
      "Drag Race Bracket 10 Detik",
      "Drag Race Bracket 11 Detik",
      "Drag Race Bracket 12 Detik",
      "City Car / Hatchback 1500cc",
      "Sedan Pro NA / Turbo",
      "FFA (Free For All) Mobil",
    ],
  },
  {
    id: "karting",
    label: "Karting",
    eventCategories: ["Karting"],
    classes: [
      "Cadet / Entry Level (60cc)",
      "Mini Rok",
      "Junior Rok / X30",
      "Senior Rok / X30",
      "Master / Shifter",
    ],
  },
  {
    id: "offroad",
    label: "Off-road & Rally",
    eventCategories: ["Off-road", "Kegiatan"],
    classes: [
      "Speed Off-road G1–G2 (1000cc–2500cc)",
      "Speed Off-road G3–G4 (2501cc–Open)",
      "Adventure Off-road 4x4 Individual",
      "Adventure Off-road 4x4 Team",
      "Sprint Rally (M1 / M2 / F1–F3)",
      "Rally Wisata",
    ],
  },
];

export const ALL_EVENT_CLASSES = EVENT_CLASS_GROUPS.flatMap((g) => g.classes);

export function getClassGroupsForEvent(eventCategory?: string | null, eventTitle?: string | null): EventClassGroup[] {
  const cat = (eventCategory ?? "").toLowerCase().trim();
  const title = (eventTitle ?? "").toLowerCase().trim();

  if (cat === "motocross" || (!cat && /motocross|grasstrack|gtx|enduro|trail/.test(title))) {
    return EVENT_CLASS_GROUPS.filter((g) => g.id === "motocross");
  }
  if (cat === "karting" || (!cat && /karting|gokart/.test(title))) {
    return EVENT_CLASS_GROUPS.filter((g) => g.id === "karting");
  }
  if (cat === "off-road" || cat === "offroad" || (!cat && /off-?road|rally/.test(title))) {
    return EVENT_CLASS_GROUPS.filter((g) => g.id === "offroad");
  }
  if (cat === "drag bike" || /drag\s*bike/.test(title)) {
    return EVENT_CLASS_GROUPS.filter((g) => g.id === "drag-bike");
  }
  if (cat === "drag race" || /drag\s*race/.test(title)) {
    return EVENT_CLASS_GROUPS.filter((g) => g.id === "drag-race" || g.id === "drag-bike");
  }
  if (cat === "balap motor" || /balap\s*motor|road\s*race/.test(title)) {
    return EVENT_CLASS_GROUPS.filter((g) => g.id === "balap-motor");
  }
  if (cat === "balap mobil" || /balap\s*mobil|slalom|drift|touring/.test(title)) {
    return EVENT_CLASS_GROUPS.filter((g) => g.id === "balap-mobil");
  }
  if (cat === "kejuaraan") {
    if (/motocross|grasstrack|gtx/.test(title)) return EVENT_CLASS_GROUPS.filter((g) => g.id === "motocross");
    if (/karting/.test(title)) return EVENT_CLASS_GROUPS.filter((g) => g.id === "karting");
    if (/off-?road|rally/.test(title)) return EVENT_CLASS_GROUPS.filter((g) => g.id === "offroad");
    if (/drag/.test(title)) return EVENT_CLASS_GROUPS.filter((g) => g.id === "drag-race" || g.id === "drag-bike");
    return EVENT_CLASS_GROUPS.filter((g) => g.id === "balap-motor" || g.id === "balap-mobil");
  }

  return EVENT_CLASS_GROUPS;
}

export function defaultGroupForEventCategory(eventCategory?: string | null, eventTitle?: string | null) {
  return getClassGroupsForEvent(eventCategory, eventTitle)[0]?.id ?? EVENT_CLASS_GROUPS[0].id;
}
