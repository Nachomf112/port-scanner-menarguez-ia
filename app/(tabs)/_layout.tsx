import { Tabs } from 'expo-router';
import { colors } from '@/constants/theme';
import { Scan, Globe, Shield, History } from 'lucide-react-native';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Port Scanner',
          tabBarIcon: ({ size, color }) => <Scan size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="fuzzer"
        options={{
          title: 'Web Fuzzer',
          tabBarIcon: ({ size, color }) => <Globe size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="vuln-scanner"
        options={{
          title: 'Vuln Scanner',
          tabBarIcon: ({ size, color }) => <Shield size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'History',
          tabBarIcon: ({ size, color }) => (
            <History size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
