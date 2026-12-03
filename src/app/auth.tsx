import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Palette, Spacing } from '@/constants/theme';
import { useAuthStore } from '@/store/auth-store';
import { useCartStore } from '@/store/cart-store';
import { cartApi } from '@/services/api';

export default function AuthScreen() {
  const router = useRouter();
  const { mode } = useLocalSearchParams<{ mode?: string }>();

  const login = useAuthStore((state) => state.login);
  const register = useAuthStore((state) => state.register);
  const completeOnboarding = useAuthStore((state) => state.completeOnboarding);
  const cartItems = useCartStore((state) => state.items);

  const [isSignUp, setIsSignUp] = useState(mode === 'signup');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (mode === 'signup') setIsSignUp(true);
    else if (mode === 'login') setIsSignUp(false);
  }, [mode]);

  const syncGuestCart = async (token?: string) => {
    if (!token || cartItems.length === 0) return;
    try {
      await cartApi.merge(
        token,
        cartItems.map((item) => ({
          productId: item.product.id,
          variationId: item.selectedVariation?.id,
          quantity: item.quantity,
        }))
      );
    } catch {
      // Non-fatal: local cart remains intact
    }
  };

  const handleSubmit = async () => {
    setErrorMessage(null);

    if (isSignUp) {
      if (!firstName.trim() || !lastName.trim()) {
        setErrorMessage('Please enter both your first name and last name.');
        return;
      }
      if (!email.trim() && !phoneNumber.trim()) {
        setErrorMessage('Please enter an email address or Nigerian phone number.');
        return;
      }
      if (password.length < 6) {
        setErrorMessage('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Passwords do not match.');
        return;
      }

      setLoading(true);
      const res = await register({
        fullName: `${firstName.trim()} ${lastName.trim()}`,
        email: email.trim() || undefined,
        phoneNumber: phoneNumber.trim() || undefined,
        password,
      });
      setLoading(false);

      if (!res.success) {
        setErrorMessage(res.message);
        return;
      }

      await syncGuestCart(res.token);
      completeOnboarding();
      router.replace('/(tabs)');
    } else {
      if (!identifier.trim()) {
        setErrorMessage('Please enter your email or Nigerian phone number.');
        return;
      }
      if (password.length < 6) {
        setErrorMessage('Password must be at least 6 characters.');
        return;
      }

      setLoading(true);
      const res = await login(identifier.trim(), password);
      setLoading(false);

      if (!res.success) {
        setErrorMessage(res.message);
        return;
      }

      await syncGuestCart(res.token);
      completeOnboarding();
      router.replace('/(tabs)');
    }
  };

  const handleContinueAsGuest = () => {
    completeOnboarding();
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Obsidian Top Hero with Back Button */}
      <View style={styles.heroHeader}>
        <View style={styles.topRow}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backBtn}
            hitSlop={10}
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={20} color={Palette.white} />
          </Pressable>
          <View style={styles.brandRow}>
            <Text style={styles.brand}>Shoply</Text>
            <Text style={styles.brandDot}>.</Text>
          </View>
          <View style={{ width: 40 }} />
        </View>

        <Text style={styles.heroTitle}>
          {isSignUp ? 'Create Your Account' : 'Welcome Back'}
        </Text>
        <Text style={styles.heroSub}>
          {isSignUp
            ? 'Join Shoply Nigeria for fast delivery and synced carts.'
            : 'Sign in with your email or Nigerian phone number.'}
        </Text>
      </View>

      {/* Main White Form Surface */}
      <KeyboardAvoidingView
        style={styles.formWrapper}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Mode Switcher */}
          <View style={styles.tabRow}>
            <Pressable
              style={[styles.tabBtn, !isSignUp && styles.tabBtnActive]}
              onPress={() => {
                setErrorMessage(null);
                setIsSignUp(false);
              }}
            >
              <Text style={[styles.tabText, !isSignUp && styles.tabTextActive]}>
                Sign In
              </Text>
            </Pressable>
            <Pressable
              style={[styles.tabBtn, isSignUp && styles.tabBtnActive]}
              onPress={() => {
                setErrorMessage(null);
                setIsSignUp(true);
              }}
            >
              <Text style={[styles.tabText, isSignUp && styles.tabTextActive]}>
                Create Account
              </Text>
            </Pressable>
          </View>

          {isSignUp ? (
            <>
              <View style={styles.nameRow}>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>First Name</Text>
                  <TextInput
                    style={styles.input}
                    value={firstName}
                    onChangeText={setFirstName}
                    placeholder="Chinedu"
                    placeholderTextColor="#9CA3AF"
                    autoCapitalize="words"
                  />
                </View>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Last Name</Text>
                  <TextInput
                    style={styles.input}
                    value={lastName}
                    onChangeText={setLastName}
                    placeholder="Okafor"
                    placeholderTextColor="#9CA3AF"
                    autoCapitalize="words"
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Email Address</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="chinedu@example.com"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Nigerian Phone Number</Text>
                <TextInput
                  style={styles.input}
                  value={phoneNumber}
                  onChangeText={setPhoneNumber}
                  placeholder="+234 801 234 5678"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="phone-pad"
                />
              </View>
            </>
          ) : (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email or Nigerian Phone</Text>
              <TextInput
                style={styles.input}
                value={identifier}
                onChangeText={setIdentifier}
                placeholder="you@example.com or 08012345678"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
              />
            </View>
          )}

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordWrap}>
              <TextInput
                style={styles.passwordInput}
                value={password}
                onChangeText={setPassword}
                placeholder="Minimum 6 characters"
                placeholderTextColor="#9CA3AF"
                secureTextEntry={!showPassword}
              />
              <Pressable onPress={() => setShowPassword((prev) => !prev)} hitSlop={8}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color="#6B7280"
                />
              </Pressable>
            </View>
          </View>

          {isSignUp ? (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Confirm Password</Text>
              <TextInput
                style={styles.input}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Re-enter password"
                placeholderTextColor="#9CA3AF"
                secureTextEntry={!showPassword}
              />
            </View>
          ) : (
            <Pressable
              onPress={() => router.push('/forgot-password')}
              style={styles.forgotWrap}
              hitSlop={8}
            >
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </Pressable>
          )}

          {errorMessage && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color={Palette.errorRed} />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          )}

          <Pressable
            style={[styles.submitBtn, loading && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color={Palette.brandNavy} />
            ) : (
              <Text style={styles.submitBtnText}>
                {isSignUp ? 'Create Account' : 'Sign In'}
              </Text>
            )}
          </Pressable>

          <Pressable onPress={handleContinueAsGuest} style={styles.guestBtn} hitSlop={8}>
            <Text style={styles.guestText}>
              Just browsing? <Text style={styles.guestLink}>Continue as Guest →</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.brandNavy,
  },
  heroHeader: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brand: {
    fontSize: 20,
    fontWeight: '800',
    color: Palette.white,
  },
  brandDot: {
    fontSize: 22,
    fontWeight: '800',
    color: Palette.actionOrange,
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: Palette.white,
    marginBottom: 6,
  },
  heroSub: {
    fontSize: 13.5,
    color: '#A1A1AA',
    lineHeight: 20,
  },
  formWrapper: {
    flex: 1,
    backgroundColor: '#FCFCFA',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: '#EFEFED',
    borderRadius: 14,
    padding: 4,
    marginBottom: Spacing.lg,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 11,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: Palette.brandNavy,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6B7280',
  },
  tabTextActive: {
    color: Palette.actionOrange,
  },
  nameRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  fieldGroup: {
    marginBottom: Spacing.md,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 6,
  },
  input: {
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 12,
    fontSize: 14,
    color: Palette.brandNavy,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.sm,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 14,
    color: Palette.brandNavy,
  },
  forgotWrap: {
    alignSelf: 'flex-end',
    marginTop: -4,
    marginBottom: Spacing.md,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B9423',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FDECEC',
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: Palette.errorRed,
    fontWeight: '600',
  },
  submitBtn: {
    backgroundColor: Palette.actionOrange,
    borderRadius: 15,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  submitBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: Palette.brandNavy,
  },
  guestBtn: {
    alignItems: 'center',
    marginTop: Spacing.lg,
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

