import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { VisitProvider } from './context/VisitContext';
import TodayScreen from './screens/TodayScreen';
import LogVisitScreen from './screens/LogVisitScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <SafeAreaProvider>
      <VisitProvider>
        <StatusBar barStyle="dark-content" />
        <NavigationContainer>
          <Stack.Navigator
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: '#F6F7F2' },
            }}
          >
            <Stack.Screen name="Today" component={TodayScreen} />
            <Stack.Screen name="LogVisit" component={LogVisitScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </VisitProvider>
    </SafeAreaProvider>
  );
}
