export type DeviceCategory = "iphone" | "ps5" | "switch";

export interface ModelPrice {
  _id: string;
  category: DeviceCategory;
  modelCode: string;
  modelName: string;
  storageGb?: number;
  color?: string;
  buyPrice: number;
  currency: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type BuyRequestStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "completed"
  | "paid";

export interface BuyRequestStatusHistoryEntry {
  status: BuyRequestStatus;
  changedAt: string;
}

export interface BuyRequest {
  _id: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  modelPriceId: string;
  deviceCategory: string;
  modelCode: string;
  modelName: string;
  storageGb?: number;
  color?: string;
  buyPrice: number;
  currency: string;
  status: BuyRequestStatus;
  notes?: string;
  adminNotes?: string;
  imeiSerial?: string;
  hasReceipt?: boolean;
  photoUrls?: string[];
  finalPrice?: number;
  bankName?: string;
  bankAccount?: string;
  bankHolder?: string;
  shippingMethod?: string;
  shippingTrackingCode?: string;
  shippingTrackingUrl?: string;
  shippingSubmittedAt?: string;
  statusHistory?: BuyRequestStatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateBuyRequestDto {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  modelPriceId: string;
  notes?: string;
  imeiSerial?: string;
  hasReceipt?: boolean;
  photoUrls?: string[];
}

export interface AuthUser {
  id: string;
  email: string;
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}

export interface UpdateMyRequestDto {
  bankName?: string;
  bankAccount?: string;
  bankHolder?: string;
  shippingMethod?: string;
  shippingTrackingCode?: string;
  shippingTrackingUrl?: string;
}
