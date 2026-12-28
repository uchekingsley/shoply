import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  AppState,
  Image,
  PanResponder,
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
import { useOrderStore } from '@/store/order-store';
import { orderApi } from '@/services/api';
import type { OrderTrackingInfo } from '@/types';

type LngLat = [number, number];

// Ikeja Dispatch Hub fallback coordinates (Lagos)
const IKEJA_HUB_COORDS: LngLat = [3.3515, 6.6018];

const DELIVERY_STEPS = [
  { key: 'assigned', label: 'Assigned' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'picked_up', label: 'Picked Up' },
  { key: 'in_transit', label: 'On Way' },
  { key: 'delivered', label: 'Delivered' },
] as const;

const STATUS_TO_INDEX: Record<string, number> = {
  assigned: 0,
  accepted: 1,
  picked_up: 2,
  in_transit: 3,
  delivered: 4,
};

const DEFAULT_ZOOM = 14;
const MIN_ZOOM = 11;
const MAX_ZOOM = 18;

async function geocodeAddress(query: string, token: string): Promise<LngLat | null> {
  try {
    const url =
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json` +
      `?country=ng&limit=1&access_token=${encodeURIComponent(token)}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = await res.json();
    const center = json?.features?.[0]?.center;
    if (Array.isArray(center) && center.length === 2) {
      return [Number(center[0]), Number(center[1])];
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchRouteSummary(
  origin: LngLat,
  dest: LngLat,
  token: string
): Promise<{ coords: LngLat[]; distanceKm: number; durationMin: number } | null> {
  try {
    const url =
      `https://api.mapbox.com/directions/v5/mapbox/driving/` +
      `${origin[0]},${origin[1]};${dest[0]},${dest[1]}` +
      `?geometries=geojson&overview=simplified&access_token=${encodeURIComponent(token)}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = await res.json();
    const route = json?.routes?.[0];
    const coords = route?.geometry?.coordinates;
    if (!route || !Array.isArray(coords) || coords.length === 0) return null;
    return {
      coords: coords.slice(0, 80) as LngLat[],
      distanceKm: Number(route.distance || 0) / 1000,
      durationMin: Math.max(1, Math.round(Number(route.duration || 0) / 60)),
    };
  } catch {
    return null;
  }
}

export default function OrderLiveMapScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const theme = useTheme();
  const accessToken = useAuthStore((state) => state.accessToken);
  const order = useOrderStore((state) => (id ? state.getOrderById(id) : undefined));

  const [tracking, setTracking] = useState<OrderTrackingInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [fitMode, setFitMode] = useState<'route' | 'rider'>('route');
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const [error, setError] = useState<string | null>(null);
  const [dropoffCoords, setDropoffCoords] = useState<LngLat | null>(null);
  const [routeInfo, setRouteInfo] = useState<{
    coords: LngLat[];
    distanceKm: number;
    durationMin: number;
  } | null>(null);

  // Local drag pan for touchable map feel (no extra native deps required)
  const pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 4 || Math.abs(g.dy) > 4,
        onPanResponderGrant: () => {
          pan.extractOffset();
        },
        onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], {
          useNativeDriver: false,
        }),
        onPanResponderRelease: () => {
          pan.flattenOffset();
        },
      }),
    [pan]
  );

  const recenter = useCallback(() => {
    Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
  }, [pan]);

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

  // Geocode customer delivery address once
  useEffect(() => {
    if (!mapboxToken || !order?.deliveryAddress) return;
    const addr = order.deliveryAddress;
    const query = [addr.streetAddress, addr.cityOrLGA, addr.state, 'Nigeria']
      .filter(Boolean)
      .join(', ');
    if (!query) return;

    let active = true;
    void geocodeAddress(query, mapboxToken).then((coords) => {
      if (active && coords) setDropoffCoords(coords);
    });
    return () => {
      active = false;
    };
  }, [mapboxToken, order?.deliveryAddress]);

  const rider = tracking?.rider ?? null;
  const delivery = tracking?.delivery ?? null;
  const hasCoords =
    typeof rider?.currentLat === 'number' && typeof rider?.currentLng === 'number';
  const riderCoords: LngLat | null = hasCoords
    ? [rider!.currentLng as number, rider!.currentLat as number]
    : null;

  const isPrePickup =
    delivery?.status === 'assigned' || delivery?.status === 'accepted';
  const targetCoords: LngLat | null = isPrePickup
    ? IKEJA_HUB_COORDS
    : dropoffCoords;
  const targetLabel = isPrePickup
    ? 'Heading to Ikeja Hub (pickup)'
    : dropoffCoords
      ? 'Heading to your address'
      : 'En route to your address';

  // Fetch route line & ETA between rider and active destination
  useEffect(() => {
    if (!mapboxToken || !riderCoords || !targetCoords) {
      setRouteInfo(null);
      return;
    }
    let active = true;
    void fetchRouteSummary(riderCoords, targetCoords, mapboxToken).then((summary) => {
      if (active) setRouteInfo(summary);
    });
    return () => {
      active = false;
    };
  }, [
    mapboxToken,
    riderCoords?.[0],
    riderCoords?.[1],
    targetCoords?.[0],
    targetCoords?.[1],
  ]);

  const mapUrl = useMemo(() => {
    if (!mapboxToken || !riderCoords) return null;

    const overlays: string[] = [];

    if (routeInfo?.coords && routeInfo.coords.length >= 2) {
      const geojson = {
        type: 'Feature',
        properties: {
          stroke: '#94C83D',
          'stroke-width': 4,
          'stroke-opacity': 0.9,
        },
        geometry: {
          type: 'LineString',
          coordinates: routeInfo.coords,
        },
      };
      overlays.push(`geojson(${encodeURIComponent(JSON.stringify(geojson))})`);
    }

    if (targetCoords) {
      const icon = isPrePickup ? 'warehouse' : 'home';
      overlays.push(`pin-l-${icon}+141414(${targetCoords[0]},${targetCoords[1]})`);
    }

    overlays.push(`pin-l-bicycle+94C83D(${riderCoords[0]},${riderCoords[1]})`);

    const viewport =
      fitMode === 'route' && targetCoords
        ? 'auto'
        : `${riderCoords[0]},${riderCoords[1]},${zoom},0`;

    return (
      `https://api.mapbox.com/styles/v1/mapbox/streets-v12/static/` +
      `${overlays.join(',')}/${viewport}/800x1000@2x` +
      `?padding=90,60,90,60&access_token=${encodeURIComponent(mapboxToken)}`
    );
  }, [mapboxToken, riderCoords, targetCoords, routeInfo, isPrePickup, fitMode, zoom]);

  const currentStepIdx = delivery?.status ? (STATUS_TO_INDEX[delivery.status] ?? 0) : -1;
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
            Order {id} • {targetLabel}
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
            <Animated.View
              style={[
                styles.panWrap,
                { transform: pan.getTranslateTransform() },
              ]}
              {...panResponder.panHandlers}
            >
              <Image source={{ uri: mapUrl }} style={styles.fullMap} resizeMode="cover" />
            </Animated.View>

            {/* Status & ETA Pill */}
            <View style={styles.topOverlay}>
              <View style={styles.liveBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.liveBadgeText}>
                  {delivery?.status ? delivery.status.replace('_', ' ').toUpperCase() : 'LIVE GPS'}
                </Text>
              </View>
              {routeInfo ? (
                <View style={styles.etaBadge}>
                  <Text style={styles.etaBadgeText}>
                    {routeInfo.distanceKm.toFixed(1)} km • ~{routeInfo.durationMin} min
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Map Legend */}
            <View style={styles.legend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#94C83D' }]} />
                <Text style={styles.legendText}>Rider</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#141414', borderWidth: 1, borderColor: '#FFFFFF' }]} />
                <Text style={styles.legendText}>
                  {isPrePickup ? 'Ikeja Hub' : 'Drop-off'}
                </Text>
              </View>
            </View>

            {/* Controls: Fit Route / Zoom / Recenter */}
            <View style={styles.zoomControls}>
              <Pressable
                style={[styles.zoomBtn, fitMode === 'route' && styles.zoomBtnActive]}
                onPress={() => {
                  setFitMode('route');
                  recenter();
                }}
                accessibilityLabel="Fit full route"
              >
                <Ionicons
                  name="git-compare-outline"
                  size={18}
                  color={fitMode === 'route' ? '#141414' : '#FFFFFF'}
                />
              </Pressable>
              <Pressable
                style={[styles.zoomBtn, fitMode === 'rider' && zoom >= MAX_ZOOM && styles.btnDim]}
                disabled={fitMode === 'rider' && zoom >= MAX_ZOOM}
                onPress={() => {
                  setFitMode('rider');
                  setZoom((z) => Math.min(MAX_ZOOM, z + 1));
                  recenter();
                }}
                accessibilityLabel="Zoom in on rider"
              >
                <Ionicons name="add" size={20} color="#FFFFFF" />
              </Pressable>
              <Pressable
                style={[styles.zoomBtn, fitMode === 'rider' && zoom <= MIN_ZOOM && styles.btnDim]}
                disabled={fitMode === 'rider' && zoom <= MIN_ZOOM}
                onPress={() => {
                  setFitMode('rider');
                  setZoom((z) => Math.max(MIN_ZOOM, z - 1));
                  recenter();
                }}
                accessibilityLabel="Zoom out from rider"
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

      {/* Read-Only Info & Delivery Progress Sheet */}
      <View style={[styles.infoCard, { backgroundColor: theme.surface, borderTopColor: theme.border }]}>
        {error ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={14} color={Palette.errorRed} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Delivery Progress Stepper */}
        <View style={styles.stepper}>
          {DELIVERY_STEPS.map((step, idx) => {
            const done = idx <= currentStepIdx;
            const isLast = idx === DELIVERY_STEPS.length - 1;
            return (
              <React.Fragment key={step.key}>
                <View style={styles.stepItem}>
                  <View
                    style={[
                      styles.stepDot,
                      done ? styles.stepDotDone : { backgroundColor: theme.border },
                    ]}
                  >
                    {done ? (
                      <Ionicons name="checkmark" size={10} color="#141414" />
                    ) : null}
                  </View>
                  <Text
                    style={[
                      styles.stepLabel,
                      { color: done ? theme.text : theme.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    {step.label}
                  </Text>
                </View>
                {!isLast ? (
                  <View
                    style={[
                      styles.stepLine,
                      { backgroundColor: idx < currentStepIdx ? '#94C83D' : theme.border },
                    ]}
                  />
                ) : null}
              </React.Fragment>
            );
          })}
        </View>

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
              {routeInfo ? ` • ${routeInfo.distanceKm.toFixed(1)} km away` : ''}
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
    overflow: 'hidden',
  },
  panWrap: {
    width: '120%',
    height: '120%',
    marginLeft: '-10%',
    marginTop: '-10%',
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
  topOverlay: {
    position: 'absolute',
    top: 14,
    left: 14,
    right: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  liveBadge: {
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
  etaBadge: {
    backgroundColor: '#94C83D',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full ?? 999,
  },
  etaBadgeText: { color: '#141414', fontSize: 11, fontWeight: '800' },
  legend: {
    position: 'absolute',
    bottom: 16,
    left: 14,
    backgroundColor: 'rgba(20,20,20,0.9)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: BorderRadius.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { color: '#FFFFFF', fontSize: 11, fontWeight: '600' },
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
  zoomBtnActive: {
    backgroundColor: '#94C83D',
    borderColor: '#94C83D',
  },
  infoCard: {
    padding: Spacing.lg,
    borderTopWidth: 1,
    gap: Spacing.sm,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  stepItem: {
    alignItems: 'center',
    width: 56,
    gap: 4,
  },
  stepDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotDone: {
    backgroundColor: '#94C83D',
  },
  stepLabel: {
    fontSize: 9,
    fontWeight: '700',
    textAlign: 'center',
  },
  stepLine: {
    flex: 1,
    height: 2,
    marginTop: 8,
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
    paddingTop: 2,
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
