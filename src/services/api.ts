import {
  Category,
  DeliveryAddress,
  Order,
  OrderTrackingInfo,
  PaymentMethod,
  Product,
  User,
} from '@/types';

/**
 * Resolve Shoply API base URL:
 * - Defaults to the live Render backend so release/dev builds never fall back to localhost.
 * - Override locally in .env (e.g. EXPO_PUBLIC_API_URL=http://192.168.x.x:5000/api)
 */
const DEFAULT_BASE_URL = 'https://shoply-api-7wre.onrender.com/api';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.trim() || DEFAULT_BASE_URL;

let unauthorizedHandler: (() => void) | null = null;
let handlingUnauthorized = false;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
  handlingUnauthorized = false;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string | null; timeoutMs?: number } = {}
): Promise<T> {
  const {
    token,
    timeoutMs = 60000,
    signal: callerSignal,
    headers,
    ...rest
  } = options;
  const controller = new AbortController();
  let timedOut = false;

  const onCallerAbort = () => controller.abort();
  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort();
    } else {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      signal: controller.signal,
      headers: {
        ...(rest.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(headers || {}),
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      if (response.status === 401 && token && unauthorizedHandler && !handlingUnauthorized) {
        handlingUnauthorized = true;
        try {
          unauthorizedHandler();
        } finally {
          queueMicrotask(() => {
            handlingUnauthorized = false;
          });
        }
      }
      throw new ApiError(
        data?.error || 'Something went wrong. Please try again.',
        response.status
      );
    }

    return data as T;
  } catch (err: any) {
    if (err instanceof ApiError) throw err;
    if (err?.name === 'AbortError') {
      if (timedOut) {
        throw new ApiError(
          'Server is waking up or network is slow. Please try again.',
          408
        );
      }
      throw err;
    }
    if (__DEV__) {
      console.warn(`[API] Network error for ${API_BASE_URL}${path}:`, err);
    }
    throw new ApiError(
      'Unable to reach Shoply server. Please check your internet connection and try again.',
      0
    );
  } finally {
    clearTimeout(timer);
    callerSignal?.removeEventListener('abort', onCallerAbort);
  }
}

export const authApi = {
  register: (payload: {
    fullName: string;
    email?: string;
    phoneNumber?: string;
    password: string;
  }) =>
    apiFetch<{ accessToken: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { identifier: string; password: string }) =>
    apiFetch<{ accessToken: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: (token: string) =>
    apiFetch<{ user: User }>('/auth/me', { token }),

  updateMe: (
    token: string,
    payload: {
      firstName?: string;
      lastName?: string;
      fullName?: string;
      email?: string;
      phoneNumber?: string;
    }
  ) =>
    apiFetch<{ user: User }>('/auth/me', {
      method: 'PATCH',
      token,
      body: JSON.stringify(payload),
    }),

  forgotPassword: (identifier: string) =>
    apiFetch<{ message: string; demoCode?: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ identifier }),
    }),

  verifyResetCode: (identifier: string, code: string) =>
    apiFetch<{ valid: boolean }>('/auth/verify-reset-code', {
      method: 'POST',
      body: JSON.stringify({ identifier, code }),
    }),

  resetPassword: (identifier: string, code: string, newPassword: string) =>
    apiFetch<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ identifier, code, newPassword }),
    }),
};

export const catalogApi = {
  getCategories: () =>
    apiFetch<{ categories: Category[] }>('/categories'),

  getProducts: (params?: {
    category?: string;
    q?: string;
    sort?: string;
  }) => {
    const searchParams = new URLSearchParams();
    if (params?.category) searchParams.set('category', params.category);
    if (params?.q) searchParams.set('q', params.q);
    if (params?.sort) searchParams.set('sort', params.sort);
    const qs = searchParams.toString();
    return apiFetch<{ products: Product[] }>(
      `/products${qs ? `?${qs}` : ''}`
    );
  },

  getProduct: (id: string) =>
    apiFetch<{ product: Product }>(`/products/${id}`),

  getBanners: () =>
    apiFetch<{
      banners: {
        id: string;
        tag: string;
        title: string;
        subtitle: string;
        imageUrl: string;
        targetCategory: string;
      }[];
    }>('/banners'),

  getSimilarProducts: (id: string) =>
    apiFetch<{ products: Product[] }>(`/products/${id}/similar`),
};

export const addressApi = {
  list: (token: string) =>
    apiFetch<{ addresses: DeliveryAddress[] }>('/addresses', { token }),

  create: (token: string, payload: Omit<DeliveryAddress, 'id'>) =>
    apiFetch<{ address: DeliveryAddress }>('/addresses', {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    }),

  setDefault: (token: string, id: string) =>
    apiFetch<{ address: DeliveryAddress }>(`/addresses/${id}/default`, {
      method: 'PATCH',
      token,
    }),

  remove: (token: string, id: string) =>
    apiFetch<{ deleted: boolean; id: string }>(`/addresses/${id}`, {
      method: 'DELETE',
      token,
    }),
};

export const cartApi = {
  merge: (
    token: string,
    items: { productId: string; variationId?: string; quantity: number }[]
  ) =>
    apiFetch<{ items: any[]; warnings: string[] }>('/cart/merge', {
      method: 'POST',
      token,
      body: JSON.stringify({ items }),
    }),

  updateItem: (token: string, itemId: string, quantity: number) =>
    apiFetch<{ item: any }>(`/cart/${itemId}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ quantity }),
    }),

  removeItem: (token: string, itemId: string) =>
    apiFetch<{ deleted: boolean; id: string }>(`/cart/${itemId}`, {
      method: 'DELETE',
      token,
    }),

  validatePromo: (code: string, subtotal: number) =>
    apiFetch<{ valid: boolean; code: string; discountAmount: number; message: string }>(
      '/cart/validate-promo',
      {
        method: 'POST',
        body: JSON.stringify({ code, subtotal }),
      }
    ),
};

export const orderApi = {
  list: (token: string) =>
    apiFetch<{ orders: Order[] }>('/orders', { token }),

  getById: (token: string, id: string, signal?: AbortSignal) =>
    apiFetch<{ order: Order }>(`/orders/${id}`, { token, signal }),

  getTracking: (token: string, id: string, signal?: AbortSignal) =>
    apiFetch<OrderTrackingInfo>(`/orders/${id}/tracking`, { token, signal }),

  create: (
    token: string,
    payload: {
      items: { productId: string; variationId?: string; quantity: number }[];
      addressId: string;
      paymentMethod: PaymentMethod;
      promoCode?: string;
    }
  ) =>
    apiFetch<{ order: Order }>('/orders', {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    }),

  cancel: (token: string, id: string) =>
    apiFetch<{ order: Order }>(`/orders/${id}/cancel`, {
      method: 'PATCH',
      token,
    }),

  getReturnUploadUrl: (token: string, id: string, contentType: string = 'image/jpeg') =>
    apiFetch<{ bucket: string; path: string; uploadUrl: string; token: string; contentType: string }>(
      `/orders/${id}/return/upload-url`,
      {
        method: 'POST',
        token,
        body: JSON.stringify({ contentType }),
      }
    ),

  requestReturn: (
    token: string,
    id: string,
    payload: { reason: string; note?: string; photoPaths?: string[] }
  ) =>
    apiFetch<{ order: Order }>(`/orders/${id}/return`, {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    }),
};

export const paymentApi = {
  initialize: (token: string, orderId: string, callbackUrl?: string) =>
    apiFetch<{ authorizationUrl: string; reference: string; orderId: string }>(
      '/payments/initialize',
      {
        method: 'POST',
        token,
        body: JSON.stringify({ orderId, callbackUrl }),
      }
    ),

  verify: (token: string, reference: string) =>
    apiFetch<{ verified: boolean; order: Order }>(
      `/payments/verify/${reference}`,
      { token }
    ),
};

export const wishlistApi = {
  list: (token: string) =>
    apiFetch<{ products: Product[] }>('/wishlist', { token }),

  add: (token: string, productId: string) =>
    apiFetch<{ saved: boolean; productId: string }>(`/wishlist/${productId}`, {
      method: 'POST',
      token,
    }),

  remove: (token: string, productId: string) =>
    apiFetch<{ removed: boolean; productId: string }>(`/wishlist/${productId}`, {
      method: 'DELETE',
      token,
    }),
};

export const reviewApi = {
  list: (productId: string) =>
    apiFetch<{ reviews: any[] }>(`/products/${productId}/reviews`),

  create: (token: string, productId: string, payload: { rating: number; comment: string }) =>
    apiFetch<{ review: any }>(`/products/${productId}/reviews`, {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    }),
};

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: 'order' | 'promo' | 'system';
  isRead: boolean;
  createdAt: string;
}

export const notificationApi = {
  list: (token: string) =>
    apiFetch<{ notifications: NotificationItem[]; unreadCount: number }>('/notifications', {
      token,
    }),

  markRead: (token: string, id: string) =>
    apiFetch<{ notification: NotificationItem }>(`/notifications/${id}/read`, {
      method: 'PATCH',
      token,
    }),

  markAllRead: (token: string) =>
    apiFetch<{ updated: boolean }>('/notifications/read-all', {
      method: 'PATCH',
      token,
    }),
};

