import React, { useEffect, useState, useMemo } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Palette, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useRecentlyViewedStore } from '@/store/recently-viewed-store';
import { useWishlistStore } from '@/store/wishlist-store';
import {
  LocationSelector,
  SearchBarHeader,
  PromoCarousel,
  CategoryGrid,
  SectionHeader,
  FlashDealsSection,
} from '@/components/home';
import { ProductCard, AuthModal } from '@/components/ui';
import { useCatalogStore } from '@/store/catalog-store';
import { useAuthStore } from '@/store/auth-store';
import { useCartStore } from '@/store/cart-store';
import { Category, Product } from '@/types';

export default function HomeScreen() {
  const router = useRouter();
  const theme = useTheme();
  const products = useCatalogStore((state) => state.products);
  const fetchCatalog = useCatalogStore((state) => state.fetchCatalog);
  const recentlyViewed = useRecentlyViewedStore((state) => state.recentlyViewed);
  const addRecentlyViewed = useRecentlyViewedStore((state) => state.addRecentlyViewed);
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist);
  const isInWishlist = useWishlistStore((state) => state.isInWishlist);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const totalCartUnits = useCartStore((state) => state.getTotalUnits());

  const handleWishlistPress = (product: Product) => {
    if (!isAuthenticated) {
      setAuthModalVisible(true);
      return;
    }
    toggleWishlist(product);
  };

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  // Selected category filter
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [authModalVisible, setAuthModalVisible] = useState(false);

  // Filtered lists
  const flashDeals = useMemo(() => products.filter((p) => p.isFlashDeal), [products]);
  const bestSellers = useMemo(() => products.filter((p) => p.isBestSeller), [products]);

  const displayedProducts = useMemo(() => {
    if (selectedCategory) {
      return products.filter((p) => p.categoryId === selectedCategory.id);
    }
    return products;
  }, [selectedCategory, products]);

  const handleOpenProduct = (product: Product) => {
    addRecentlyViewed(product);
    router.push(`/product/${product.id}`);
  };

  const handleCategoryPress = (category: Category) => {
    setSelectedCategory((prev) => (prev?.id === category.id ? null : category));
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <StatusBar
        barStyle={theme.background === Palette.white ? 'dark-content' : 'light-content'}
        backgroundColor={theme.background}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Clean Circular AppBar */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: Spacing.lg,
            paddingTop: Spacing.xs,
            paddingBottom: Spacing.sm,
          }}
        >
          <Pressable
            onPress={() => router.push(isAuthenticated ? '/settings' : '/profile')}
            accessibilityLabel="Profile and avatar"
            style={{
              width: 42,
              height: 42,
              borderRadius: 21,
              backgroundColor: isAuthenticated ? Palette.brandNavy : theme.backgroundSecondary,
              borderWidth: 1.5,
              borderColor: isAuthenticated ? Palette.actionOrange : theme.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {isAuthenticated && user?.fullName ? (
              <Text style={{ color: Palette.actionOrange, fontSize: 14, fontWeight: '800' }}>
                {user.fullName
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .toUpperCase()
                  .slice(0, 2)}
              </Text>
            ) : (
              <Ionicons name="person-outline" size={20} color={theme.text} />
            )}
          </Pressable>

          <Pressable
            onPress={() => router.push('/notifications')}
            accessibilityLabel="Notifications"
            style={{
              width: 42,
              height: 42,
              borderRadius: 21,
              backgroundColor: theme.backgroundSecondary,
              borderWidth: 1,
              borderColor: theme.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="notifications-outline" size={20} color={theme.text} />
            <View
              style={{
                position: 'absolute',
                top: 8,
                right: 9,
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: Palette.actionOrange,
                borderWidth: 1.5,
                borderColor: theme.backgroundSecondary,
              }}
            />
          </Pressable>
        </View>

        {/* 3. Promotional Carousel */}
        <PromoCarousel
          onBannerPress={(_, catId) => {
            const found = products.find((p) => p.categoryId === catId);
            if (found) {
              setSelectedCategory({
                id: catId!,
                name: found.categoryName ?? 'Category',
                slug: catId!,
              });
            }
          }}
        />

        {/* 4. Product Categories */}
        <SectionHeader
          title="Categories"
          subtitle="Explore curated collections"
          actionText={selectedCategory ? 'Show All' : undefined}
          onActionPress={selectedCategory ? () => setSelectedCategory(null) : undefined}
        />
        <CategoryGrid
          onCategoryPress={handleCategoryPress}
          selectedCategoryId={selectedCategory?.id}
        />

        {/* 5. Flash Deals (Real-time countdown timer) */}
        {!selectedCategory && flashDeals.length > 0 && (
          <FlashDealsSection
            products={flashDeals}
            onProductPress={handleOpenProduct}
            onWishlistPress={handleWishlistPress}
          />
        )}

        {/* 6. Best Sellers */}
        {!selectedCategory && bestSellers.length > 0 && (
          <View style={styles.sectionBlock}>
            <SectionHeader
              title="Best Sellers"
              subtitle="Most popular items in Nigeria"
            />
            <FlatList
              data={bestSellers}
              keyExtractor={(item) => item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
              renderItem={({ item }) => (
                <View style={styles.horizontalCardWrapper}>
                  <ProductCard
                    product={item}
                    onPress={handleOpenProduct}
                    isWishlisted={isInWishlist(item.id)}
                    onWishlistPress={() => toggleWishlist(item)}
                  />
                </View>
              )}
            />
          </View>
        )}

        {/* 7. Recommended Products / Filtered Category Grid */}
        <View style={styles.sectionBlock}>
          <SectionHeader
            title={selectedCategory ? selectedCategory.name : 'Recommended For You'}
            subtitle={
              selectedCategory
                ? `${displayedProducts.length} items found`
                : 'Top picks tailored to your style'
            }
          />
          <View style={styles.productGrid}>
            {displayedProducts.map((product) => (
              <View key={product.id} style={styles.gridCardWrapper}>
                <ProductCard
                  product={product}
                  onPress={handleOpenProduct}
                  onWishlistPress={handleWishlistPress}
                />
              </View>
            ))}
          </View>
        </View>

        {/* 8. Recently Viewed Products */}
        {recentlyViewed.length > 0 && (
          <View style={styles.sectionBlock}>
            <SectionHeader
              title="Recently Viewed"
              subtitle="Quickly return to items you inspected"
            />
            <FlatList
              data={recentlyViewed}
              keyExtractor={(item) => item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
              renderItem={({ item }) => (
                <View style={styles.horizontalCardWrapper}>
                  <ProductCard
                    product={item}
                    onPress={handleOpenProduct}
                    isWishlisted={isInWishlist(item.id)}
                    onWishlistPress={() => toggleWishlist(item)}
                  />
                </View>
              )}
            />
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Guest Wishlist Auth Prompt */}
      <AuthModal
        visible={authModalVisible}
        title="Account Required"
        description="Guests can freely browse and build a cart, but wishlists, saved orders, and checkout require signing in."
        onClose={() => setAuthModalVisible(false)}
        onConfirm={() => setAuthModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: Spacing.xxxl,
  },
  sectionBlock: {
    marginVertical: Spacing.xs,
  },
  horizontalList: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  horizontalCardWrapper: {
    width: 170,
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing.lg,
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  gridCardWrapper: {
    width: '47.5%',
  },
  bottomSpacer: {
    height: 70,
  },
});
