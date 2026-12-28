import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import {
  isValidEmail,
  isValidNigerianPhone,
  sanitizePhoneInput,
} from '@/utils/validation';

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
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (mode === 'signup') setIsSignUp(true);
    else if (mode === 'login') setIsSignUp(false);
  }, [mode]);

  const markTouched = (field: string) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const resetValidation = () => {
    setErrorMessage(null);
    setTouched({});
    setSubmitted(false);
  };

  const getFieldErrors = (): Record<string, string> => {
    const errors: Record<string, string> = {};

    if (isSignUp) {
      if (!firstName.trim()) {
        errors.firstName = 'First name is required.';
      } else if (firstName.trim().length < 2) {
        errors.firstName = 'Must be at least 2 characters.';
      }

      if (!lastName.trim()) {
        errors.lastName = 'Last name is required.';
      } else if (lastName.trim().length < 2) {
        errors.lastName = 'Must be at least 2 characters.';
      }

      if (!email.trim()) {
        errors.email = 'Email address is required.';
      } else if (!isValidEmail(email)) {
        errors.email = 'Enter a valid email address.';
      }

      if (!phoneNumber.trim()) {
        errors.phoneNumber = 'Nigerian phone number is required.';
      } else if (!isValidNigerianPhone(phoneNumber)) {
        errors.phoneNumber = 'Enter a valid Nigerian number (e.g. +2348012345678 or 08012345678).';
      }

      if (!password) {
        errors.password = 'Password is required.';
      } else if (password.length < 6) {
        errors.password = 'Password must be at least 6 characters.';
      }

      if (!confirmPassword) {
        errors.confirmPassword = 'Please confirm your password.';
      } else if (password !== confirmPassword) {
        errors.confirmPassword = 'Passwords do not match.';
      }
    } else {
      if (!identifier.trim()) {
        errors.identifier = 'Email or Nigerian phone number is required.';
      } else if (!isValidEmail(identifier) && !isValidNigerianPhone(identifier)) {
        errors.identifier = 'Enter a valid email or Nigerian phone number.';
      }

      if (!password) {
        errors.password = 'Password is required.';
      } else if (password.length < 6) {
        errors.password = 'Password must be at least 6 characters.';
      }
    }

    return errors;
  };

  const fieldErrors = getFieldErrors();
  const showFieldError = (field: string) =>
    Boolean((touched[field] || submitted) && fieldErrors[field]);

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
    setSubmitted(true);

    if (Object.keys(fieldErrors).length > 0) {
      return;
    }

    if (isSignUp) {
      setLoading(true);
      try {
        const res = await register({
          fullName: `${firstName.trim()} ${lastName.trim()}`,
          email: email.trim() || undefined,
          phoneNumber: phoneNumber.trim() || undefined,
          password,
        });

        if (!res.success) {
          setErrorMessage(res.message);
          return;
        }

        await syncGuestCart(res.token);
        completeOnboarding();
        router.replace('/(tabs)');
      } finally {
        setLoading(false);
      }
    } else {
      setLoading(true);
      try {
        const res = await login(identifier.trim(), password);

        if (!res.success) {
          setErrorMessage(res.message);
          return;
        }

        await syncGuestCart(res.token);
        completeOnboarding();
        router.replace('/(tabs)');
      } finally {
        setLoading(false);
      }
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
                resetValidation();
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
                resetValidation();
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
                    style={[styles.input, showFieldError('firstName') && styles.inputError]}
                    value={firstName}
                    onChangeText={setFirstName}
                    onBlur={() => markTouched('firstName')}
                    placeholder="Chinedu"
                    placeholderTextColor="#9CA3AF"
                    autoCapitalize="words"
                  />
                  {showFieldError('firstName') && (
                    <Text style={styles.fieldError}>{fieldErrors.firstName}</Text>
                  )}
                </View>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Last Name</Text>
                  <TextInput
                    style={[styles.input, showFieldError('lastName') && styles.inputError]}
                    value={lastName}
                    onChangeText={setLastName}
                    onBlur={() => markTouched('lastName')}
                    placeholder="Okafor"
                    placeholderTextColor="#9CA3AF"
                    autoCapitalize="words"
                  />
                  {showFieldError('lastName') && (
                    <Text style={styles.fieldError}>{fieldErrors.lastName}</Text>
                  )}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Email Address</Text>
                <TextInput
                  style={[styles.input, showFieldError('email') && styles.inputError]}
                  value={email}
                  onChangeText={setEmail}
                  onBlur={() => markTouched('email')}
                  placeholder="chinedu@example.com"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                {showFieldError('email') && (
                  <Text style={styles.fieldError}>{fieldErrors.email}</Text>
                )}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Nigerian Phone Number</Text>
                <TextInput
                  style={[styles.input, showFieldError('phoneNumber') && styles.inputError]}
                  value={phoneNumber}
                  onChangeText={(text) => setPhoneNumber(sanitizePhoneInput(text))}
                  onBlur={() => markTouched('phoneNumber')}
                  placeholder="+234 801 234 5678"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="phone-pad"
                />
                {showFieldError('phoneNumber') && (
                  <Text style={styles.fieldError}>{fieldErrors.phoneNumber}</Text>
                )}
              </View>
            </>
          ) : (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email or Nigerian Phone</Text>
              <TextInput
                style={[styles.input, showFieldError('identifier') && styles.inputError]}
                value={identifier}
                onChangeText={setIdentifier}
                onBlur={() => markTouched('identifier')}
                placeholder="you@example.com or 08012345678"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
              />
              {showFieldError('identifier') && (
                <Text style={styles.fieldError}>{fieldErrors.identifier}</Text>
              )}
            </View>
          )}

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={[styles.passwordWrap, showFieldError('password') && styles.inputError]}>
              <TextInput
                style={styles.passwordInput}
                value={password}
                onChangeText={setPassword}
                onBlur={() => markTouched('password')}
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
            {showFieldError('password') && (
              <Text style={styles.fieldError}>{fieldErrors.password}</Text>
            )}
          </View>

          {isSignUp ? (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Confirm Password</Text>
              <TextInput
                style={[styles.input, showFieldError('confirmPassword') && styles.inputError]}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                onBlur={() => markTouched('confirmPassword')}
                placeholder="Re-enter password"
                placeholderTextColor="#9CA3AF"
                secureTextEntry={!showPassword}
              />
              {showFieldError('confirmPassword') && (
                <Text style={styles.fieldError}>{fieldErrors.confirmPassword}</Text>
              )}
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
  inputError: {
    borderColor: Palette.errorRed,
  },
  fieldError: {
    marginTop: 4,
    fontSize: 12,
    color: Palette.errorRed,
    fontWeight: '600',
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

