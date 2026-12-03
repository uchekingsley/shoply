import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { DeliveryAddress, User } from '@/types';
import { secureZustandStorage } from '@/utils/secure-storage';
import { MOCK_ADDRESSES } from '@/data/mock-addresses';
import { addressApi, ApiError, authApi } from '@/services/api';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  hasSeenOnboarding: boolean;
  addresses: DeliveryAddress[];
  defaultAddressId: string | null;

  // Actions
  login: (
    identifier: string,
    password: string
  ) => Promise<{ success: boolean; message: string; token?: string }>;
  register: (payload: {
    fullName: string;
    email?: string;
    phoneNumber?: string;
    password: string;
  }) => Promise<{ success: boolean; message: string; token?: string }>;
  logout: () => void;
  syncAddresses: () => Promise<void>;
  addAddress: (address: Omit<DeliveryAddress, 'id'>) => Promise<DeliveryAddress>;
  deleteAddress: (id: string) => Promise<void>;
  setDefaultAddress: (id: string) => Promise<void>;
  completeOnboarding: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      hasSeenOnboarding: false,
      addresses: MOCK_ADDRESSES,
      defaultAddressId: MOCK_ADDRESSES[0]?.id ?? null,
      completeOnboarding: () => set({ hasSeenOnboarding: true }),

      login: async (identifier, password) => {
        try {
          const res = await authApi.login({ identifier, password });
          set({
            user: res.user,
            accessToken: res.accessToken,
            isAuthenticated: true,
            addresses: res.user.addresses ?? [],
            defaultAddressId: res.user.defaultAddressId ?? null,
          });
          return {
            success: true,
            message: `Welcome back, ${res.user.fullName}!`,
            token: res.accessToken,
          };
        } catch (err) {
          const msg =
            err instanceof ApiError
              ? err.message
              : 'Unable to sign in. Please try again.';
          return { success: false, message: msg };
        }
      },

      register: async (payload) => {
        try {
          const res = await authApi.register(payload);
          set({
            user: res.user,
            accessToken: res.accessToken,
            isAuthenticated: true,
            addresses: res.user.addresses ?? [],
            defaultAddressId: res.user.defaultAddressId ?? null,
          });
          return {
            success: true,
            message: `Welcome to Shoply, ${res.user.fullName}!`,
            token: res.accessToken,
          };
        } catch (err) {
          const msg =
            err instanceof ApiError
              ? err.message
              : 'Unable to create account. Please try again.';
          return { success: false, message: msg };
        }
      },

      logout: () => {
        set({
          user: null,
          accessToken: null,
          isAuthenticated: false,
        });
      },

      syncAddresses: async () => {
        const token = get().accessToken;
        if (!token) return;
        try {
          const res = await addressApi.list(token);
          const def = res.addresses.find((a) => a.isDefault) ?? res.addresses[0];
          set({
            addresses: res.addresses,
            defaultAddressId: def?.id ?? null,
          });
        } catch {
          // Keep cached addresses if offline
        }
      },

      addAddress: async (addressData) => {
        const token = get().accessToken;
        if (token) {
          const res = await addressApi.create(token, addressData);
          const created = res.address;
          const current = get().addresses;
          const updated = created.isDefault
            ? [created, ...current.map((a) => ({ ...a, isDefault: false }))]
            : [...current, created];
          set({
            addresses: updated,
            defaultAddressId: created.isDefault ? created.id : get().defaultAddressId,
          });
          return created;
        }

        const localAddr: DeliveryAddress = {
          ...addressData,
          id: `addr-${Date.now()}`,
        };
        const current = get().addresses;
        const shouldDefault = localAddr.isDefault || current.length === 0;
        const updated = shouldDefault
          ? [{ ...localAddr, isDefault: true }, ...current.map((a) => ({ ...a, isDefault: false }))]
          : [...current, localAddr];
        set({
          addresses: updated,
          defaultAddressId: shouldDefault ? localAddr.id : get().defaultAddressId,
        });
        return localAddr;
      },

      deleteAddress: async (id) => {
        const token = get().accessToken;
        if (token) {
          await addressApi.remove(token, id);
        }
        const { addresses, defaultAddressId } = get();
        const remaining = addresses.filter((a) => a.id !== id);
        let newDefaultId = defaultAddressId;
        if (defaultAddressId === id) {
          newDefaultId = remaining[0]?.id ?? null;
          if (remaining[0]) remaining[0].isDefault = true;
        }
        set({ addresses: remaining, defaultAddressId: newDefaultId });
      },

      setDefaultAddress: async (id) => {
        const token = get().accessToken;
        if (token) {
          await addressApi.setDefault(token, id);
        }
        const updated = get().addresses.map((a) => ({
          ...a,
          isDefault: a.id === id,
        }));
        set({ addresses: updated, defaultAddressId: id });
      },
    }),
    {
      name: 'shoply_auth_store',
      storage: createJSONStorage(() => secureZustandStorage),
    }
  )
);
