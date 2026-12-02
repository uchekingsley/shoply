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
import { BorderRadius, Palette, Spacing } from '@/constants/theme';
import { catalogApi } from '@/services/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - Spacing.lg * 2;
const BANNER_HEIGHT = 180;

export interface BannerItem {
  id: string;
  tag: string;
  title: string;
  subtitle?: string;
  imageUrl: string;
  targetCategory?: string;
}

const DEFAULT_BANNERS: BannerItem[] = [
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
    title: 'Up to 25% Off Flagship Phones',
    subtitle: 'Same-day dispatch in Lagos & Abuja',
    imageUrl: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=400&q=80',
    targetCategory: 'cat-phones',
  },
  {
    id: 'banner-3',
    tag: 'New Arrivals',
    title: 'Lagos Streetwear & Ankara Fits',
    subtitle: 'Fresh drops tailored for comfort',
    imageUrl: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400&q=80',
    targetCategory: 'cat-fashion',
  },
];

export interface PromoCarouselProps {
  onBannerPress?: (bannerId: string, targetCategory?: string) => void;
}

export function PromoCarousel({ onBannerPress }: PromoCarouselProps) {
  const [banners, setBanners] = useState<BannerItem[]>(DEFAULT_BANNERS);
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<FlatList<BannerItem>>(null);
  const isUserDragging = useRef(false);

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
      if (isUserDragging.current) return;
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
    setActiveIndex(Math.max(0, Math.min(idx, banners.length - 1)));
    isUserDragging.current = false;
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
        onScrollBeginDrag={() => {
          isUserDragging.current = true;
        }}
        onMomentumScrollEnd={handleScrollEnd}
        getItemLayout={(_, index) => ({
          length: CARD_WIDTH,
          offset: CARD_WIDTH * index,
          index,
        })}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => onBannerPress?.(item.id, item.targetCategory)}
            style={styles.slideContainer}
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

            <View style={styles.contentRow}>
              <View style={styles.textCol}>
                <View style={styles.tagPill}>
                  <Text style={styles.tagText}>{item.tag}</Text>
                </View>
                <Text numberOfLines={2} style={styles.title}>
                  {item.title}
                </Text>
                <View style={styles.shopNowBtn}>
                  <Text style={styles.shopNowText}>Shop Now</Text>
                  <View style={styles.arrowCircle}>
                    <Ionicons name="arrow-up-outline" size={11} color="#141414" style={{ transform: [{ rotate: '45deg' }] }} />
                  </View>
                </View>
              </View>

              <View style={styles.imageCol}>
                <ExpoImage
                  source={{ uri: item.imageUrl }}
                  style={styles.productImage}
                  contentFit="cover"
                  transition={200}
                />
              </View>
            </View>
          </Pressable>
        )}
      />

      {/* Slide dots tucked into the bottom SVG notch */}
      <View style={styles.dotsContainer} pointerEvents="none">
        {banners.map((b, idx) => (
          <View
            key={b.id}
            style={[
              styles.dot,
              idx === activeIndex ? styles.dotActive : styles.dotInactive,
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
    height: BANNER_HEIGHT,
    position: 'relative',
  },
  slideContainer: {
    width: CARD_WIDTH,
    height: BANNER_HEIGHT,
    position: 'relative',
  },
  contentRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  textCol: {
    width: '62%',
    gap: 8,
    alignItems: 'flex-start',
  },
  tagPill: {
    backgroundColor: '#141414',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  tagText: {
    color: Palette.white,
    fontSize: 10,
    fontWeight: '700',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#142500',
    lineHeight: 22,
  },
  shopNowBtn: {
    marginTop: 2,
    backgroundColor: '#141414',
    paddingLeft: 14,
    paddingRight: 5,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  shopNowText: {
    color: Palette.white,
    fontSize: 11,
    fontWeight: '700',
  },
  arrowCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Palette.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageCol: {
    width: '35%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  productImage: {
    width: 96,
    height: 96,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.65)',
    transform: [{ rotate: '6deg' }],
  },
  dotsContainer: {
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
