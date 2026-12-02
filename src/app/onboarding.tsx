import React, { useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Path, Rect, Text as SvgText } from 'react-native-svg';
import { Palette, Spacing } from '@/constants/theme';
import { useAuthStore } from '@/store/auth-store';

interface SlideConfig {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  badgeText: string;
}

const SLIDES: SlideConfig[] = [
  {
    id: 'discover',
    eyebrow: 'CURATED FOR NIGERIA',
    title: 'Authentic Finds, Priced in Naira',
    description:
      'Shop verified tech, fashion, and everyday essentials with transparent ₦ pricing and zero hidden fees.',
    badgeText: '100% Authentic',
  },
  {
    id: 'delivery',
    eyebrow: 'NATIONWIDE DISPATCH',
    title: 'Track Every Step to Your Door',
    description:
      'From warehouse pickup to rider arrival, follow real-time delivery milestones across all 36 states.',
    badgeText: 'Lagos → Abuja',
  },
  {
    id: 'auth',
    eyebrow: 'BUYER PROTECTION',
    title: 'Ready to Start Shopping?',
    description:
      'Create an account to sync your cart and track orders, or explore freely as a guest.',
    badgeText: 'Paystack Secured',
  },
];

const RING_RADIUS = 30;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function OnboardingScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const completeOnboarding = useAuthStore((state) => state.completeOnboarding);

  const [index, setIndex] = useState(0);

  const isLast = index === SLIDES.length - 1;
  const progressFraction = (index + 1) / SLIDES.length;
  const strokeDasharray = `${RING_CIRCUMFERENCE * progressFraction} ${RING_CIRCUMFERENCE}`;

  const goToSlide = (targetIndex: number) => {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, targetIndex));
    setIndex(clamped);
    scrollRef.current?.scrollTo({ x: clamped * width, animated: true });
  };

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const newIndex = Math.round(e.nativeEvent.contentOffset.x / width);
    if (newIndex !== index && newIndex >= 0 && newIndex < SLIDES.length) {
      setIndex(newIndex);
    }
  };

  const finishAsGuest = () => {
    completeOnboarding();
    router.replace('/(tabs)');
  };

  const renderVector = (slideIndex: number) => {
    if (slideIndex === 0) {
      return (
        <Svg width={190} height={190} viewBox="0 0 210 210" fill="none">
          <Circle cx={105} cy={105} r={82} fill="#FFFFFF" stroke={Palette.brandNavy} strokeWidth={2.5} />
          <Rect x={65} y={72} width={80} height={78} rx={18} fill={Palette.brandNavy} />
          <Path
            d="M85 72V62C85 50.9543 93.9543 42 105 42C116.046 42 125 50.9543 125 62V72"
            stroke={Palette.actionOrange}
            strokeWidth={6}
            strokeLinecap="round"
          />
          <SvgText
            x={105}
            y={122}
            textAnchor="middle"
            fill={Palette.actionOrange}
            fontSize={34}
            fontWeight="800"
          >
            ₦
          </SvgText>
        </Svg>
      );
    }

    if (slideIndex === 1) {
      return (
        <Svg width={190} height={190} viewBox="0 0 210 210" fill="none">
          <Circle cx={105} cy={105} r={82} fill="#FFFFFF" stroke={Palette.actionOrange} strokeWidth={2.5} />
          <Rect x={50} y={76} width={72} height={52} rx={12} fill={Palette.brandNavy} />
          <Path d="M122 92H148L162 108V128H122V92Z" fill={Palette.actionOrange} />
          <Rect x={128} y={98} width={18} height={12} rx={3} fill={Palette.brandNavy} />
          <Circle cx={76} cy={132} r={11} fill="#FFFFFF" stroke={Palette.brandNavy} strokeWidth={5} />
          <Circle cx={142} cy={132} r={11} fill="#FFFFFF" stroke={Palette.brandNavy} strokeWidth={5} />
          <Circle cx={105} cy={50} r={13} fill={Palette.brandNavy} />
          <Circle cx={105} cy={50} r={4.5} fill={Palette.actionOrange} />
        </Svg>
      );
    }

    return (
      <Svg width={170} height={170} viewBox="0 0 180 180" fill="none">
        <Circle cx={90} cy={90} r={74} fill="#FFFFFF" stroke={Palette.actionOrange} strokeWidth={2.5} />
        <Path
          d="M90 36L134 54V90C134 118 115 138 90 146C65 138 46 118 46 90V54L90 36Z"
          fill={Palette.brandNavy}
        />
        <Path
          d="M72 90L84 102L110 76"
          stroke={Palette.actionOrange}
          strokeWidth={7}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Geometric Background Shapes */}
      {index === 0 && <View style={styles.shapeLeft} />}
      {index === 1 && <View style={styles.shapeBottomArch} />}
      {index === 2 && <View style={styles.shapeRight} />}

      {/* Top Bar: Back button (when index > 0) + Brand + Skip */}
      <View style={styles.topBar}>
        <View style={styles.leftTop}>
          {index > 0 && (
            <Pressable
              onPress={() => goToSlide(index - 1)}
              style={styles.backBtn}
              hitSlop={10}
              accessibilityLabel="Previous onboarding slide"
            >
              <Ionicons name="arrow-back" size={18} color={Palette.brandNavy} />
            </Pressable>
          )}
          <View style={styles.brandRow}>
            <Text style={styles.brand}>Shoply</Text>
            <View
              style={[
                styles.brandDotBadge,
                { backgroundColor: index === 0 ? Palette.brandNavy : Palette.actionOrange },
              ]}
            >
              <Text
                style={[
                  styles.brandDotText,
                  { color: index === 0 ? Palette.white : Palette.brandNavy },
                ]}
              >
                .
              </Text>
            </View>
          </View>
        </View>

        {!isLast ? (
          <Pressable onPress={finishAsGuest} hitSlop={10}>
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
        ) : (
          <View />
        )}
      </View>

      {/* Swipeable Horizontal Slides */}
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleMomentumEnd}
        scrollEventThrottle={16}
        style={styles.pager}
      >
        {SLIDES.map((slide, slideIdx) => (
          <View key={slide.id} style={[styles.slidePage, { width }]}>
            {slideIdx === 1 ? (
              <>
                <View style={styles.textBlock}>
                  <Text style={styles.eyebrow}>{slide.eyebrow}</Text>
                  <Text style={styles.title}>{slide.title}</Text>
                  <Text style={styles.description}>{slide.description}</Text>
                </View>
                <View style={styles.vectorStage}>
                  <View style={[styles.floatBadge, { top: 6, left: 6 }]}>
                    <View style={styles.floatDot} />
                    <Text style={styles.floatBadgeText}>{slide.badgeText}</Text>
                  </View>
                  {renderVector(slideIdx)}
                </View>
              </>
            ) : (
              <>
                <View style={styles.vectorStage}>
                  <View
                    style={[
                      styles.floatBadge,
                      slideIdx === 0 ? { top: 10, right: 4 } : { top: 4, left: 4 },
                    ]}
                  >
                    <View style={styles.floatDot} />
                    <Text style={styles.floatBadgeText}>{slide.badgeText}</Text>
                  </View>
                  {renderVector(slideIdx)}
                </View>
                <View style={styles.textBlock}>
                  <Text style={styles.eyebrow}>{slide.eyebrow}</Text>
                  <Text style={styles.title}>{slide.title}</Text>
                  <Text style={styles.description}>{slide.description}</Text>
                </View>
              </>
            )}
          </View>
        ))}
      </ScrollView>

      {/* Bottom Action: Proportional Progress Ring Arrow or Auth/Guest Gate */}
      <View style={styles.bottomAction}>
        {!isLast ? (
          <Pressable
            onPress={() => goToSlide(index + 1)}
            style={styles.ringBtn}
            accessibilityLabel="Next onboarding slide"
          >
            <Svg width={68} height={68} viewBox="0 0 68 68" style={styles.ringSvg}>
              <Circle
                cx={34}
                cy={34}
                r={RING_RADIUS}
                fill={Palette.white}
                stroke="#E5E7EB"
                strokeWidth={4}
              />
              <Circle
                cx={34}
                cy={34}
                r={RING_RADIUS}
                fill="none"
                stroke={Palette.actionOrange}
                strokeWidth={4}
                strokeLinecap="round"
                strokeDasharray={strokeDasharray}
                transform="rotate(-90 34 34)"
              />
            </Svg>
            <View style={styles.ringInner}>
              <Ionicons name="arrow-forward" size={20} color={Palette.actionOrange} />
            </View>
          </Pressable>
        ) : (
          <View style={styles.authStack}>
            <Pressable
              style={styles.btnPrimary}
              onPress={() => router.push('/auth?mode=signup')}
            >
              <Text style={styles.btnPrimaryText}>Create Account</Text>
            </Pressable>
            <Pressable
              style={styles.btnSecondary}
              onPress={() => router.push('/auth?mode=login')}
            >
              <Text style={styles.btnSecondaryText}>Sign In</Text>
            </Pressable>
            <Pressable onPress={finishAsGuest} style={styles.guestBtn} hitSlop={8}>
              <Text style={styles.guestText}>
                Just browsing? <Text style={styles.guestLink}>Continue as Guest →</Text>
              </Text>
            </Pressable>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FCFCFA',
    paddingBottom: Spacing.lg,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  shapeLeft: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 175,
    height: 280,
    backgroundColor: Palette.actionOrange,
    borderBottomRightRadius: 155,
  },
  shapeBottomArch: {
    position: 'absolute',
    bottom: 0,
    alignSelf: 'center',
    width: 230,
    height: 185,
    backgroundColor: Palette.actionOrange,
    borderTopLeftRadius: 115,
    borderTopRightRadius: 115,
  },
  shapeRight: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 175,
    height: 255,
    backgroundColor: Palette.brandNavy,
    borderBottomLeftRadius: 155,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    zIndex: 2,
  },
  leftTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brand: {
    fontSize: 22,
    fontWeight: '800',
    color: Palette.brandNavy,
    letterSpacing: -0.5,
  },
  brandDotBadge: {
    paddingHorizontal: 5,
    borderRadius: 6,
    marginLeft: 2,
  },
  brandDotText: {
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 20,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#52525B',
  },
  pager: {
    flex: 1,
    zIndex: 2,
  },
  slidePage: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    justifyContent: 'space-evenly',
  },
  vectorStage: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    height: 220,
  },
  floatBadge: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Palette.white,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EAEAE6',
    shadowColor: '#141414',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
    zIndex: 3,
  },
  floatDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Palette.actionOrange,
  },
  floatBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.brandNavy,
  },
  textBlock: {
    alignItems: 'center',
    paddingHorizontal: Spacing.xs,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: '#6B9423',
    marginBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: Palette.brandNavy,
    textAlign: 'center',
    lineHeight: 30,
    marginBottom: 10,
  },
  description: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 21,
  },
  bottomAction: {
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    zIndex: 2,
  },
  ringBtn: {
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringSvg: {
    position: 'absolute',
  },
  ringInner: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Palette.brandNavy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authStack: {
    width: '100%',
    gap: 10,
  },
  btnPrimary: {
    width: '100%',
    paddingVertical: 15,
    borderRadius: 15,
    backgroundColor: Palette.brandNavy,
    alignItems: 'center',
  },
  btnPrimaryText: {
    fontSize: 15,
    fontWeight: '800',
    color: Palette.actionOrange,
  },
  btnSecondary: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 15,
    backgroundColor: Palette.white,
    borderWidth: 1.5,
    borderColor: '#E5E5E5',
    alignItems: 'center',
  },
  btnSecondaryText: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.brandNavy,
  },
  guestBtn: {
    alignItems: 'center',
    paddingTop: 4,
  },
  guestText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#71717A',
  },
  guestLink: {
    color: Palette.brandNavy,
    fontWeight: '800',
  },
});
