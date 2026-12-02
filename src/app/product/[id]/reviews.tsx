import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { BorderRadius, Palette, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuthStore } from '@/store/auth-store';
import { useCatalogStore } from '@/store/catalog-store';
import { ApiError, reviewApi } from '@/services/api';
import { AppButton, StatusBadge } from '@/components/ui';

export default function ProductReviewsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const theme = useTheme();

  const accessToken = useAuthStore((state) => state.accessToken);
  const products = useCatalogStore((state) => state.products);
  const product = products.find((p) => p.id === id || p.slug === id);

  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadReviews = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await reviewApi.list(id);
      setReviews(res.reviews ?? []);
    } catch {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, [id]);

  const handleSubmit = async () => {
    if (!accessToken) {
      Alert.alert('Sign In Required', 'Please sign in to submit a verified review.');
      return;
    }
    if (comment.trim().length < 5) {
      Alert.alert('Too Short', 'Please write at least 5 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await reviewApi.create(accessToken, id!, {
        rating,
        comment: comment.trim(),
      });
      setReviews((prev) => [res.review, ...prev]);
      setComment('');
      Alert.alert('Thank You!', 'Your verified review has been published.');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Could not submit review.';
      Alert.alert('Review Not Allowed', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : (product?.rating ?? 4.8).toFixed(1);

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
        <Text style={[styles.headerTitle, { color: theme.text }]}>Verified Reviews</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Rating Summary */}
        <View
          style={[
            styles.summaryCard,
            { backgroundColor: theme.backgroundSecondary, borderColor: theme.border },
          ]}
        >
          <View style={styles.avgCol}>
            <Text style={[styles.avgNum, { color: theme.text }]}>{avgRating}</Text>
            <Text style={styles.starsText}>★★★★★</Text>
            <Text style={[styles.countText, { color: theme.textSecondary }]}>
              {reviews.length} review{reviews.length === 1 ? '' : 's'}
            </Text>
          </View>
          <View style={styles.ruleCol}>
            <StatusBadge label="Verified Buyers Only" variant="success" size="sm" />
            <Text style={[styles.ruleText, { color: theme.textSecondary }]}>
              Per Shoply PRD Rule 8, only customers who purchased this item can leave a review.
            </Text>
          </View>
        </View>

        {/* Write a Review */}
        <View
          style={[
            styles.formCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Write a Review</Text>
          <View style={styles.starPicker}>
            {[1, 2, 3, 4, 5].map((s) => (
              <Pressable key={s} onPress={() => setRating(s)}>
                <Ionicons
                  name={s <= rating ? 'star' : 'star-outline'}
                  size={28}
                  color={s <= rating ? Palette.actionOrange : theme.textSecondary}
                />
              </Pressable>
            ))}
          </View>
          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder="Share your experience with this product..."
            placeholderTextColor={theme.textSecondary}
            multiline
            numberOfLines={3}
            style={[
              styles.textArea,
              {
                backgroundColor: theme.backgroundSecondary,
                borderColor: theme.border,
                color: theme.text,
              },
            ]}
          />
          <AppButton
            title="Submit Review"
            variant="primary"
            size="standard"
            loading={submitting}
            onPress={handleSubmit}
          />
        </View>

        {/* Reviews List */}
        {loading ? (
          <ActivityIndicator color={Palette.actionOrange} style={{ marginTop: 20 }} />
        ) : reviews.length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
            No reviews yet. Be the first verified buyer to review!
          </Text>
        ) : (
          reviews.map((rev) => (
            <View
              key={rev.id}
              style={[
                styles.reviewCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <View style={styles.reviewHeader}>
                <Text style={[styles.reviewerName, { color: theme.text }]}>
                  {rev.userName}
                </Text>
                <Text style={[styles.reviewDate, { color: theme.textSecondary }]}>
                  {new Date(rev.createdAt).toLocaleDateString('en-NG')}
                </Text>
              </View>
              <Text style={styles.reviewStars}>
                {'★'.repeat(rev.rating)}
                {'☆'.repeat(5 - rev.rating)} • Verified Purchase
              </Text>
              <Text style={[styles.reviewBody, { color: theme.text }]}>{rev.comment}</Text>
            </View>
          ))
        )}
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
  content: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxxl },
  summaryCard: {
    flexDirection: 'row',
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.lg,
    alignItems: 'center',
  },
  avgCol: { alignItems: 'center', gap: 2 },
  avgNum: { fontSize: 32, fontWeight: '800' },
  starsText: { color: Palette.actionOrange, fontSize: 13 },
  countText: { ...Typography.supporting },
  ruleCol: { flex: 1, gap: Spacing.xs },
  ruleText: { ...Typography.supporting },
  formCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  sectionTitle: { ...Typography.productName },
  starPicker: { flexDirection: 'row', gap: Spacing.xs },
  textArea: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    minHeight: 80,
    textAlignVertical: 'top',
    ...Typography.bodySmall,
  },
  emptyText: { ...Typography.bodySmall, textAlign: 'center', marginTop: Spacing.lg },
  reviewCard: {
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: 4,
  },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  reviewerName: { ...Typography.bodySmall, fontWeight: '700' },
  reviewDate: { ...Typography.supporting },
  reviewStars: { fontSize: 12, color: Palette.actionOrange, fontWeight: '600' },
  reviewBody: { ...Typography.bodySmall, marginTop: 4 },
});

