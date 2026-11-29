import { create } from 'zustand';
import { Category, Product } from '@/types';
import { catalogApi } from '@/services/api';
import { MOCK_CATEGORIES, MOCK_PRODUCTS } from '@/data/mock-data';

interface CatalogState {
  categories: Category[];
  products: Product[];
  isLoading: boolean;
  isLiveBackend: boolean;
  fetchCatalog: () => Promise<void>;
}

export const useCatalogStore = create<CatalogState>((set) => ({
  categories: MOCK_CATEGORIES,
  products: MOCK_PRODUCTS,
  isLoading: false,
  isLiveBackend: false,

  fetchCatalog: async () => {
    set({ isLoading: true });
    try {
      const [catRes, prodRes] = await Promise.all([
        catalogApi.getCategories(),
        catalogApi.getProducts(),
      ]);

      set({
        categories: catRes.categories,
        products: prodRes.products,
        isLiveBackend: true,
        isLoading: false,
      });
    } catch {
      // Fallback gracefully to bundled mock catalog when Flask is offline
      set({ isLoading: false, isLiveBackend: false });
    }
  },
}));

