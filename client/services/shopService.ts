import axios, { AxiosRequestConfig } from 'axios';
import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '@/constants';
import { CommunityApiUnavailableError } from './communityService';

// Boutique AsraPa (catalogue, produits d'artistes en dépôt-vente, commandes, versements).
// The server keeps the shop closed until SHOP_MODULE_ENABLED=true: it then answers 404, shown as "not connected".
// Contract: routes/shopAdminRoutes.js in the backend.

export type ProductStatus = 'draft' | 'in_review' | 'awaiting_stock' | 'live' | 'sold_out' | 'rejected' | 'archived';
export type OrderStatus = 'pending_payment' | 'placed' | 'paid' | 'preparing' | 'shipping' | 'delivered' | 'returned' | 'cancelled' | 'refunded';
/** How the money really came in, or went back, without an integrator. */
export type MoneyChannel = 'cash' | 'airtel' | 'moov';
export type MoneyMove = { channel: MoneyChannel; reference?: string; amountFcfa: number };
export type BatchStatus = 'draft' | 'approved' | 'sent' | 'cancelled';

export interface ShopOverview {
  productsToReview: number;
  productsAwaitingStock: number;
  productsLive: number;
  ordersToProcess: number;
  artistReservedFcfa: number;
  artistAvailableFcfa: number;
  artistPaidFcfa: number;
  monthSalesFcfa: number;
  monthOrders: number;
  transfersToCheck?: number;
  toCollectFcfa?: number;
  monthByChannel?: { channel: string; totalFcfa: number; orders: number }[];
  shop: { open: boolean; payment: { card: boolean; mobileMoney: boolean; cashOnDelivery?: boolean; transfer?: boolean } };
}

export interface ShopVariant {
  _id: string;
  label: string;
  declared: number;
  received: number;
  available: number;
}

export interface ShopProduct {
  _id: string;
  kind: 'asrapa' | 'artist';
  artist?: string;
  artistName?: string | null;
  name: string;
  category: string;
  description?: string;
  images: string[];
  photos: { name: string; url: string }[];
  priceFcfa: number;
  resellerPrices?: { asrashop: number | null; asraexperience: number | null };
  variants: ShopVariant[];
  status: ProductStatus;
  rejectionReason?: string;
  createdAt: string;
}

export interface ShopOrder {
  _id: string;
  reference: string;
  items: { name: string; variantLabel: string; qty: number; unitPriceFcfa: number; kind: 'asrapa' | 'artist' }[];
  totalFcfa: number;
  status: OrderStatus;
  delivery: { address?: string; phone?: string };
  createdAt: string;
  returnWindowEndsAt?: string;
  buyerName: string | null;
  payment: {
    method: 'mobile_money' | 'card' | 'cash_on_delivery' | 'transfer';
    operator?: 'airtel' | 'moov';
    channel?: MoneyChannel;
    sendTo?: string;
    transferRef?: string;
    senderPhone?: string;
    declaredAt?: string;
    paidAt?: string;
    refundedAt?: string;
  };
}

export interface PayoutAccount {
  _id: string;
  artist: string | null;
  artistName: string | null;
  operator: 'airtel' | 'moov';
  msisdn: string;
  holderName: string;
  status: 'pending' | 'verified';
}

export interface ProductInput {
  name: string;
  category: string;
  description: string;
  priceFcfa: number;
  variants?: { label: string; declared: number }[];
}

export interface PayoutBatch {
  _id: string;
  reference: string;
  status: BatchStatus;
  totalFcfa: number;
  lines: { artist: string | null; artistName: string | null; amountFcfa: number; operator: string; msisdn: string; providerRef?: string; paidAt?: string }[];
  createdAt: string;
}

export interface ShopSettings {
  artistCommissionRate: number;
  returnWindowDays: number | null;
  payoutFrequency: 'weekly' | 'monthly' | null;
  deliveryFeeFcfa: number | null;
  paymentTimeoutMinutes: number;
  airtelNumber?: string | null;
  moovNumber?: string | null;
  transferHolderName?: string | null;
}

export type Loaded<T> = { data: T | null; unavailable: boolean };

/** Closed shop or missing route; « Produit introuvable » is a real answer and is shown as such. */
function isNotFound(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 404 && !/introuvable/i.test(error.response.data?.message ?? '');
}

function errorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) return error.response?.data?.message || error.message || fallback;
  return error instanceof Error ? error.message : fallback;
}

type ApiResponse = { status: string; message?: string; data?: Record<string, unknown> };

/** GET returning the whole `data` object; null + unavailable when the route does not exist yet. */
async function get<T>(url: string, params?: Record<string, unknown>): Promise<Loaded<T>> {
  try {
    const response = (await apiClient.get(url, { params })) as unknown as ApiResponse;
    if (response.status !== 'success' || !response.data) throw new Error(response.message || 'Invalid response');
    return { data: response.data as T, unavailable: false };
  } catch (error) {
    if (isNotFound(error)) return { data: null, unavailable: true };
    throw new Error(errorMessage(error, 'Failed to load data'));
  }
}

async function write<T = unknown>(method: 'post' | 'patch' | 'delete', url: string, body: unknown = {}, config?: AxiosRequestConfig): Promise<T> {
  try {
    const response = (method === 'delete' ? await apiClient.delete(url, config) : await apiClient[method](url, body, config)) as unknown as ApiResponse;
    if (response.status !== 'success') throw new Error(response.message || 'Request failed');
    return response.data as T;
  } catch (error) {
    if (isNotFound(error)) throw new CommunityApiUnavailableError();
    throw new Error(errorMessage(error, 'Request failed'));
  }
}

const E = API_ENDPOINTS.SHOP;
const withId = (path: string, id: string) => path.replace(':id', encodeURIComponent(id));

class ShopService {
  getOverview() {
    return get<ShopOverview>(E.OVERVIEW);
  }

  listProducts(filters: { status?: ProductStatus; kind?: 'asrapa' | 'artist' } = {}) {
    return get<{ products: ShopProduct[] }>(E.PRODUCTS, filters);
  }

  async createProduct(input: ProductInput) {
    return (await write<{ product: ShopProduct }>('post', E.PRODUCTS, input)).product;
  }

  updateProduct(id: string, input: ProductInput) {
    return write('patch', withId(E.PRODUCT, id), input);
  }

  archive(id: string) {
    return write('post', withId(E.PRODUCT_ARCHIVE, id));
  }

  /** The file is sent as is; the server turns it into a light square picture. */
  addPhoto(id: string, file: File) {
    return write('post', withId(E.PRODUCT_PHOTOS, id), file, { headers: { 'Content-Type': file.type }, timeout: 60000 });
  }

  removePhoto(id: string, name: string) {
    return write('delete', `${withId(E.PRODUCT_PHOTOS, id)}/${encodeURIComponent(name)}`);
  }

  review(id: string, decision: 'approve' | 'reject', reason?: string) {
    return write('post', withId(E.PRODUCT_REVIEW, id), { decision, reason });
  }

  receiveStock(id: string, counts: Record<string, number>) {
    return write('post', withId(E.PRODUCT_RECEIVE_STOCK, id), { counts });
  }

  listOrders(status?: OrderStatus) {
    return get<{ orders: ShopOrder[] }>(E.ORDERS, status ? { status } : undefined);
  }

  setOrderStatus(id: string, status: OrderStatus, details: { note?: string; restockItems?: boolean; payment?: MoneyMove; refund?: MoneyMove } = {}) {
    return write('post', withId(E.ORDER_STATUS, id), { status, ...details });
  }

  /** Direct transfer: was the money found on the AsraPa phone? */
  reviewTransfer(id: string, answer: { received: true; amountFcfa: number; reference: string } | { received: false; note?: string }) {
    return write('post', withId(E.ORDER_TRANSFER, id), answer);
  }

  listBatches() {
    return get<{ batches: PayoutBatch[] }>(E.PAYOUTS);
  }

  prepareBatch() {
    return write('post', E.PAYOUTS);
  }

  batchAction(id: string, action: 'approve' | 'send' | 'cancel') {
    return write('post', withId(E.PAYOUT_ACTION, id).replace(':action', action));
  }

  payLine(batchId: string, artistId: string, reference: string) {
    return write('post', withId(E.PAYOUT_LINE_PAID, batchId).replace(':artist', encodeURIComponent(artistId)), { reference });
  }

  listPayoutAccounts(status: 'pending' | 'verified') {
    return get<{ accounts: PayoutAccount[] }>(E.PAYOUT_ACCOUNTS, { status });
  }

  verifyPayoutAccount(artistId: string) {
    return write('post', `${E.PAYOUT_ACCOUNTS}/${encodeURIComponent(artistId)}/verify`);
  }

  getSettings() {
    return get<{ settings: ShopSettings }>(E.SETTINGS);
  }

  saveSettings(settings: Partial<ShopSettings>) {
    return write('patch', E.SETTINGS, settings);
  }
}

export const shopService = new ShopService();
