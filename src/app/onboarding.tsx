import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Palette, Spacing } from '@/constants/theme';

const SLIDES: Array<{
  id: string;
  badge: string;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  {
    id: 'discover',
    badge: 'SHOPLY NIGERIA',
    title: 'Curated Tech & Lifestyle, Priced in Naira',
    description:
      'Shop authentic gadgets, fashion, and home essentials with transparent ₦ pricing and zero hidden fees.',
    icon: 'sparkles-outline',
  },
  {
    id: 'delivery',
    badge: 'FAST DISPATCH',
    title: 'Nationwide Delivery You Can Track Live',
    description:
      'From Lagos to Abuja and Port Harcourt, follow every step of your order from warehouse to doorstep.',
    icon: 'car-outline',
  },
  {
    id: 'secure',
    badge: 'BUYER PROTECTION',
    title: 'Pay Safely with Cards, Transfer, or USSD',
    description:
      'Every purchase is protected by verified seller reviews and hassle-free returns.',
    icon: 'shield-checkmark-outline',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const [index, setIndex] = useState(0);

  const slide = SLIDES[index];
  const isLast = index === SLIDES.length - 1;

  const handleNext = () => {
    if (isLast) {
      router.replace('/(tabs)');
    } else {
      setIndex((prev) => prev + 1);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Text style={styles.brand}>Shoply.</Text>
        <Pressable onPress={() => router.replace('/(tabs)')} hitSlop={8}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>

      <View style={styles.heroWrap}>
        <View style={styles.iconCircle}>
          <Ionicons name={slide.icon} size={48} color={Palette.actionOrange} />
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{slide.badge}</Text>
        </View>
        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.description}>{slide.description}</Text>
      </View>

      <View style={styles.footer}>
        <View style={styles.dotsRow}>
          {SLIDES.map((item, idx) => (
            <View
              key={item.id}
              style={[styles.dot, idx === index && styles.dotActive]}
            />
          ))}
        </View>

        <Pressable style={styles.nextBtn} onPress={handleNext}>
          <Text style={styles.nextBtnText}>
            {isLast ? 'Start Shopping' : 'Continue'}
          </Text>
          <Ionicons name="arrow-forward" size={18} color={Palette.brandNavy} />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.brandNavy,
    paddingHorizontal: Spacing.lg,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
  },
  brand: {
    fontSize: 22,
    fontWeight: '700',
    color: Palette.white,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#A1A1AA',
  },
  heroWrap: {
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
  },
  iconCircle: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: 'rgba(148, 200, 61, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(148, 200, 61, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  badge: {
    backgroundColor: 'rgba(148, 200, 61, 0.16)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
    marginBottom: Spacing.md,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.actionOrange,
    letterSpacing: 1,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: Palette.white,
    textAlign: 'center',
    lineHeight: 34,
    marginBottom: Spacing.sm,
  },
  description: {
    fontSize: 15,
    color: '#A1A1AA',
    textAlign: 'center',
    lineHeight: 22,
  },
  footer: {
    paddingBottom: Spacing.md,
    gap: Spacing.lg,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#3F3F46',
  },
  dotActive: {
    width: 24,
    backgroundColor: Palette.actionOrange,
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Palette.actionOrange,
    borderRadius: BorderRadius.xl,
    paddingVertical: 16,
  },
  nextBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.brandNavy,
  },
});
