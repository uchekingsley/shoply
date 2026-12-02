import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { AppButton } from '@/components/ui';

export interface ProductPurchaseFooterProps {
  isAvailable: boolean;
  onAddToCart: () => void;
  onBuyNow: () => void;
}

export function ProductPurchaseFooter({
  isAvailable,
  onAddToCart,
  onBuyNow,
}: ProductPurchaseFooterProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.footer,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          bottom: Math.max(insets.bottom, 12),
        },
      ]}
    >
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <AppButton
            title="Add to Cart"
            variant="secondary"
            fullWidth
            onPress={onAddToCart}
            disabled={!isAvailable}
          />
        </View>
        <View style={{ flex: 1.2 }}>
          <AppButton
            title="Buy Now"
            variant="primary"
            fullWidth
            onPress={onBuyNow}
            disabled={!isAvailable}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    position: 'absolute',
    bottom: 12,
    left: 16,
    right: 16,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderRadius: 28,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 10,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
});
