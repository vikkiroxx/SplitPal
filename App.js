import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/AppNavigator';
import { AuthProvider } from './src/context/AuthContext';
import { initDatabase } from './src/database/db';

import { ThemeProvider } from './src/context/ThemeContext';

import ChangelogModal from './src/components/ChangelogModal';

export default function App() {
  useEffect(() => {
    initDatabase();
  }, []);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ThemeProvider>
          <AppNavigator />
          <ChangelogModal />
        </ThemeProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
