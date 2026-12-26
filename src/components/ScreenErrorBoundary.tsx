import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FONTS } from '@/theme/typography';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/**
 * Prevents any unexpected runtime error in a tab from crashing the entire app.
 * Displays the exact error message with a clean one-tap retry.
 */
export class ScreenErrorBoundary extends React.Component<
  { children: React.ReactNode; title?: string },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering error.',
    };
  }

  componentDidCatch(error: Error) {
    console.warn(`[ScreenErrorBoundary:${this.props.title ?? 'screen'}]`, error);
  }

  handleRetry = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <View style={styles.card}>
            <Text style={styles.title}>
              {this.props.title ? `${this.props.title} hit an issue` : 'Something went wrong'}
            </Text>
            <Text style={styles.msg}>{this.state.message}</Text>
            <Pressable onPress={this.handleRetry} style={styles.btn}>
              <Text style={styles.btnTxt}>Try again</Text>
            </Pressable>
          </View>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F2F5FA',
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.1)',
    gap: 10,
  },
  title: {
    fontSize: 18,
    fontFamily: FONTS.display,
    color: '#101622',
  },
  msg: {
    fontSize: 13,
    fontFamily: FONTS.regular,
    color: '#526071',
    lineHeight: 19,
  },
  btn: {
    marginTop: 6,
    backgroundColor: '#007AFF',
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnTxt: {
    fontSize: 13.5,
    fontFamily: FONTS.semibold,
    color: '#FFFFFF',
  },
});
