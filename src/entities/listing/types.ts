export type ListingExchangeType = 'free' | 'points' | 'barter';

export type ListingCondition =
  | 'new-with-tag'
  | 'excellent'
  | 'good'
  | 'used';

export type ListingStatus =
  | 'draft'
  | 'pending'
  | 'active'
  | 'reserved'
  | 'completed'
  | 'rejected'
  | 'blocked'
  | 'archived';

export interface Listing {
  id: string;
  title: string;
  description: string;
  category: string;
  subcategory?: string;
  size?: string;
  condition: ListingCondition;
  images?: string[];
  exchangeType?: ListingExchangeType;
  pointsCost?: number;
  status?: ListingStatus;
  rejectionReason?: string;
  city: string;
  /** Пункт, где удобно передать вещь (необязательно) */
  collectionPointId?: string;
  userId: string;
  ownerName?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateListingDto {
  title: string;
  description: string;
  category: string;
  subcategory?: string;
  size?: string;
  condition: ListingCondition;
  images?: string[];
  exchangeType?: ListingExchangeType;
  pointsCost?: number;
  /** active — опубликовать (на сервере объявление сначала уходит на проверку) */
  status?: 'draft' | 'pending' | 'active';
  city: string;
  collectionPointId?: string;
  /** Не используется: владелец — текущий пользователь (оставлено для совместимости с формами) */
  userId?: string;
}

export type CreateDraftListingDto = Partial<Omit<CreateListingDto, 'status'>>;

export type UpdateListingDto = Partial<
  Omit<CreateListingDto, 'status'> & { status: ListingStatus; updatedAt: string }
>;

/** Объявление в том виде, как его отдаёт сервер (docs/openapi.yaml, схема Listing) */
export interface ApiListing {
  id: number;
  title: string;
  description: string;
  category_id: number | null;
  category: string | null;
  subcategory_id: number | null;
  subcategory: string | null;
  size: string;
  condition?: ListingCondition;
  city: string;
  deal_type: ListingExchangeType;
  price_points: number | null;
  photos: string[];
  status: ListingStatus;
  owner_id: number;
  owner_name: string;
  collection_point_id?: number | null;
  created_at: string;
  updated_at?: string;
  rejection_reason?: string;
}

export interface ApiCategory {
  id: number;
  slug: string;
  name: string;
  subcategories: { id: number; name: string }[];
}
