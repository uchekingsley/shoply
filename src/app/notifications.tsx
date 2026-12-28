import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { notificationApi } from '@/services/api';
import { useAuthStore } from '@/store/auth-store';

const INITIAL_NOTIFS = [
  {
    id: 'n1',
    title: 'Order SHP-90421 Out for Delivery',
    desc: 'Rider Tunde A. is en route to Ikeja, Lagos.',
    time: '12m ago',
    unread: true,
    icon: 'bicycle-outline' as const,
  },
  {
    id: 'n2',
    title: 'Flash Deal: 18% Off Oraimo PowerBox',
    desc: 'Limited stock available. Grab yours before it sells out!',
    time: '2h ago',
    unread: true,
    icon: 'flash-outline' as const,
  },
  {
    id: 'n3',
    title: 'Payment Confirmed',
    desc: 'Your Paystack transfer of ₦422,500 succeeded.',
    time: 'Yesterday',
    unread: false,
    icon: 'checkmark-circle-outline' as const,
  },
];

export default function NotificationsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const accessToken = useAuthStore((state) => state.accessToken);
  const [notifs, setNotifs] = useState(INITIAL_NOTIFS);
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    if (!accessToken) return;
    notificationApi
      .list(accessToken)
      .then((res) => {
        if (res.notifications.length > 0) {
          setNotifs(
            res.notifications.map((n) => ({
              id: n.id,
              title: n.title,
              desc: n.message,
              time: new Date(n.createdAt).toLocaleDateString('en-NG'),
              unread: !n.isRead,
              icon:
                n.category === 'promo'
                  ? ('flash-outline' as const)
                  : n.category === 'system'
                    ? ('checkmark-circle-outline' as const)
                    : ('bicycle-outline' as const),
            }))
          );
        }
      })
      .catch(() => {});
  }, [accessToken]);

  const markAllRead = async () => {
    if (markingAll) return;
    setNotifs((prev) => prev.map((n) => ({ ...n, unread: false })));
    if (!accessToken) return;
    setMarkingAll(true);
    try {
      await notificationApi.markAllRead(accessToken);
    } catch {
      // Non-fatal: optimistic UI remains updated
    } finally {
      setMarkingAll(false);
    }
  };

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
        <Text style={[styles.headerTitle, { color: theme.text }]}>Notifications</Text>
        <Pressable
          onPress={markAllRead}
          disabled={markingAll}
          style={markingAll && { opacity: 0.65 }}
        >
          {markingAll ? (
            <ActivityIndicator size="small" color={Palette.actionOrange} />
          ) : (
            <Text style={styles.readAllText}>Read all</Text>
          )}
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {notifs.map((n) => (
          <View
            key={n.id}
            style={[
              styles.card,
              {
                backgroundColor: n.unread ? theme.warningBg : theme.surface,
                borderColor: n.unread ? Palette.actionOrange : theme.border,
              },
            ]}
          >
            <View style={styles.iconCircle}>
              <Ionicons name={n.icon} size={20} color={Palette.white} />
            </View>
            <View style={styles.textCol}>
              <View style={styles.topRow}>
                <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
                  {n.title}
                </Text>
                <Text style={[styles.time, { color: theme.textSecondary }]}>{n.time}</Text>
              </View>
              <Text style={[styles.desc, { color: theme.textSecondary }]}>{n.desc}</Text>
            </View>
          </View>
        ))}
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
  backBtn: { width: 48 },
  headerTitle: { ...Typography.sectionHeading },
  readAllText: { ...Typography.supporting, color: Palette.actionOrange, fontWeight: '700' },
  content: { padding: Spacing.lg, gap: Spacing.md },
  card: {
    flexDirection: 'row',
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.md,
    alignItems: 'flex-start',
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Palette.brandNavy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: { flex: 1, gap: 4 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { ...Typography.bodySmall, fontWeight: '700', flex: 1 },
  time: { ...Typography.supporting },
  desc: { ...Typography.supporting },
});

