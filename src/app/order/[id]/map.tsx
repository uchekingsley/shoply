import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Image,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { BorderRadius, Palette, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuthStore } from '@/store/auth-store';
import { orderApi } from '@/services/api';
import type { OrderTrackingInfo } from '@/types';

const DEFAULT_ZOOM = 15;
const MIN_ZOOM = 11;
const MAX_ZOOM = 18;

export default function OrderLiveMapScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const theme = useTheme();
  const accessToken = useAuthStore((state) => state.accessToken);

  const [tracking, setTracking] = useState<OrderTrackingInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const [error, setError] = useState<string | null>(null);

  const mapboxToken = (
    process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN ||
    process.env.EXPO_PUBLIC_MAPBOX_TOKEN ||
    ''
  ).trim();

  const fetchTracking = useCallback(
    async (signal?: AbortSignal, manual = false) => {
      if (!accessToken || !id) {
        setLoading(false);
        return;
      }
      if (manual) setRefreshing(true);
      try {
        const res = await orderApi.getTracking(accessToken, id, signal);
        if (signal?.aborted) return;
        setTracking(res);
        setLastUpdated(new Date());
        setError(null);
      } catch (err) {
        if (signal?.aborted) return;
        setError(err instanceof Error ? err.message : 'Unable to refresh live location.');
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [accessToken, id]
  );

  useEffect(() => {
    let active = true;
    let controller: AbortController | null = null;
    let isForeground = AppState.currentState === 'active';

    const run = () => {
      if (!active) return;
      controller?.abort();
      controller = new AbortController();
      void fetchTracking(controller.signal, false);
    };

    run();
    const timer = setInterval(() => {
      if (isForeground) run();
    }, 10000);

    const sub = AppState.addEventListener('change', (nextState) => {
      const wasBackground = !isForeground;
      isForeground = nextState === 'active';
      if (wasBackground && isForeground) {
        run();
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
  }, [fetchTracking]);

  const rider = tracking?.rider ?? null;
  const delivery = tracking?.delivery ?? null;
  const hasCoords =
    typeof rider?.currentLat === 'number' && typeof rider?.currentLng === 'number';

  const mapUrl =
    hasCoords && mapboxToken
      ? `https://api.mapbox.com/styles/v1/mapbox/streets-v12/static/` +
        `pin-l-bicycle+94C83D(${rider.currentLng},${rider.currentLat})/` +
        `${rider.currentLng},${rider.currentLat},${zoom},0/800x1100@2x?access_token=${encodeURIComponent(
          mapboxToken
        )}`
      : null;

  const formattedUpdated = lastUpdated
    ? lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : null;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor="#141414" />

      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={styles.headerBtn}
          accessibilityLabel="Back to order"
        >
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Live Rider Map</Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            Order {id} • Read-only view
          </Text>
        </View>
        <Pressable
          onPress={() => void fetchTracking(undefined, true)}
          disabled={refreshing}
          hitSlop={10}
          style={[styles.headerBtn, refreshing && styles.btnDim]}
          accessibilityLabel="Refresh live location"
        >
          {refreshing ? (
            <ActivityIndicator size="small" color="#94C83D" />
          ) : (
            <Ionicons name="refresh" size={18} color="#94C83D" />
          )}
        </Pressable>
      </View>

      {/* Map Viewport */}
      <View style={styles.mapContainer}>
        {loading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color="#94C83D" />
            <Text style={styles.stateText}>Loading live rider location...</Text>
          </View>
        ) : mapUrl ? (
          <>
            <Image source={{ uri: mapUrl }} style={styles.fullMap} resizeMode="cover" />
            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveBadgeText}>
                {delivery?.status ? delivery.status.replace('_', ' ').toUpperCase() : 'LIVE GPS'}
              </Text>
            </View>
            <View style={styles.zoomControls}>
              <Pressable
                style={[styles.zoomBtn, zoom >= MAX_ZOOM && styles.btnDim]}
                disabled={zoom >= MAX_ZOOM}
                onPress={() => setZoom((z) => Math.min(MAX_ZOOM, z + 1))}
                accessibilityLabel="Zoom in"
              >
                <Ionicons name="add" size={20} color="#FFFFFF" />
              </Pressable>
              <Pressable
                style={[styles.zoomBtn, zoom <= MIN_ZOOM && styles.btnDim]}
                disabled={zoom <= MIN_ZOOM}
                onPress={() => setZoom((z) => Math.max(MIN_ZOOM, z - 1))}
                accessibilityLabel="Zoom out"
              >
                <Ionicons name="remove" size={20} color="#FFFFFF" />
              </Pressable>
            </View>
          </>
        ) : (
          <View style={styles.centerState}>
            <Ionicons name="location-outline" size={44} color="#94C83D" />
            <Text style={styles.stateTitle}>
              {hasCoords ? 'Map preview unavailable' : 'Waiting for rider GPS'}
            </Text>
            <Text style={styles.stateText}>
              {hasCoords
                ? `Coordinates: ${rider?.currentLat?.toFixed(5)}, ${rider?.currentLng?.toFixed(5)}`
                : 'Your rider’s live location will appear here as soon as GPS updates arrive.'}
            </Text>
          </View>
        )}
      </View>

      {/* Read-Only Info Sheet */}
      <View style={[styles.infoCard, { backgroundColor: theme.surface, borderTopColor: theme.border }]}>
        {error ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={14} color={Palette.errorRed} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.riderRow}>
          <View style={styles.avatar}>
            <Ionicons name="bicycle" size={22} color="#94C83D" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.riderName, { color: theme.text }]}>
              {rider?.fullName || 'Shoply Rider'}
            </Text>
            <Text style={[styles.riderMeta, { color: theme.textSecondary }]}>
              {rider?.vehicleType || 'courier'}
              {rider?.plateNumber ? ` • ${rider.plateNumber}` : ''}
              {delivery?.status ? ` • ${delivery.status.replace('_', ' ')}` : ''}
            </Text>
          </View>
        </View>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons name="navigate-outline" size={14} color={theme.textSecondary} />
            <Text style={[styles.metaText, { color: theme.textSecondary }]}>
              {hasCoords
                ? `${rider?.currentLat?.toFixed(4)}, ${rider?.currentLng?.toFixed(4)}`
                : 'No GPS yet'}
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Ionicons name="time-outline" size={14} color={theme.textSecondary} />
            <Text style={[styles.metaText, { color: theme.textSecondary }]}>
              {formattedUpdated ? `Updated ${formattedUpdated}` : 'Polling every 10s'}
            </Text>
          </View>
        </View>

        {delivery?.deliveryPin ? (
          <View style={styles.pinBar}>
            <Text style={styles.pinLabel}>DELIVERY PIN (READ-ONLY)</Text>
            <Text style={styles.pinValue}>{delivery.deliveryPin}</Text>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    backgroundColor: '#141414',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDim: { opacity: 0.5 },
  headerCenter: { flex: 1 },
  headerTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  headerSub: { color: '#A3A3A3', fontSize: 11, marginTop: 1 },
  mapContainer: {
    flex: 1,
    backgroundColor: '#141414',
    position: 'relative',
  },
  fullMap: { width: '100%', height: '100%' },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: 10,
  },
  stateTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', textAlign: 'center' },
  stateText: { color: '#A3A3A3', fontSize: 13, textAlign: 'center', lineHeight: 18 },
  liveBadge: {
    position: 'absolute',
    top: 14,
    left: 14,
    backgroundColor: '#141414',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full ?? 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#94C83D' },
  liveBadgeText: { color: '#94C83D', fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  zoomControls: {
    position: 'absolute',
    right: 14,
    bottom: 16,
    gap: 8,
  },
  zoomBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#141414',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  infoCard: {
    padding: Spacing.lg,
    borderTopWidth: 1,
    gap: Spacing.sm,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(220,38,38,0.1)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: BorderRadius.md,
  },
  errorText: { color: Palette.errorRed, fontSize: 12, fontWeight: '600', flex: 1 },
  riderRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#141414',
    alignItems: 'center',
    justifyContent: 'center',
  },
  riderName: { fontSize: 16, fontWeight: '800' },
  riderMeta: { fontSize: 12, textTransform: 'capitalize', marginTop: 2 },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 4,
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontSize: 12, fontWeight: '600' },
  pinBar: {
    marginTop: 4,
    backgroundColor: '#141414',
    borderRadius: BorderRadius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pinLabel: { color: '#94C83D', fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  pinValue: { color: '#FFFFFF', fontSize: 18, fontWeight: '900', letterSpacing: 4 },
});
