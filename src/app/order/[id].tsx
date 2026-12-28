import React, { useEffect, useState } from 'react';
import {
  Alert,
  AppState,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  BorderRadius,
  formatNaira,
  Palette,
  Spacing,
  Typography,
} from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useOrderStore } from '@/store/order-store';
import { useAuthStore } from '@/store/auth-store';
import { orderApi } from '@/services/api';
import { AppButton, BadgeVariant, StatusBadge } from '@/components/ui';
import { LiveRiderTrackingCard } from '@/components/order/LiveRiderTrackingCard';
import type { Order, OrderTrackingInfo } from '@/types';

const TIMELINE_STEPS = [
  { step: 1, label: 'Order Confirmed', desc: 'Your order has been received by Shoply' },
  { step: 2, label: 'Packed & Shipped', desc: 'Items inspected and dispatched from Lagos Hub' },
  { step: 3, label: 'Out for Delivery', desc: 'With courier en route to your address' },
  { step: 4, label: 'Delivered', desc: 'Package handed over to recipient' },
];

function getStatusVariant(status: Order['status']): BadgeVariant {
  if (status === 'Delivered') return 'success';
  if (status === 'Cancelled') return 'error';
  if (status === 'In Transit') return 'brand';
  return 'warning';
}

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const theme = useTheme();
  const getOrderById = useOrderStore((state) => state.getOrderById);
  const prependOrder = useOrderStore((state) => state.prependOrder);
  const accessToken = useAuthStore((state) => state.accessToken);
  const order = id ? getOrderById(id) : undefined;
  const [tracking, setTracking] = useState<OrderTrackingInfo | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  useEffect(() => {
    if (!accessToken || !order?.id) return;
    let active = true;
    let controller: AbortController | null = null;
    let isForeground = AppState.currentState === 'active';

    const loadOrderAndTracking = async () => {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;

      const [orderResult, trackingResult] = await Promise.allSettled([
        orderApi.getById(accessToken, order.id, signal),
        orderApi.getTracking(accessToken, order.id, signal),
      ]);

      if (!active || signal.aborted) return;

      if (orderResult.status === 'fulfilled' && orderResult.value.order) {
        prependOrder(orderResult.value.order);
      }
      if (trackingResult.status === 'fulfilled') {
        setTracking(trackingResult.value);
      }
    };

    void loadOrderAndTracking();
    const shouldPoll = order.status !== 'Delivered' && order.status !== 'Cancelled';
    if (!shouldPoll) {
      return () => {
        active = false;
        controller?.abort();
      };
    }

    const timer = setInterval(() => {
      if (isForeground) {
        void loadOrderAndTracking();
      }
    }, 15000);

    const sub = AppState.addEventListener('change', (nextState) => {
      const wasBackground = !isForeground;
      isForeground = nextState === 'active';
      if (wasBackground && isForeground && active) {
        void loadOrderAndTracking();
      } else if (!isForeground) {
        controller?.abort();
      }
    });

    return () => {
      active = false;
      controller?.abort();
      clearInterval(timer);
      sub.remove();
    };
  }, [accessToken, order?.id, order?.status, prependOrder]);

  if (!order) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={styles.notFoundContainer}>
          <Text style={[styles.notFoundTitle, { color: theme.text }]}>Order Not Found</Text>
          <AppButton title="Back to Orders" variant="primary" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <StatusBar
        barStyle={theme.background === Palette.white ? 'dark-content' : 'light-content'}
        backgroundColor={theme.background}
      />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={styles.headerBack}
        >
          <Ionicons name="arrow-back" size={22} color={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>{order.id}</Text>
        <View style={styles.headerBack} />
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Obsidian Hero Status Card */}
        <View
          style={{
            backgroundColor: '#141414',
            borderRadius: BorderRadius.xl,
            padding: Spacing.lg,
            gap: Spacing.sm,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: '#A3A3A3', fontSize: 12, fontWeight: '600' }}>{order.id}</Text>
            <StatusBadge
              label={order.status}
              variant={getStatusVariant(order.status)}
              size="sm"
            />
          </View>
          <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '700' }}>
            {order.estimatedDelivery || 'Arriving Today, 2:00 – 5:00 PM'}
          </Text>
          <Text style={{ color: '#A3A3A3', fontSize: 12 }}>
            {order.courierHub || 'Shoply Express • Ikeja Dispatch Hub'}
            {order.riderInfo ? ` • ${order.riderInfo}` : ''}
          </Text>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.15)', overflow: 'hidden', marginTop: 4 }}>
            <View
              style={{
                height: '100%',
                width: `${order.status === 'Cancelled' ? 0 : (order.timelineStep / 4) * 100}%`,
                backgroundColor: order.status === 'Cancelled' ? Palette.errorRed : Palette.actionOrange,
                borderRadius: 3,
              }}
            />
          </View>
        </View>

        <LiveRiderTrackingCard
          tracking={tracking}
          onOpenFullMap={() => router.push(`/order/${order.id}/map` as any)}
        />

        {/* Status Banner */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.statusHeader}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Delivery Timeline</Text>
            <StatusBadge
              label={order.status}
              variant={getStatusVariant(order.status)}
              size="sm"
            />
          </View>

          <View style={styles.timeline}>
            {TIMELINE_STEPS.map((item, idx) => {
              const isCompleted = order.status !== 'Cancelled' && item.step <= order.timelineStep;
              const isLast = idx === TIMELINE_STEPS.length - 1;
              return (
                <View key={item.step} style={styles.timelineRow}>
                  <View style={styles.timelineTrack}>
                    <View
                      style={[
                        styles.stepCircle,
                        {
                          backgroundColor: isCompleted
                            ? Palette.actionOrange
                            : theme.backgroundSecondary,
                          borderColor: isCompleted ? Palette.actionOrange : theme.border,
                        },
                      ]}
                    >
                      {isCompleted ? (
                        <Ionicons name="checkmark" size={14} color={Palette.white} />
                      ) : (
                        <Text style={[styles.stepNum, { color: theme.textSecondary }]}>
                          {item.step}
                        </Text>
                      )}
                    </View>
                    {!isLast && (
                      <View
                        style={[
                          styles.stepLine,
                          {
                            backgroundColor:
                              item.step < order.timelineStep
                                ? Palette.actionOrange
                                : theme.border,
                          },
                        ]}
                      />
                    )}
                  </View>

                  <View style={styles.timelineInfo}>
                    <Text
                      style={[
                        styles.stepLabel,
                        {
                          color: isCompleted ? theme.text : theme.textSecondary,
                          fontWeight: isCompleted ? '700' : '500',
                        },
                      ]}
                    >
                      {item.label}
                    </Text>
                    <Text style={[styles.stepDesc, { color: theme.textSecondary }]}>
                      {item.desc}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Delivery Address */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: theme.text }]}>
            Delivery Destination
          </Text>
          <Text style={[styles.addressName, { color: theme.text }]}>
            {order.deliveryAddress.fullName} • {order.deliveryAddress.phoneNumber}
          </Text>
          <Text style={[styles.addressLine, { color: theme.textSecondary }]}>
            {order.deliveryAddress.streetAddress}, {order.deliveryAddress.cityOrLGA},{' '}
            {order.deliveryAddress.state}
          </Text>
        </View>

        {/* Itemized Receipt */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: theme.text }]}>Order Receipt</Text>

          <View style={styles.itemsList}>
            {order.items.map((item, i) => (
              <View key={`${item.productId}_${i}`} style={styles.receiptItemRow}>
                <View style={styles.receiptItemInfo}>
                  <Text style={[styles.receiptItemName, { color: theme.text }]}>
                    {item.quantity}x {item.productName}
                  </Text>
                  {item.variationName && (
                    <Text style={[styles.receiptVariant, { color: theme.textSecondary }]}>
                      {item.variationName}
                    </Text>
                  )}
                </View>
                <Text style={[styles.receiptItemPrice, { color: theme.text }]}>
                  {formatNaira(item.subtotal)}
                </Text>
              </View>
            ))}
          </View>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          <View style={styles.summaryRows}>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
                Subtotal
              </Text>
              <Text style={[styles.summaryVal, { color: theme.text }]}>
                {formatNaira(order.subtotal)}
              </Text>
            </View>
            {order.discount > 0 && (
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: Palette.successGreen }]}>
                  Discount {order.promoCode ? `(${order.promoCode})` : ''}
                </Text>
                <Text style={[styles.summaryVal, { color: Palette.successGreen }]}>
                  -{formatNaira(order.discount)}
                </Text>
              </View>
            )}
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
                Delivery Fee
              </Text>
              <Text style={[styles.summaryVal, { color: theme.text }]}>
                {formatNaira(order.deliveryFee)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
                Payment Method
              </Text>
              <Text style={[styles.summaryVal, { color: theme.text }]}>
                {order.paymentLabel}
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          <View style={styles.summaryRow}>
            <Text style={[styles.totalLabel, { color: theme.text }]}>Total Paid</Text>
            <Text style={styles.totalAmount}>{formatNaira(order.total)}</Text>
          </View>
        </View>

        {order.status === 'Processing' &&
          !['assigned', 'accepted', 'picked_up', 'in_transit'].includes(
            tracking?.delivery?.status || ''
          ) && (
          <AppButton
            title="Cancel Order"
            variant="secondary"
            loading={isCancelling}
            disabled={isCancelling}
            onPress={() => {
              if (isCancelling) return;
              const accessToken = useAuthStore.getState().accessToken;
              if (!accessToken) {
                Alert.alert('Sign In Required', 'Please sign in to cancel this order.');
                return;
              }
              Alert.alert(
                'Cancel Order',
                'Are you sure you want to cancel this order?',
                [
                  { text: 'Keep Order', style: 'cancel' },
                  {
                    text: 'Cancel Order',
                    style: 'destructive',
                    onPress: async () => {
                      setIsCancelling(true);
                      try {
                        const res = await orderApi.cancel(accessToken, order.id);
                        useOrderStore.getState().prependOrder(res.order);
                        Alert.alert('Order Cancelled', 'Your order has been cancelled.');
                      } catch (err) {
                        const msg =
                          err instanceof Error ? err.message : 'Unable to cancel order.';
                        Alert.alert('Error', msg);
                      } finally {
                        setIsCancelling(false);
                      }
                    },
                  },
                ]
              );
            }}
          />
        )}

        {order.status === 'Delivered' && (
          <AppButton
            title="Request Return / Report Issue"
            variant="secondary"
            onPress={() => router.push(`/order/${order.id}/return` as any)}
          />
        )}

        {order.status === 'Return Requested' && (
          <View
            style={[
              styles.card,
              {
                backgroundColor: '#FFFBEB',
                borderColor: '#FCD34D',
                gap: Spacing.xs,
              },
            ]}
          >
            <Text style={[styles.cardTitle, { color: '#78350F' }]}>
              Return Request Submitted
            </Text>
            <Text style={{ fontSize: 13, color: '#92400E', fontWeight: '600' }}>
              Reason: {order.returnReason || 'Pending review'}
            </Text>
            {order.returnNote ? (
              <Text style={{ fontSize: 13, color: '#78350F' }}>{order.returnNote}</Text>
            ) : null}
            {(order.returnPhotos?.length ?? 0) > 0 ? (
              <Text style={{ fontSize: 12, color: '#92400E' }}>
                {order.returnPhotos?.length} evidence photo(s) attached
              </Text>
            ) : null}
            <Text style={{ fontSize: 12, color: '#92400E', marginTop: 2 }}>
              Our team will review your request and arrange pickup or refund.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  flex: { flex: 1 },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
  },
  headerBack: { width: 40 },
  headerTitle: { ...Typography.sectionHeading },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.lg,
    paddingBottom: Spacing.xxxl * 2,
  },
  card: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.md,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    ...Typography.productName,
  },
  timeline: {
    gap: 0,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  timelineTrack: {
    alignItems: 'center',
    width: 24,
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNum: {
    fontSize: 11,
    fontWeight: '600',
  },
  stepLine: {
    width: 2,
    height: 28,
    marginVertical: 2,
  },
  timelineInfo: {
    flex: 1,
    paddingBottom: Spacing.md,
  },
  stepLabel: {
    ...Typography.bodySmall,
  },
  stepDesc: {
    ...Typography.supporting,
    marginTop: 2,
  },
  addressName: {
    ...Typography.bodySmall,
    fontWeight: '600',
  },
  addressLine: {
    ...Typography.bodySmall,
  },
  itemsList: {
    gap: Spacing.sm,
  },
  receiptItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  receiptItemInfo: {
    flex: 1,
  },
  receiptItemName: {
    ...Typography.bodySmall,
    fontWeight: '500',
  },
  receiptVariant: {
    ...Typography.supporting,
  },
  receiptItemPrice: {
    ...Typography.bodySmall,
    fontWeight: '600',
  },
  divider: {
    height: 1,
  },
  summaryRows: {
    gap: Spacing.xs,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    ...Typography.bodySmall,
  },
  summaryVal: {
    ...Typography.bodySmall,
    fontWeight: '500',
  },
  totalLabel: {
    ...Typography.productName,
  },
  totalAmount: {
    ...Typography.productPrice,
    color: Palette.actionOrange,
  },
  notFoundContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  notFoundTitle: {
    ...Typography.sectionHeading,
  },
});

