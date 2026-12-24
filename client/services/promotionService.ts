import axios from 'axios';
import { apiClient } from './apiClient';
import { API_ENDPOINTS } from '@/constants';

export const PROMOTION_TYPES = ['Event Promotion', 'Artist Promotion', 'Song Promotion', 'Album Promotion'] as const;
export type PromotionType = (typeof PROMOTION_TYPES)[number];
/** carousel : bannière qui tourne sur l'accueil ; banner : bandeau au-dessus du menu. */
export const PROMOTION_PLACEMENTS = ['carousel', 'banner'] as const;
export type PromotionPlacement = (typeof PROMOTION_PLACEMENTS)[number];
export type PromotionStatus = 'live' | 'scheduled' | 'paused' | 'ended';

export interface Promotion {
  _id: string;
  title: string;
  description: string;
  type: PromotionType;
  /** Absent sur les anciennes promotions : bannière de l'accueil. */
  placement?: PromotionPlacement;
  /** Texte : une date ISO, ou des millisecondes sur les anciennes promotions. */
  startDate: string;
  endDate: string;
  coverPhotoUrl?: string;
  goToLink: string;
  views?: number;
  clicks?: number;
  isActive?: boolean;
}

/** Champs du formulaire ; les jours sont au format AAAA-MM-JJ. */
export interface PromotionForm {
  title: string;
  description: string;
  type: PromotionType;
  placement: PromotionPlacement;
  startDay: string;
  endDay: string;
  goToLink: string;
  image: File | null;
}

export type FormError = 'title' | 'description' | 'dates' | 'order' | 'link' | 'image' | 'imageType' | 'imageSize';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const parseDate = (value: string) => new Date(/^\d+$/.test(value) ? Number(value) : value);

export function promotionStatus(promotion: Promotion, now = Date.now()): PromotionStatus {
  if (parseDate(promotion.endDate).getTime() < now) return 'ended';
  if (promotion.isActive === false) return 'paused';
  return parseDate(promotion.startDate).getTime() > now ? 'scheduled' : 'live';
}

/** Jour local (et non UTC) pour un champ de type date. */
export function toDay(date: Date): string {
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function checkForm(form: PromotionForm, hasImage: boolean): FormError | null {
  if (!form.title.trim()) return 'title';
  if (!form.description.trim()) return 'description';
  if (!form.startDay || !form.endDay) return 'dates';
  if (form.endDay < form.startDay) return 'order';
  try {
    if (new URL(form.goToLink.trim()).protocol !== 'https:') return 'link';
  } catch {
    return 'link';
  }
  if (!form.image) return hasImage ? null : 'image';
  if (!form.image.type.startsWith('image/')) return 'imageType';
  return form.image.size > MAX_IMAGE_BYTES ? 'imageSize' : null;
}

/** Du début du premier jour à la fin du dernier jour. */
export function toFormData(form: PromotionForm): FormData {
  const data = new FormData();
  data.append('title', form.title.trim());
  data.append('description', form.description.trim());
  data.append('type', form.type);
  data.append('placement', form.placement);
  data.append('goToLink', form.goToLink.trim());
  data.append('startDate', new Date(`${form.startDay}T00:00:00`).toISOString());
  data.append('endDate', new Date(`${form.endDay}T23:59:59`).toISOString());
  if (form.image) data.append('promotionCover', form.image);
  return data;
}

interface ApiResponse {
  data?: { promotions?: Promotion[]; promotion?: Promotion } | null;
}

const detailUrl = (id: string) => API_ENDPOINTS.PROMOTIONS.DETAIL.replace(':promotionId', encodeURIComponent(id));
const UPLOAD = { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 };

function readPromotion(response: ApiResponse): Promotion {
  if (!response.data?.promotion) throw new Error('empty response');
  return response.data.promotion;
}

export const isNotReady = (error: unknown) => axios.isAxiosError(error) && error.response?.status === 404;

/** 409 : le bandeau est déjà pris à ces dates par une autre annonce. */
export const isBannerTaken = (error: unknown) => axios.isAxiosError(error) && error.response?.status === 409;

export const promotionService = {
  async list(): Promise<Promotion[]> {
    const response = (await apiClient.get(API_ENDPOINTS.PROMOTIONS.LIST)) as unknown as ApiResponse;
    if (!response.data?.promotions) throw new Error('empty response');
    return response.data.promotions;
  },
  async create(form: PromotionForm): Promise<Promotion> {
    return readPromotion((await apiClient.post(API_ENDPOINTS.PROMOTIONS.LIST, toFormData(form), UPLOAD)) as unknown as ApiResponse);
  },
  async update(id: string, form: PromotionForm): Promise<Promotion> {
    return readPromotion((await apiClient.patch(detailUrl(id), toFormData(form), UPLOAD)) as unknown as ApiResponse);
  },
  async setActive(id: string, isActive: boolean): Promise<Promotion> {
    return readPromotion((await apiClient.patch(detailUrl(id), { isActive })) as unknown as ApiResponse);
  },
  async remove(id: string): Promise<void> {
    await apiClient.delete(detailUrl(id));
  },
};
