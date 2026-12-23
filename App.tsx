import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { RootNavigator } from './src/navigation/RootNavigator';
import { BrandLogo } from './src/components/BrandLogo';
import { COLORS } from './src/theme/theme';

const AppContent: React.FC = () => {
  const { isLoading, initError } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.splash}>
        <BrandLogo />
        <ActivityIndicator
          size="small"
          color={COLORS.gold}
          style={{ marginTop: 28 }}
        />
        <Text style={styles.loadingText}>Connecting to live cloud database...</Text>
      </View>
    );
  }

  if (initError) {
    return (
      <View style={styles.splash}>
        <BrandLogo />
        <Text style={styles.errorTitle}>Database Error</Text>
        <Text style={styles.errorText}>{initError}</Text>
      </View>
    );
  }

  return <RootNavigator />;
};

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    color: COLORS.textMuted,
    fontSize: 12.5,
    marginTop: 12,
    letterSpacing: 0.4,
  },
  errorTitle: {
    color: COLORS.danger,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 24,
  },
  errorText: {
    color: COLORS.textSecondary,
    fontSize: 13.5,
    textAlign: 'center',
    marginTop: 8,
  },
});
