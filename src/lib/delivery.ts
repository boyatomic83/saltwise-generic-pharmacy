import type { DeliveryQuote, DeliveryTier } from "@/types";

/** Mock serviceability map: 3-digit PIN prefixes of metro hubs with next-day delivery. */
const EXPRESS_HUBS: Record<string, string> = {
  "110": "New Delhi",
  "122": "Gurugram",
  "201": "Noida",
  "400": "Mumbai",
  "401": "Thane",
  "411": "Pune",
  "560": "Bengaluru",
  "600": "Chennai",
  "500": "Hyderabad",
  "700": "Kolkata",
  "380": "Ahmedabad",
  "302": "Jaipur",
  "226": "Lucknow",
  "160": "Chandigarh",
};

/** 2-digit PIN prefixes for remote regions (North-East, J&K/Ladakh, islands). */
const EXTENDED_REGIONS: Record<string, string> = {
  "18": "Jammu & Kashmir",
  "19": "Jammu & Kashmir / Ladakh",
  "79": "North-East India",
  "78": "Assam",
  "74": "Andaman & Nicobar / West Bengal",
};

export function isValidPincode(pin: string): boolean {
  return /^[1-9][0-9]{5}$/.test(pin);
}

function addDays(from: Date, days: number): Date {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return d;
}

export function formatEta(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

/** Instant mock SLA lookup. Returns null for an invalid PIN. */
export function getDeliveryQuote(pin: string, now: Date = new Date()): DeliveryQuote | null {
  if (!isValidPincode(pin)) return null;

  const hub = EXPRESS_HUBS[pin.slice(0, 3)];
  const remote = EXTENDED_REGIONS[pin.slice(0, 2)];

  let tier: DeliveryTier;
  let city: string | null;
  let days: number;
  let headline: string;
  let detail: string;

  if (hub) {
    tier = "express";
    city = hub;
    days = 1;
    headline = "Express Next-Day Delivery Available";
    detail = `Ships from our ${hub} fulfilment centre — order before 9 PM.`;
  } else if (remote) {
    tier = "extended";
    city = remote;
    days = 6;
    headline = "Delivery in 5–7 days";
    detail = `Serviceable via partner courier to ${remote}.`;
  } else {
    tier = "standard";
    city = null;
    days = 3;
    headline = "Standard Delivery in 2–4 days";
    detail = "Serviceable via our national courier network.";
  }

  return { pincode: pin, tier, city, headline, detail, eta: addDays(now, days).toISOString() };
}
