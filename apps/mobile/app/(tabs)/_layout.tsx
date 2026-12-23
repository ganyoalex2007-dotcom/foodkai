import { Tabs } from 'expo-router';
import {
  Home,
  PlusCircle,
  FolderOpen,
  History,
  BarChart3,
  Settings,
  Ticket,
} from 'lucide-react-native';
import { COLORS } from '@/theme/colors';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.graphiteMuted,
        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopColor: COLORS.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
        },
        headerStyle: {
          backgroundColor: COLORS.white,
        },
        headerTintColor: COLORS.graphite,
        headerTitleStyle: {
          fontWeight: '700',
        },
        headerShadowVisible: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'ACCUEIL',
          tabBarIcon: ({ color, size }) => <Home color={color} size={size - 2} />,
        }}
      />
      <Tabs.Screen
        name="new-analysis"
        options={{
          title: 'NOUVELLE',
          headerTitle: 'NOUVELLE ANALYSE',
          tabBarIcon: ({ color, size }) => <PlusCircle color={color} size={size - 2} />,
        }}
      />
      <Tabs.Screen
        name="coupons"
        options={{
          title: 'COUPONS',
          headerTitle: 'COUPONS DU JOUR',
          tabBarIcon: ({ color, size }) => <Ticket color={color} size={size - 2} />,
        }}
      />
      <Tabs.Screen
        name="dossiers"
        options={{
          title: 'DOSSIERS',
          headerTitle: 'MES DOSSIERS',
          tabBarIcon: ({ color, size }) => <FolderOpen color={color} size={size - 2} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'HISTORIQUE',
          tabBarIcon: ({ color, size }) => <History color={color} size={size - 2} />,
        }}
      />
      <Tabs.Screen
        name="performance"
        options={{
          title: 'STATS',
          headerTitle: 'PERFORMANCES',
          tabBarIcon: ({ color, size }) => <BarChart3 color={color} size={size - 2} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'PARAMÈTRES',
          tabBarIcon: ({ color, size }) => <Settings color={color} size={size - 2} />,
        }}
      />
    </Tabs>
  );
}
