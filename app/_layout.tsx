import { Stack } from 'expo-router';

import { CarritoProvider } from '../src/context/CarritoContext';

export default function RootLayout() {
  
  return (
    <CarritoProvider>
    <Stack
      screenOptions={{
        headerShown: false
      }}
    />
    </CarritoProvider>
  );

}