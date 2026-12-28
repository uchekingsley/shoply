import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Palette, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuthStore } from '@/store/auth-store';
import { authApi } from '@/services/api';
import {
  isValidEmail,
  isValidNigerianPhone,
  sanitizePhoneInput,
} from '@/utils/validation';

export default function AccountSettingsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);

  const nameParts = (user?.fullName || '').trim().split(/\s+/);
  const [firstName, setFirstName] = useState(nameParts[0] || '');
  const [lastName, setLastName] = useState(nameParts.slice(1).join(' ') || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || '');
  const [stateName, setStateName] = useState('Lagos');
  const [cityLga, setCityLga] = useState('Ikeja');
  const [darkMode, setDarkMode] = useState(false);
  const [orderAlerts, setOrderAlerts] = useState(true);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (firstName.trim().length < 2 || lastName.trim().length < 2) {
      Alert.alert(
        'Invalid Name',
        'Please enter a valid first name and last name (at least 2 characters each).'
      );
      return;
    }
    if (!email.trim() || !isValidEmail(email)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }
    if (phoneNumber.trim() && !isValidNigerianPhone(phoneNumber)) {
      Alert.alert(
        'Invalid Phone Number',
        'Please enter a valid Nigerian phone number (e.g. +2348012345678 or 08012345678).'
      );
      return;
    }
    if (!accessToken) {
      Alert.alert('Sign In Required', 'Please sign in to update your account settings.');
      return;
    }

    setSaving(true);
    try {
      const response = await authApi.updateMe(accessToken, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phoneNumber: phoneNumber.trim(),
      });
      useAuthStore.setState({ user: response.user });
      Alert.alert('Saved', 'Your account settings have been updated.');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to update your account right now.';
      Alert.alert('Update Failed', message);
    } finally {
      setSaving(false);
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
        <Text style={[styles.headerTitle, { color: theme.text }]}>Account Settings</Text>
        <View style={{ width: 38 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Profile Avatar Hero */}
          <View style={styles.heroCard}>
            <View style={styles.avatarCircle}>
              <Ionicons name="person" size={24} color={Palette.actionOrange} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroName}>
                {`${firstName} ${lastName}`.trim() || 'Shoply Member'}
              </Text>
              <Text style={styles.heroSub}>{email || 'Update your personal details'}</Text>
            </View>
          </View>

          {/* Personal Details */}
          <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>PERSONAL INFORMATION</Text>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.row}>
              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>First Name</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text }]}
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder="Chinedu"
                  placeholderTextColor={theme.textSecondary}
                  autoCapitalize="words"
                />
              </View>
              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Last Name</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text }]}
                  value={lastName}
                  onChangeText={setLastName}
                  placeholder="Okafor"
                  placeholderTextColor={theme.textSecondary}
                  autoCapitalize="words"
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Email Address</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text }]}
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor={theme.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={[styles.fieldGroup, { marginBottom: 0 }]}>
              <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Nigerian Phone Number</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text }]}
                value={phoneNumber}
                onChangeText={(text) => setPhoneNumber(sanitizePhoneInput(text))}
                placeholder="+234 801 234 5678"
                placeholderTextColor={theme.textSecondary}
                keyboardType="phone-pad"
              />
            </View>
          </View>

          {/* Delivery Location */}
          <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>DEFAULT LOCATION</Text>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.row}>
              <View style={[styles.fieldGroup, { flex: 1, marginBottom: 0 }]}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>State</Text>
                <View style={[styles.inputWithIcon, { backgroundColor: theme.background, borderColor: theme.border }]}>
                  <Ionicons name="location-outline" size={14} color={theme.textSecondary} />
                  <TextInput
                    style={[styles.innerInput, { color: theme.text }]}
                    value={stateName}
                    onChangeText={setStateName}
                    placeholder="Lagos"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>
              </View>
              <View style={[styles.fieldGroup, { flex: 1, marginBottom: 0 }]}>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>City / LGA</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text }]}
                  value={cityLga}
                  onChangeText={setCityLga}
                  placeholder="Ikeja"
                  placeholderTextColor={theme.textSecondary}
                />
              </View>
            </View>
          </View>

          {/* Preferences */}
          <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>PREFERENCES</Text>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.toggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.toggleTitle, { color: theme.text }]}>Order Alerts</Text>
                <Text style={[styles.toggleSub, { color: theme.textSecondary }]}>
                  Push notifications for shipping &amp; delivery updates
                </Text>
              </View>
              <Switch
                value={orderAlerts}
                onValueChange={setOrderAlerts}
                trackColor={{ false: '#E4E4E7', true: Palette.actionOrange }}
                thumbColor="#FFFFFF"
              />
            </View>
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <View style={styles.toggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.toggleTitle, { color: theme.text }]}>Dark Mode</Text>
                <Text style={[styles.toggleSub, { color: theme.textSecondary }]}>
                  Use Obsidian dark theme across the app
                </Text>
              </View>
              <Switch
                value={darkMode}
                onValueChange={setDarkMode}
                trackColor={{ false: '#E4E4E7', true: Palette.actionOrange }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>

          <Pressable
            style={[styles.saveBtn, saving && { opacity: 0.7 }]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color={Palette.brandNavy} />
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={18} color={Palette.brandNavy} />
                <Text style={styles.saveBtnText}>Save Changes</Text>
              </>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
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
  headerTitle: {
    ...Typography.sectionHeading,
  },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Palette.brandNavy,
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(148, 200, 61, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroName: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.white,
  },
  heroSub: {
    fontSize: 12,
    color: '#A1A1AA',
    marginTop: 2,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: Spacing.xs,
    marginLeft: 4,
  },
  card: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    borderWidth: 1,
    marginBottom: Spacing.lg,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  fieldGroup: {
    marginBottom: Spacing.md,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 10,
    fontSize: 14,
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.sm,
  },
  innerInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingVertical: 4,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  toggleSub: {
    fontSize: 12,
    marginTop: 2,
  },
  divider: {
    height: 1,
    marginVertical: Spacing.sm,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Palette.actionOrange,
    borderRadius: BorderRadius.xl,
    paddingVertical: 15,
    marginTop: Spacing.xs,
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.brandNavy,
  },
});
