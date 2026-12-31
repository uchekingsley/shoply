import React, { useState } from 'react';
import {
  Alert,
  Image,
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
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  BorderRadius,
  Palette,
  Spacing,
  Typography,
} from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuthStore } from '@/store/auth-store';
import { useOrderStore } from '@/store/order-store';
import { orderApi } from '@/services/api';
import { AppButton } from '@/components/ui';

const RETURN_REASONS = [
  'Damaged / Spoilt',
  'Wrong Item',
  'Missing Item',
  'Quality Issue',
  'Other',
] as const;

interface SelectedPhoto {
  uri: string;
  mimeType: string;
}

export default function OrderReturnScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const theme = useTheme();
  const accessToken = useAuthStore((state) => state.accessToken);
  const prependOrder = useOrderStore((state) => state.prependOrder);

  const [reason, setReason] = useState<string>(RETURN_REASONS[0]);
  const [note, setNote] = useState('');
  const [photos, setPhotos] = useState<SelectedPhoto[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const pickPhoto = async () => {
    if (photos.length >= 3) {
      Alert.alert('Limit Reached', 'You can attach up to 3 photos.');
      return;
    }
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        'Permission Needed',
        'Please allow photo library access to attach evidence photos.'
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.75,
    });
    if (result.canceled || !result.assets?.length) return;
    const asset = result.assets[0];
    setPhotos((prev) => [
      ...prev,
      {
        uri: asset.uri,
        mimeType: asset.mimeType || 'image/jpeg',
      },
    ]);
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== index));
  };

  const uploadSinglePhoto = async (photo: SelectedPhoto): Promise<string> => {
    if (!accessToken || !id) {
      throw new Error('Sign in required to upload photos.');
    }
    const contentType = ['image/jpeg', 'image/png', 'image/webp'].includes(photo.mimeType)
      ? photo.mimeType
      : 'image/jpeg';
    const signed = await orderApi.getReturnUploadUrl(accessToken, id, contentType);
    const localResp = await fetch(photo.uri);
    const blob = await localResp.blob();
    const uploadResp = await fetch(signed.uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      body: blob,
    });
    if (!uploadResp.ok) {
      throw new Error('Failed to upload evidence photo. Please try again.');
    }
    return signed.path;
  };

  const handleSubmit = async () => {
    if (submitting || !id) return;
    if (!accessToken) {
      Alert.alert('Sign In Required', 'Please sign in to submit a return request.');
      return;
    }
    if (!reason.trim()) {
      Alert.alert('Select Reason', 'Please choose a reason for your return request.');
      return;
    }

    setSubmitting(true);
    try {
      const uploadedPaths: string[] = [];
      for (const photo of photos) {
        const path = await uploadSinglePhoto(photo);
        uploadedPaths.push(path);
      }
      const res = await orderApi.requestReturn(accessToken, id, {
        reason,
        note: note.trim() || undefined,
        photoPaths: uploadedPaths,
      });
      prependOrder(res.order);
      Alert.alert(
        'Return Requested',
        'Your return request has been sent to our team. We will review it and follow up shortly.',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (err) {
      Alert.alert(
        'Unable to Submit',
        err instanceof Error ? err.message : 'Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <StatusBar
        barStyle={theme.background === Palette.white ? 'dark-content' : 'light-content'}
        backgroundColor={theme.background}
      />

      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={styles.headerBack}
        >
          <Ionicons name="arrow-back" size={22} color={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Request Return</Text>
        <View style={styles.headerBack} />
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Order {id} — Tell us what went wrong so we can arrange a replacement, pickup, or refund.
        </Text>

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Reason</Text>
          <View style={styles.chipWrap}>
            {RETURN_REASONS.map((item) => {
              const selected = reason === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => setReason(item)}
                  style={[
                    styles.chip,
                    {
                      borderColor: selected ? Palette.actionOrange : theme.border,
                      backgroundColor: selected ? Palette.actionOrange : theme.backgroundSecondary,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '600',
                      color: selected ? Palette.white : theme.text,
                    }}
                  >
                    {item}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Details (Optional)</Text>
          <TextInput
            style={[
              styles.input,
              {
                color: theme.text,
                borderColor: theme.border,
                backgroundColor: theme.backgroundSecondary,
              },
            ]}
            value={note}
            onChangeText={setNote}
            multiline
            numberOfLines={4}
            maxLength={1000}
            placeholder="Describe the spoilt, damaged, or wrong item..."
            placeholderTextColor={theme.textSecondary}
            textAlignVertical="top"
          />
        </View>

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.photoHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Photo Evidence ({photos.length}/3)
            </Text>
            <Pressable
              onPress={() => void pickPhoto()}
              disabled={submitting || photos.length >= 3}
              style={[
                styles.addPhotoBtn,
                { borderColor: theme.border, opacity: photos.length >= 3 ? 0.5 : 1 },
              ]}
            >
              <Ionicons name="camera-outline" size={16} color={theme.text} />
              <Text style={[styles.addPhotoText, { color: theme.text }]}>Add Photo</Text>
            </Pressable>
          </View>

          {photos.length > 0 ? (
            <View style={styles.photoGrid}>
              {photos.map((photo, idx) => (
                <View key={`${photo.uri}-${idx}`} style={styles.photoWrap}>
                  <Image source={{ uri: photo.uri }} style={styles.photoThumb} />
                  <Pressable
                    onPress={() => removePhoto(idx)}
                    style={styles.removeBadge}
                    accessibilityLabel="Remove photo"
                  >
                    <Ionicons name="close" size={14} color={Palette.white} />
                  </Pressable>
                </View>
              ))}
            </View>
          ) : (
            <Text style={{ fontSize: 12, color: theme.textSecondary }}>
              Attach clear photos of the package or item to speed up review.
            </Text>
          )}
        </View>

        <AppButton
          title={submitting ? 'Submitting...' : 'Submit Return Request'}
          variant="primary"
          loading={submitting}
          disabled={submitting}
          onPress={() => void handleSubmit()}
        />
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
  content: {
    padding: Spacing.lg,
    gap: Spacing.lg,
    paddingBottom: Spacing.xxxl * 2,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
  },
  card: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.md,
  },
  sectionTitle: {
    ...Typography.productName,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  input: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    minHeight: 100,
    fontSize: 14,
  },
  photoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addPhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  addPhotoText: {
    fontSize: 12,
    fontWeight: '600',
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  photoWrap: {
    position: 'relative',
  },
  photoThumb: {
    width: 84,
    height: 84,
    borderRadius: BorderRadius.md,
  },
  removeBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Palette.brandNavy,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
