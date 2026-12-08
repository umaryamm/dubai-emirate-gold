export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

export type Category = "BAR" | "COIN" | "JEWELLERY";

export interface RateQuote {
  source: "FEED" | "MANUAL" | "OVERRIDE";
  recordedAt: string;
  base24kPerGram: string;
  priceLockSeconds: number;
  perGram: Record<"24K" | "22K" | "21K" | "18K", { buy: string; sell: string }>;
  perTola24k: { buy: string; sell: string };
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: Category;
  description: string;
  weightGrams: string;
  purity: string;
  karat: number;
  dimensions: string | null;
  manufacturer: string | null;
  images: string[];
  price: string | null;
  inStock: number;
  lock: { locked: boolean; message: string | null };
}

export type VerifyResult =
  | { result: "NOT_FOUND"; message: string }
  | {
      result: "VERIFIED" | "LOST_STOLEN";
      message: string;
      product: {
        name: string;
        category: Category;
        weightGrams: string;
        purity: string;
        karat: number;
        image: string | null;
      };
      serialNumber: string;
      certificateNumber: string;
      firstSoldAt: string | null;
      owner: { name: string; country: string; since: string | null } | null;
      inCompanyStock: boolean;
    };

/** Server-side GET. Returns null instead of throwing so pages still render if the API is down. */
export async function apiGet<T>(
  path: string,
  revalidateSeconds = 60,
): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}${path}`, {
      next: { revalidate: revalidateSeconds },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

const pkr = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });
export const formatRs = (value: string | number | null | undefined) =>
  value === null || value === undefined
    ? "Rs —"
    : `Rs ${pkr.format(Number(value))}`;

export const formatDate = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleDateString("en-PK", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

export const CATEGORY_LABEL: Record<Category, string> = {
  BAR: "Gold Bars",
  COIN: "Gold Coins",
  JEWELLERY: "Jewellery",
};

export type OrderStatus =
  | "AWAITING_CONFIRMATION"
  | "PENDING_PAYMENT"
  | "PAID"
  | "PROCESSING"
  | "SHIPPED"
  | "READY_FOR_PICKUP"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";

export interface Order {
  id: string;
  number: string;
  type: "PURCHASE" | "WORKER_ACTIVATION";
  status: OrderStatus;
  deliveryMethod: "DELIVERY" | "PICKUP" | "COMPANY_CUSTODY";
  address: string | null;
  city: string | null;
  subtotal: string;
  deliveryCharge: string;
  serviceCharge: string;
  tax: string;
  jobFileCharge: string;
  total: string;
  goldRateUsed: string;
  priceLockedUntil: string;
  createdAt: string;
  salePoint: { name: string; address: string } | null;
  items: {
    unitPrice: string;
    product: {
      name: string;
      slug: string;
      category: Category;
      weightGrams: string;
      karat: number;
    };
    item: { serialNumber: string } | null;
  }[];
  payments: {
    id: string;
    method: string;
    transactionId: string | null;
    amount: string;
    status: "PENDING" | "CONFIRMED" | "FAILED";
    createdAt: string;
  }[];
}

export interface SalePoint {
  id: string;
  name: string;
  address: string;
  phone: string | null;
  whatsapp: string | null;
  hours: string | null;
  city: { name: string; province: string };
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  AWAITING_CONFIRMATION: "We will call to confirm",
  PENDING_PAYMENT: "Waiting for payment",
  PAID: "Paid",
  PROCESSING: "Being prepared",
  SHIPPED: "On the way",
  READY_FOR_PICKUP: "Ready to collect",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  CASH_ON_DELIVERY: "Cash on delivery",
  JAZZCASH: "JazzCash",
  EASYPAISA: "Easypaisa",
  BANK_TRANSFER: "Bank transfer",
  CARD: "Card",
  WALLET_EARNINGS: "Wallet earnings",
  INVESTOR_CASH: "Investor cash",
};

export type CheckoutMethod =
  | "CASH_ON_DELIVERY"
  | "JAZZCASH"
  | "EASYPAISA"
  | "BANK_TRANSFER";
export interface PaymentMethods {
  methods: CheckoutMethod[];
  codMaxTotal: number;
}

export type WorkerRank = "WORKER" | "HEAD" | "SUPER_MANAGER";
export const RANK_LABEL: Record<WorkerRank, string> = {
  WORKER: "Worker",
  HEAD: "Head",
  SUPER_MANAGER: "Super Manager",
};

export interface WorkerDashboard {
  referralCode: string;
  status: "INACTIVE" | "ACTIVE" | "SUSPENDED";
  rank: WorkerRank;
  activatedAt: string | null;
  onWaitingList: boolean;
  jobConfirmedAt: string | null;
  city: { name: string; lockedAt: string | null };
  payout: {
    unlockBy: "PIECES" | "GRAMS";
    target: number;
    sold: number;
    soldPieces: number;
    soldGrams: number;
    unlocked: boolean;
  };
  coins: {
    id: string;
    name: string;
    serialNumber: string;
    inCompanyCustody: boolean;
    request: {
      status: "REQUESTED" | "DISPATCHED" | "COLLECTED" | "REJECTED";
      createdAt: string;
      deliveryMethod: string;
    } | null;
  }[];
  wallet: { pending: string; available: string; paidOut: string };
  minPayout: number;
  sales: { today: string; month: string; total: string };
  earnings: { own: string; team: string };
  team: {
    size: number;
    active: number;
    members: {
      name: string;
      city: string;
      rank: WorkerRank;
      status: string;
      joinedAt: string;
      sales: string;
      earnings: string;
    }[];
    levels: { level: number; count: number }[];
  };
}

export interface CommissionRow {
  id: string;
  kind: "OWN_SALE" | "TEAM_SALE" | "TEAM_BONUS";
  ratePct: string;
  baseAmount: string;
  amount: string;
  status: "PENDING" | "AVAILABLE" | "PAID" | "REVERSED";
  availableAt: string;
  createdAt: string;
  order: { number: string };
}

export interface PayoutRow {
  id: string;
  amount: string;
  method: string;
  accountInfo: string;
  status: "REQUESTED" | "APPROVED" | "PAID" | "REJECTED";
  reference: string | null;
  createdAt: string;
  paidAt: string | null;
}

export interface JoiningQuote {
  product: { name: string; slug: string; weightGrams: string; karat: number };
  coinPrice: string;
  jobFileCharge: string;
  total: string;
  pendingOrder: { number: string; paymentSubmitted: boolean } | null;
}
