import React from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Palette, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { OrderTrackingInfo } from '@/types';

interface LiveRiderTrackingCardProps {
  tracking: OrderTrackingInfo | null;
  onOpenFullMap?: () => void;
}

export function LiveRiderTrackingCard({
  tracking,
  onOpenFullMap,
}: LiveRiderTrackingCardProps) {
  const theme = useTheme();
  const mapboxToken = (
    process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN ||
    process.env.EXPO_PUBLIC_MAPBOX_TOKEN ||
    ''
  ).trim();

  if (!tracking?.delivery || !tracking?.rider) {
    return null;
  }

  const { delivery, rider } = tracking;
  const hasCoords =
    typeof rider.currentLat === 'number' && typeof rider.currentLng === 'number';

  const mapUrl =
    hasCoords && mapboxToken
      ? `https://api.mapbox.com/styles/v1/mapbox/streets-v12/static/` +
        `pin-l-bicycle+94C83D(${rider.currentLng},${rider.currentLat})/` +
        `${rider.currentLng},${rider.currentLat},14,0/640x280@2x?access_token=${encodeURIComponent(
          mapboxToken
        )}`
      : null;

  const handleCallRider = () => {
    if (!rider.phoneNumber) return;
    void Linking.openURL(`tel:${rider.phoneNumber}`);
  };

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      {delivery.deliveryPin ? (
        <View style={styles.pinBox}>
          <View>
            <Text style={styles.pinLabel}>DELIVERY VERIFICATION PIN</Text>
            <Text style={styles.pinHint}>Share this 4-digit PIN only upon package handover</Text>
          </View>
          <Text style={styles.pinCode}>{delivery.deliveryPin}</Text>
        </View>
      ) : null}

      <View style={styles.riderRow}>
        <View style={styles.avatar}>
          <Ionicons name="bicycle" size={20} color={Palette.actionOrange} />
        </View>
        <View style={styles.riderInfo}>
          <Text style={[styles.riderName, { color: theme.text }]}>{rider.fullName}</Text>
          <Text style={[styles.riderMeta, { color: theme.textSecondary }]}>
            {rider.vehicleType} {rider.plateNumber ? `• ${rider.plateNumber}` : ''} •{' '}
            {delivery.status.replace('_', ' ')}
          </Text>
        </View>
        {rider.phoneNumber ? (
          <Pressable style={styles.callBtn} onPress={handleCallRider}>
            <Ionicons name="call" size={16} color={Palette.brandNavy} />
            <Text style={styles.callText}>Call</Text>
          </Pressable>
        ) : null}
      </View>

      {typeof delivery.stopsAhead === 'number' && delivery.stopsAhead > 0 ? (
        <View style={styles.stopsAheadBox}>
          <Ionicons name="navigate-outline" size={14} color={Palette.warningAmberText} />
          <Text style={styles.stopsAheadText}>
            Your rider is completing {delivery.stopsAhead} nearby{' '}
            {delivery.stopsAhead === 1 ? 'delivery' : 'deliveries'} before yours.
          </Text>
        </View>
      ) : null}

      {mapUrl ? (
        <Pressable
          style={styles.mapWrap}
          onPress={onOpenFullMap}
          disabled={!onOpenFullMap}
          accessibilityLabel="Open full live rider map"
        >
          <Image source={{ uri: mapUrl }} style={styles.mapImage} resizeMode="cover" />
          <View style={styles.mapBadge}>
            <Text style={styles.mapBadgeText}>LIVE RIDER GPS • MAPBOX</Text>
          </View>
          {onOpenFullMap ? (
            <View style={styles.expandBadge}>
              <Ionicons name="expand-outline" size={12} color={Palette.brandNavy} />
              <Text style={styles.expandBadgeText}>Full Map</Text>
            </View>
          ) : null}
        </Pressable>
      ) : hasCoords ? (
        <Pressable
          style={styles.telemetryBox}
          onPress={onOpenFullMap}
          disabled={!onOpenFullMap}
          accessibilityLabel="Open full live rider map"
        >
          <Ionicons name="location" size={16} color={Palette.actionOrange} />
          <Text style={[styles.telemetryText, { flex: 1 }]}>
            Live GPS: {rider.currentLat?.toFixed(4)}, {rider.currentLng?.toFixed(4)}
          </Text>
          {onOpenFullMap ? (
            <View style={styles.expandInline}>
              <Text style={styles.expandInlineText}>View Map</Text>
              <Ionicons name="chevron-forward" size={14} color={Palette.actionOrange} />
            </View>
          ) : null}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    gap: Spacing.md,
  },
  pinBox: {
    backgroundColor: Palette.brandNavy,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  pinLabel: {
    color: Palette.actionOrange,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  pinHint: {
    color: Palette.mutedGrayText,
    fontSize: 11,
    marginTop: 2,
    maxWidth: 190,
  },
  pinCode: {
    color: Palette.white,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 4,
  },
  riderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Palette.brandNavy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  riderInfo: { flex: 1 },
  riderName: { fontSize: 15, fontWeight: '700' },
  riderMeta: { fontSize: 12, textTransform: 'capitalize', marginTop: 2 },
  callBtn: {
    backgroundColor: Palette.actionOrange,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: BorderRadius.full ?? 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  callText: { color: Palette.brandNavy, fontSize: 12, fontWeight: '800' },
  mapWrap: {
    height: 160,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    position: 'relative',
  },
  mapImage: { width: '100%', height: '100%' },
  mapBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: Palette.brandNavy,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  mapBadgeText: { color: Palette.actionOrange, fontSize: 10, fontWeight: '800' },
  expandBadge: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: Palette.actionOrange,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  expandBadgeText: { color: Palette.brandNavy, fontSize: 10, fontWeight: '800' },
  telemetryBox: {
    backgroundColor: Palette.brandNavy,
    borderRadius: BorderRadius.md,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  telemetryText: { color: Palette.white, fontSize: 12, fontWeight: '600' },
  expandInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  expandInlineText: { color: Palette.actionOrange, fontSize: 11, fontWeight: '700' },
  stopsAheadBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Palette.warningAmberBg,
    borderColor: Palette.warningAmberBorder,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  stopsAheadText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Palette.warningAmberText,
  },
});

