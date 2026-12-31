import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Mapbox from '@rnmapbox/maps';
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
const MIN_ZOOM = 10;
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
      `?geometries=geojson&overview=full&access_token=${encodeURIComponent(token)}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = await res.json();
    const route = json?.routes?.[0];
    const coords = route?.geometry?.coordinates;
    if (!route || !Array.isArray(coords) || coords.length === 0) return null;
    return {
      coords: coords as LngLat[],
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
  const cameraRef = useRef<Mapbox.Camera>(null);

  const [tracking, setTracking] = useState<OrderTrackingInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const [error, setError] = useState<string | null>(null);
  const [dropoffCoords, setDropoffCoords] = useState<LngLat | null>(null);
  const [routeInfo, setRouteInfo] = useState<{
    coords: LngLat[];
    distanceKm: number;
    durationMin: number;
  } | null>(null);

  const mapboxToken = (
    process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN ||
    process.env.EXPO_PUBLIC_MAPBOX_TOKEN ||
    ''
  ).trim();

  useEffect(() => {
    if (mapboxToken) {
      Mapbox.setAccessToken(mapboxToken);
    }
  }, [mapboxToken]);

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
  const riderLat = typeof rider?.currentLat === 'number' ? rider.currentLat : null;
  const riderLng = typeof rider?.currentLng === 'number' ? rider.currentLng : null;
  const hasCoords = riderLat !== null && riderLng !== null;

  const riderCoords = useMemo<LngLat | null>(
    () => (hasCoords ? [riderLng, riderLat] : null),
    [hasCoords, riderLng, riderLat]
  );

  const isPrePickup =
    delivery?.status === 'assigned' || delivery?.status === 'accepted';
  const targetCoords: LngLat | null = isPrePickup ? IKEJA_HUB_COORDS : dropoffCoords;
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
  }, [mapboxToken, riderCoords, targetCoords]);

  const bounds = useMemo(() => {
    if (!riderCoords || !targetCoords) return null;
    return {
      ne: [
        Math.max(riderCoords[0], targetCoords[0]) + 0.008,
        Math.max(riderCoords[1], targetCoords[1]) + 0.008,
      ] as LngLat,
      sw: [
        Math.min(riderCoords[0], targetCoords[0]) - 0.008,
        Math.min(riderCoords[1], targetCoords[1]) - 0.008,
      ] as LngLat,
    };
  }, [riderCoords, targetCoords]);

  const routeGeoJson = useMemo(() => {
    if (!routeInfo?.coords || routeInfo.coords.length < 2) return null;
    return {
      type: 'Feature' as const,
      properties: {},
      geometry: {
        type: 'LineString' as const,
        coordinates: routeInfo.coords,
      },
    };
  }, [routeInfo]);

  const fitToRoute = useCallback(() => {
    if (bounds && cameraRef.current) {
      cameraRef.current.fitBounds(bounds.ne, bounds.sw, [80, 56, 80, 56], 500);
    } else if (riderCoords && cameraRef.current) {
      cameraRef.current.setCamera({
        centerCoordinate: riderCoords,
        zoomLevel: DEFAULT_ZOOM,
        animationDuration: 500,
      });
    }
  }, [bounds, riderCoords]);

  const focusOnRider = useCallback(() => {
    if (!riderCoords || !cameraRef.current) return;
    cameraRef.current.setCamera({
      centerCoordinate: riderCoords,
      zoomLevel: 16,
      animationDuration: 500,
    });
    setZoom(16);
  }, [riderCoords]);

  const handleZoom = useCallback(
    (delta: number) => {
      const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom + delta));
      setZoom(next);
      cameraRef.current?.zoomTo(next, 250);
    },
    [zoom]
  );

  const currentStepIdx = delivery?.status ? (STATUS_TO_INDEX[delivery.status] ?? 0) : -1;
  const formattedUpdated = lastUpdated
    ? lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : null;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor={Palette.brandNavy} />

      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={styles.headerBtn}
          accessibilityLabel="Back to order"
        >
          <Ionicons name="arrow-back" size={20} color={Palette.white} />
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
            <ActivityIndicator size="small" color={Palette.actionOrange} />
          ) : (
            <Ionicons name="refresh" size={18} color={Palette.actionOrange} />
          )}
        </Pressable>
      </View>

      {/* Interactive Native Mapbox Viewport */}
      <View style={styles.mapContainer}>
        {loading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={Palette.actionOrange} />
            <Text style={styles.stateText}>Loading live rider location...</Text>
          </View>
        ) : mapboxToken && riderCoords ? (
          <>
            <Mapbox.MapView
              style={styles.fullMap}
              styleURL={Mapbox.StyleURL.Street}
              compassEnabled
              scaleBarEnabled={false}
              rotateEnabled
              pitchEnabled
              zoomEnabled
              scrollEnabled
            >
              {bounds ? (
                <Mapbox.Camera
                  ref={cameraRef}
                  defaultSettings={{
                    bounds: {
                      ne: bounds.ne,
                      sw: bounds.sw,
                      paddingTop: 80,
                      paddingBottom: 80,
                      paddingLeft: 56,
                      paddingRight: 56,
                    },
                  }}
                />
              ) : (
                <Mapbox.Camera
                  ref={cameraRef}
                  defaultSettings={{
                    centerCoordinate: riderCoords,
                    zoomLevel: DEFAULT_ZOOM,
                  }}
                />
              )}

              {routeGeoJson ? (
                <Mapbox.ShapeSource id="order-live-route" shape={routeGeoJson}>
                  <Mapbox.LineLayer
                    id="order-live-route-line"
                    style={{
                      lineColor: Palette.actionOrange,
                      lineWidth: 5,
                      lineCap: 'round',
                      lineJoin: 'round',
                    }}
                  />
                </Mapbox.ShapeSource>
              ) : null}

              {targetCoords ? (
                <Mapbox.PointAnnotation id="destination-pin" coordinate={targetCoords}>
                  <View style={styles.destMarker}>
                    <Ionicons
                      name={isPrePickup ? 'storefront' : 'home'}
                      size={16}
                      color={Palette.white}
                    />
                  </View>
                </Mapbox.PointAnnotation>
              ) : null}

              <Mapbox.PointAnnotation id="rider-pin" coordinate={riderCoords}>
                <View style={styles.riderMarker}>
                  <Ionicons name="bicycle" size={16} color={Palette.brandNavy} />
                </View>
              </Mapbox.PointAnnotation>
            </Mapbox.MapView>

            {/* Status & ETA Pills */}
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
                <View style={[styles.legendDot, { backgroundColor: Palette.actionOrange }]} />
                <Text style={styles.legendText}>Rider</Text>
              </View>
              <View style={styles.legendItem}>
                <View
                  style={[
                    styles.legendDot,
                    { backgroundColor: Palette.brandNavy, borderWidth: 1, borderColor: Palette.white },
                  ]}
                />
                <Text style={styles.legendText}>{isPrePickup ? 'Ikeja Hub' : 'Drop-off'}</Text>
              </View>
            </View>

            {/* Interactive Controls */}
            <View style={styles.zoomControls}>
              <Pressable
                style={styles.zoomBtn}
                onPress={fitToRoute}
                accessibilityLabel="Fit full route"
              >
                <Ionicons name="git-compare-outline" size={18} color={Palette.actionOrange} />
              </Pressable>
              <Pressable
                style={styles.zoomBtn}
                onPress={focusOnRider}
                accessibilityLabel="Focus on rider"
              >
                <Ionicons name="locate" size={18} color={Palette.white} />
              </Pressable>
              <Pressable
                style={[styles.zoomBtn, zoom >= MAX_ZOOM && styles.btnDim]}
                disabled={zoom >= MAX_ZOOM}
                onPress={() => handleZoom(1)}
                accessibilityLabel="Zoom in"
              >
                <Ionicons name="add" size={20} color={Palette.white} />
              </Pressable>
              <Pressable
                style={[styles.zoomBtn, zoom <= MIN_ZOOM && styles.btnDim]}
                disabled={zoom <= MIN_ZOOM}
                onPress={() => handleZoom(-1)}
                accessibilityLabel="Zoom out"
              >
                <Ionicons name="remove" size={20} color={Palette.white} />
              </Pressable>
            </View>
          </>
        ) : (
          <View style={styles.centerState}>
            <Ionicons name="location-outline" size={44} color={Palette.actionOrange} />
            <Text style={styles.stateTitle}>
              {hasCoords ? 'Mapbox token missing' : 'Waiting for rider GPS'}
            </Text>
            <Text style={styles.stateText}>
              {hasCoords
                ? `Coordinates: ${riderLat.toFixed(5)}, ${riderLng.toFixed(5)}`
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
                    {done ? <Ionicons name="checkmark" size={10} color={Palette.brandNavy} /> : null}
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
                      { backgroundColor: idx < currentStepIdx ? Palette.actionOrange : theme.border },
                    ]}
                  />
                ) : null}
              </React.Fragment>
            );
          })}
        </View>

        <View style={styles.riderRow}>
          <View style={styles.avatar}>
            <Ionicons name="bicycle" size={22} color={Palette.actionOrange} />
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
              {hasCoords ? `${riderLat.toFixed(4)}, ${riderLng.toFixed(4)}` : 'No GPS yet'}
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
    backgroundColor: Palette.brandNavy,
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
  headerTitle: { color: Palette.white, fontSize: 16, fontWeight: '800' },
  headerSub: { color: Palette.secondaryTextDark, fontSize: 11, marginTop: 1 },
  mapContainer: {
    flex: 1,
    backgroundColor: Palette.brandNavy,
    position: 'relative',
    overflow: 'hidden',
  },
  fullMap: { flex: 1 },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: 10,
  },
  stateTitle: { color: Palette.white, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  stateText: { color: Palette.secondaryTextDark, fontSize: 13, textAlign: 'center', lineHeight: 18 },
  riderMarker: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Palette.actionOrange,
    borderWidth: 2.5,
    borderColor: Palette.brandNavy,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Palette.black,
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  destMarker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Palette.brandNavy,
    borderWidth: 2,
    borderColor: Palette.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Palette.black,
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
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
    backgroundColor: Palette.brandNavy,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full ?? 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Palette.actionOrange },
  liveBadgeText: { color: Palette.actionOrange, fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  etaBadge: {
    backgroundColor: Palette.actionOrange,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full ?? 999,
  },
  etaBadgeText: { color: Palette.brandNavy, fontSize: 11, fontWeight: '800' },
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
  legendText: { color: Palette.white, fontSize: 11, fontWeight: '600' },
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
    backgroundColor: Palette.brandNavy,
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
    backgroundColor: Palette.actionOrange,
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
    backgroundColor: Palette.brandNavy,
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
    backgroundColor: Palette.brandNavy,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pinLabel: { color: Palette.actionOrange, fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  pinValue: { color: Palette.white, fontSize: 18, fontWeight: '900', letterSpacing: 4 },
});
