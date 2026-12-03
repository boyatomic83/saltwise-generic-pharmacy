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

export type UserRole = "customer" | "pharmacist";

/** What the client is allowed to know about the signed-in user. */
export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  pharmacistRegNo: string | null;
}

export type PrescriptionStatus = "pending" | "approved" | "rejected";

/** A prescription as returned by the API (file bytes are served separately). */
export interface PrescriptionRecord {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  isSample: boolean;
  /** Medicines the patient asked this prescription to cover */
  requestedMedicineIds: string[];
  status: PrescriptionStatus;
  /** Medicines the pharmacist confirmed are on the prescription */
  approvedMedicineIds: string[];
  rejectionReason: string | null;
  reviewerNote: string | null;
  doctorName: string | null;
  doctorRegNo: string | null;
  prescribedOn: string | null;
  /** epoch ms; approved prescriptions stop covering orders after this */
  validUntil: number | null;
  reviewedAt: number | null;
  reviewerName: string | null;
  reviewerRegNo: string | null;
  createdAt: number;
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
  /** Approved prescriptions this order was dispensed against */
  prescriptionIds: string[];
  prescriptionFileName: string | null;
}

export type SortOption = "relevance" | "savings" | "price-low";
