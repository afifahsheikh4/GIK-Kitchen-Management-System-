// Kitchen domain helpers: slot generation, formatting, savings math.
export type SlotKind = "breakfast" | "regular";

export interface SlotTemplate {
  start: Date;
  end: Date;
  duration: number; // minutes
  kind: SlotKind;
}

const MESS_MONTHLY_PKR = 9740; // illustrative mess cost
const KITCHEN_BUDGET = 500;
export const MONTHLY_SAVINGS = MESS_MONTHLY_PKR - KITCHEN_BUDGET; // 9240

export function monthlySavings() {
  return MONTHLY_SAVINGS;
}

export function savingsPerMeal(gasRate: number) {
  // Cafeteria meal ~ PKR 212; saving = 212 - gas charge
  return Math.max(0, 212 - gasRate);
}

export function fmtPKR(n: number) {
  return "PKR " + new Intl.NumberFormat("en-PK").format(Math.round(n));
}

export function fmtTime(d: Date) {
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function sameDay(a: Date, b: Date) {
  return a.toDateString() === b.toDateString();
}

/**
 * Generate slot templates for a chosen date.
 * Breakfast: 6:00 AM - 11:00 AM in 30-min slots
 * Regular: 11:00 AM - 6:00 AM next day, in `duration` (30 or 60) min slots
 */
export function generateSlots(date: Date, duration: 30 | 60): SlotTemplate[] {
  const slots: SlotTemplate[] = [];

  // Breakfast (always 30-min)
  const bStart = new Date(date);
  bStart.setHours(6, 0, 0, 0);
  const bEnd = new Date(date);
  bEnd.setHours(11, 0, 0, 0);
  for (let t = bStart.getTime(); t < bEnd.getTime(); t += 30 * 60_000) {
    slots.push({
      start: new Date(t),
      end: new Date(t + 30 * 60_000),
      duration: 30,
      kind: "breakfast",
    });
  }

  // Regular: 11:00 AM today -> 6:00 AM next day
  const rStart = new Date(date);
  rStart.setHours(11, 0, 0, 0);
  const rEnd = new Date(date);
  rEnd.setDate(rEnd.getDate() + 1);
  rEnd.setHours(6, 0, 0, 0);
  const step = duration * 60_000;
  for (let t = rStart.getTime(); t < rEnd.getTime(); t += step) {
    slots.push({
      start: new Date(t),
      end: new Date(t + step),
      duration,
      kind: "regular",
    });
  }
  return slots;
}

export const COOKING_TIPS = [
  "Soak rice for 20 minutes before cooking — fluffier daig every time! 🍚",
  "Add a pinch of salt to your tea while brewing for richer flavor. ☕",
  "Toast your spices for 30 seconds before adding to release the aroma. 🌶️",
  "Always rest your meat 5 minutes after cooking — juicier results. 🥩",
  "Sharp knife = safe knife. Dull blades cause more cuts. 🔪",
  "Caramelize onions on low heat — patience makes magic. 🧅",
  "Squeeze lemon on cut fruits to keep them fresh longer. 🍋",
];

export function randomTip() {
  return COOKING_TIPS[Math.floor(Math.random() * COOKING_TIPS.length)];
}
