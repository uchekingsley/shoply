import React, { useState } from 'react';
import {
  Alert,
  Linking,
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
import { BorderRadius, Palette, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const FAQS = [
  {
    q: 'How much is delivery in Nigeria?',
    a: 'Lagos is ₦2,500, Abuja FCT is ₦3,500, and all other Nigerian states are ₦4,500.',
  },
  {
    q: 'Can I pay Cash on Delivery?',
    a: 'Cash on Delivery is currently disabled. All orders are paid securely online via Paystack Card, USSD, or Instant Bank Transfer.',
  },
  {
    q: 'How do I cancel an order?',
    a: 'Open My Orders → select any Processing order → tap Cancel Order. Your reserved stock is restored automatically.',
  },
];

export default function SupportScreen() {
  const router = useRouter();
  const theme = useTheme();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <StatusBar
        barStyle={theme.background === Palette.white ? 'dark-content' : 'light-content'}
        backgroundColor={theme.background}
      />

      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Help &amp; Support</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.contactRow}>
          <Pressable
            onPress={() => Alert.alert('WhatsApp Care', 'Chat with Shoply Lagos Care at +234 800 SHOPLY.')}
            style={[styles.contactCard, { backgroundColor: Palette.brandNavy }]}
          >
            <Ionicons name="logo-whatsapp" size={24} color={Palette.actionOrange} />
            <Text style={styles.contactTitleLight}>WhatsApp Chat</Text>
            <Text style={styles.contactSubLight}>Replies in ~5 mins</Text>
          </Pressable>

          <Pressable
            onPress={() => Linking.openURL('mailto:support@shoply.ng').catch(() => {})}
            style={[
              styles.contactCard,
              { backgroundColor: theme.backgroundSecondary, borderColor: theme.border, borderWidth: 1 },
            ]}
          >
            <Ionicons name="mail-outline" size={24} color={Palette.actionOrange} />
            <Text style={[styles.contactTitle, { color: theme.text }]}>Email Support</Text>
            <Text style={[styles.contactSub, { color: theme.textSecondary }]}>support@shoply.ng</Text>
          </Pressable>
        </View>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Frequently Asked Questions
        </Text>

        {FAQS.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <Pressable
              key={item.q}
              onPress={() => setOpenIdx(isOpen ? null : idx)}
              style={[
                styles.faqCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <View style={styles.faqHeader}>
                <Text style={[styles.faqQ, { color: theme.text }]}>{item.q}</Text>
                <Ionicons
                  name={isOpen ? 'remove' : 'add'}
                  size={20}
                  color={Palette.actionOrange}
                />
              </View>
              {isOpen && (
                <Text style={[styles.faqA, { color: theme.textSecondary }]}>{item.a}</Text>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
  },
  backBtn: { width: 40 },
  headerTitle: { ...Typography.sectionHeading },
  content: { padding: Spacing.lg, gap: Spacing.md },
  contactRow: { flexDirection: 'row', gap: Spacing.md },
  contactCard: {
    flex: 1,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: 4,
  },
  contactTitleLight: { ...Typography.productName, color: Palette.white, marginTop: 4 },
  contactSubLight: { ...Typography.supporting, color: '#A3A3A3' },
  contactTitle: { ...Typography.productName, marginTop: 4 },
  contactSub: { ...Typography.supporting },
  sectionTitle: { ...Typography.productName, marginTop: Spacing.sm },
  faqCard: {
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.xs,
  },
  faqHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  faqQ: { ...Typography.bodySmall, fontWeight: '700', flex: 1, paddingRight: 8 },
  faqA: { ...Typography.bodySmall, marginTop: 4 },
});

