import React, { useState } from 'react';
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
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Palette, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { authApi } from '@/services/api';
import {
  isValidEmailOrNigerianPhone,
  isValidOtp,
  sanitizeOtpInput,
} from '@/utils/validation';

type Step = 'request' | 'verify' | 'reset';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const theme = useTheme();

  const [step, setStep] = useState<Step>('request');
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const handleRequestCode = async (isResend = false) => {
    if (!identifier.trim() || !isValidEmailOrNigerianPhone(identifier)) {
      Alert.alert(
        'Invalid Email or Phone',
        'Please enter a valid email address or Nigerian phone number (e.g. +2348012345678 or 08012345678).'
      );
      return;
    }
    setLoading(true);
    if (isResend) setResending(true);
    try {
      const res = await authApi.forgotPassword(identifier.trim());
      Alert.alert('Reset Code Sent', res.message);
      setStep('verify');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Unable to send reset code.');
    } finally {
      setLoading(false);
      if (isResend) setResending(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!isValidOtp(code)) {
      Alert.alert('Invalid Code', 'Please enter the exact 6-digit numeric reset code.');
      return;
    }
    setLoading(true);
    try {
      await authApi.verifyResetCode(identifier.trim(), code.trim());
      setStep('reset');
    } catch (err) {
      Alert.alert('Invalid Code', err instanceof Error ? err.message : 'Code is invalid or expired.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (newPassword.length < 6) {
      Alert.alert('Weak Password', 'Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Mismatch', 'Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.resetPassword(identifier.trim(), code.trim(), newPassword);
      Alert.alert('Password Updated', res.message, [
        { text: 'Sign In', onPress: () => router.back() },
      ]);
    } catch (err) {
      Alert.alert('Reset Failed', err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      <View style={[styles.header, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: theme.background }]}
          hitSlop={8}
        >
          <Ionicons name="arrow-back" size={20} color={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Reset Password</Text>
        <View style={{ width: 38 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.heroCard}>
            <View style={styles.iconCircle}>
              <Ionicons name="key-outline" size={26} color={Palette.actionOrange} />
            </View>
            <Text style={styles.heroTitle}>
              {step === 'request'
                ? 'Forgot your password?'
                : step === 'verify'
                  ? 'Enter 6-digit code'
                  : 'Create new password'}
            </Text>
            <Text style={styles.heroSub}>
              {step === 'request'
                ? 'Enter your email or Nigerian phone number to receive a 6-digit reset code.'
                : step === 'verify'
                  ? `We sent a 6-digit code to ${identifier}.`
                  : 'Choose a strong password of at least 6 characters.'}
            </Text>
          </View>

          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            {step === 'request' && (
              <>
                <Text style={[styles.label, { color: theme.textSecondary }]}>Email or Phone Number</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text }]}
                  value={identifier}
                  onChangeText={setIdentifier}
                  placeholder="you@example.com or +234 801 234 5678"
                  placeholderTextColor={theme.textSecondary}
                  autoCapitalize="none"
                />
                <Pressable
                  style={[styles.primaryBtn, loading && { opacity: 0.65 }]}
                  onPress={() => handleRequestCode(false)}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color={Palette.brandNavy} />
                  ) : (
                    <Text style={styles.primaryBtnText}>Send Reset Code</Text>
                  )}
                </Pressable>
              </>
            )}

            {step === 'verify' && (
              <>
                <Text style={[styles.label, { color: theme.textSecondary }]}>6-Digit Reset Code</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text, letterSpacing: 6, textAlign: 'center', fontSize: 18, fontWeight: '700' }]}
                  value={code}
                  onChangeText={(text) => setCode(sanitizeOtpInput(text))}
                  placeholder="000000"
                  placeholderTextColor={theme.textSecondary}
                  keyboardType="number-pad"
                  maxLength={6}
                />
                <Pressable
                  style={[styles.primaryBtn, loading && { opacity: 0.65 }]}
                  onPress={handleVerifyCode}
                  disabled={loading}
                >
                  {loading && !resending ? (
                    <ActivityIndicator size="small" color={Palette.brandNavy} />
                  ) : (
                    <Text style={styles.primaryBtnText}>Verify Code</Text>
                  )}
                </Pressable>
                <Pressable
                  onPress={() => handleRequestCode(true)}
                  style={[styles.resendBtn, loading && { opacity: 0.65 }]}
                  disabled={loading}
                >
                  {resending ? (
                    <ActivityIndicator size="small" color={theme.textSecondary} />
                  ) : (
                    <Text style={[styles.resendText, { color: theme.textSecondary }]}>Resend Code</Text>
                  )}
                </Pressable>
              </>
            )}

            {step === 'reset' && (
              <>
                <Text style={[styles.label, { color: theme.textSecondary }]}>New Password</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text, marginBottom: Spacing.md }]}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="Minimum 6 characters"
                  placeholderTextColor={theme.textSecondary}
                  secureTextEntry
                />
                <Text style={[styles.label, { color: theme.textSecondary }]}>Confirm Password</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text }]}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Re-enter password"
                  placeholderTextColor={theme.textSecondary}
                  secureTextEntry
                />
                <Pressable
                  style={[styles.primaryBtn, loading && { opacity: 0.65 }]}
                  onPress={handleResetPassword}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color={Palette.brandNavy} />
                  ) : (
                    <Text style={styles.primaryBtnText}>Update Password</Text>
                  )}
                </Pressable>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { ...Typography.sectionHeading },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  heroCard: {
    backgroundColor: Palette.brandNavy,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(148, 200, 61, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  heroTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Palette.white,
    marginBottom: 4,
  },
  heroSub: {
    fontSize: 13,
    color: '#A1A1AA',
    textAlign: 'center',
    lineHeight: 19,
  },
  card: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    borderWidth: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 12,
    fontSize: 14,
  },
  primaryBtn: {
    backgroundColor: Palette.actionOrange,
    borderRadius: BorderRadius.xl,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: Spacing.lg,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.brandNavy,
  },
  resendBtn: {
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  resendText: {
    fontSize: 13,
    fontWeight: '600',
  },
});

