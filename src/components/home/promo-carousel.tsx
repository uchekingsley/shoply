import React, { useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Image as ExpoImage } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { Palette, Spacing, Typography } from '@/constants/theme';
import { catalogApi } from '@/services/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - Spacing.lg * 2;

export interface PromoBannerItem {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  targetCategory: string;
}

const FALLBACK_BANNERS: PromoBannerItem[] = [
  {
    id: 'banner-1',
    tag: 'Limited Offer',
    title: 'First Purchase Enjoy a Special Offer',
    subtitle: 'Use code SHOPLY10 at checkout',
    imageUrl: 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=400&q=80',
    targetCategory: 'cat-electronics',
  },
  {
    id: 'banner-2',
    tag: 'Flash Deal',
    title: 'Up to 25% Off Smartphones & Tech',
    subtitle: 'Same-day dispatch in Lagos & Abuja',
    imageUrl: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=400&q=80',
    targetCategory: 'cat-phones',
  },
  {
    id: 'banner-3',
    tag: 'New Arrivals',
    title: 'Fresh Lagos Streetwear Drops',
    subtitle: 'Heavyweight cotton & Ankara bombers',
    imageUrl: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&q=80',
    targetCategory: 'cat-fashion',
  },
];

export interface PromoCarouselProps {
  onBannerPress?: (bannerId: string, targetCategory?: string) => void;
}

export function PromoCarousel({ onBannerPress }: PromoCarouselProps) {
  const [banners, setBanners] = useState<PromoBannerItem[]>(FALLBACK_BANNERS);
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<FlatList<PromoBannerItem>>(null);

  useEffect(() => {
    catalogApi
      .getBanners()
      .then((res) => {
        if (res.banners?.length) setBanners(res.banners);
      })
      .catch(() => {});
  }, []);

  // Auto-scroll every 4 seconds
  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % banners.length;
        listRef.current?.scrollToIndex({ index: next, animated: true });
        return next;
      });
    }, 4000);
    return () => clearInterval(timer);
  }, [banners.length]);

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / CARD_WIDTH);
    if (idx >= 0 && idx < banners.length) {
      setActiveIndex(idx);
    }
  };

  return (
    <View style={styles.wrapper}>
      <FlatList
        ref={listRef}
        data={banners}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        snapToInterval={CARD_WIDTH}
        decelerationRate="fast"
        onMomentumScrollEnd={handleScrollEnd}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => onBannerPress?.(item.id, item.targetCategory)}
            style={styles.bannerContainer}
          >
            <Svg
              width="100%"
              height="100%"
              viewBox="0 0 350 180"
              preserveAspectRatio="none"
              style={StyleSheet.absoluteFill}
            >
              <Path
                d="M 30 0 H 320 Q 350 0 350 30 V 150 Q 350 180 320 180 H 240 C 220 180 220 155 175 155 C 130 155 130 180 110 180 H 30 Q 0 180 0 150 V 30 Q 0 0 30 0 Z"
                fill="#A5D64B"
              />
            </Svg>

            <View style={styles.bannerContent}>
              <View style={styles.textCol}>
                <View style={styles.tagPill}>
                  <Text style={styles.tagText}>{item.tag}</Text>
                </View>
                <Text numberOfLines={2} style={styles.title}>
                  {item.title}
                </Text>
                <View style={styles.ctaPill}>
                  <Text style={styles.ctaText}>Shop Now</Text>
                  <View style={styles.ctaArrowCircle}>
                    <Ionicons name="arrow-up-outline" size={11} color="#141414" style={{ transform: [{ rotate: '45deg' }] }} />
                  </View>
                </View>
              </View>

              <View style={styles.imageCol}>
                <ExpoImage
                  source={{ uri: item.imageUrl }}
                  style={styles.productImage}
                  contentFit="cover"
                />
              </View>
            </View>
          </Pressable>
        )}
      />

      {/* Dots tucked into the bottom SVG notch */}
      <View style={styles.dotsRow} pointerEvents="none">
        {banners.map((b, i) => (
          <View
            key={b.id}
            style={[
              styles.dot,
              i === activeIndex ? styles.dotActive : styles.dotInactive,
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginHorizontal: Spacing.lg,
    height: 180,
    position: 'relative',
  },
  bannerContainer: {
    width: CARD_WIDTH,
    height: 180,
    position: 'relative',
  },
  bannerContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingBottom: 18,
  },
  textCol: {
    width: '62%',
    gap: 8,
  },
  tagPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#141414',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  tagText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: '#142500',
    lineHeight: 22,
  },
  ctaPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#141414',
    paddingLeft: 12,
    paddingRight: 5,
    paddingVertical: 5,
    borderRadius: 999,
    gap: 8,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  ctaArrowCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageCol: {
    width: '35%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  productImage: {
    width: 92,
    height: 92,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.65)',
    transform: [{ rotate: '6deg' }],
  },
  dotsRow: {
    position: 'absolute',
    bottom: 6,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 18,
    backgroundColor: '#141414',
  },
  dotInactive: {
    width: 6,
    backgroundColor: 'rgba(20, 20, 20, 0.25)',
  },
});
