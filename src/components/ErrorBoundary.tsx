import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { captureError } from '@/services/sentry';
import { AppColors } from '@/constants/theme';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    captureError(error, { componentStack: info.componentStack });
    if (__DEV__) {
      console.error('ErrorBoundary caught error:', error, info);
    }
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView style={styles.safe}>
          <View style={styles.card}>
            <Text style={styles.title}>Something went wrong</Text>
            <Text style={styles.subtitle}>
              {this.state.message || 'Please tap below to try loading the screen again.'}
            </Text>
            <Pressable style={styles.button} onPress={this.handleReset}>
              <Text style={styles.buttonText}>Try Again</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: AppColors.lightGrey,
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: AppColors.white,
    borderRadius: 16,
    padding: 24,
    gap: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: AppColors.borderGreyLight,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: AppColors.primaryTextLight,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: AppColors.secondaryTextLight,
    textAlign: 'center',
    lineHeight: 20,
  },
  button: {
    marginTop: 8,
    backgroundColor: AppColors.actionOrange,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  buttonText: {
    color: AppColors.white,
    fontSize: 14,
    fontWeight: '700',
  },
});
