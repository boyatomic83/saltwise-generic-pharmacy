export const CATEGORIES = [
  "Diabetes",
  "Cardiac & BP",
  "Gastro",
  "Antibiotics",
  "Thyroid",
  "Allergy",
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface Medicine {
  id: string;
  brandName: string;
  manufacturer: string;
  saltComposition: string;
  category: Category;
  packSize: string;
  /** Branded MRP for one pack, in ₹ */
  brandedMrp: number;
  genericName: string;
  genericManufacturer: string;
  /** Generic price for one pack, in ₹ (50–80% below brandedMrp) */
  genericPrice: number;
  requiresPrescription: boolean;
  isChronic: boolean;
  /** Tablets/capsules per pack — used for per-unit and 30-day-supply maths */
  unitsPerPack: number;
  /** Typical doses per day — used to annualise savings on chronic medicines */
  dosesPerDay: number;
  /** Short plain-language indication shown on the card */
  uses: string;
}

export type Variant = "branded" | "generic";

export interface CartItem {
  medicineId: string;
  variant: Variant;
  /** Number of packs */
  quantity: number;
}

/** A cart line joined with its medicine record */
export interface CartLine extends CartItem {
  medicine: Medicine;
}

export type PrescriptionStatus = "verifying" | "verified";

export interface Prescription {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  uploadedAt: string;
  /** Data URL (small images only) or a static path, for the preview thumbnail */
  previewUrl?: string;
  isSample: boolean;
  status: PrescriptionStatus;
}

export interface PrescriptionState {
  saved: Prescription[];
  activeId: string | null;
}

export type DeliveryTier = "express" | "standard" | "extended";

export interface DeliveryQuote {
  pincode: string;
  tier: DeliveryTier;
  city: string | null;
  headline: string;
  detail: string;
  /** ISO date string of the estimated delivery date */
  eta: string;
}

export interface OrderLine {
  medicineId: string;
  brandName: string;
  genericName: string;
  saltComposition: string;
  packSize: string;
  variant: Variant;
  quantity: number;
  unitPrice: number;
  brandedMrp: number;
  lineTotal: number;
  lineSaving: number;
}

export type PaymentMethod = "cod" | "upi";

export interface Order {
  id: string;
  createdAt: string;
  customerName: string;
  phone: string;
  address: string;
  paymentMethod: PaymentMethod;
  lines: OrderLine[];
  brandedTotal: number;
  netPayable: number;
  totalSaved: number;
  monthlySavings: number;
  annualSavings: number;
  delivery: DeliveryQuote;
  prescriptionFileName: string | null;
}

export type SortOption = "relevance" | "savings" | "price-low";
