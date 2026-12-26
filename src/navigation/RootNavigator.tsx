import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  AdminTabParamList,
  CustomerStackParamList,
  CustomerTabParamList,
} from '../types';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/theme';

// Customer Screens
import { HomeScreen } from '../screens/customer/HomeScreen';
import { BookingFlowScreen } from '../screens/customer/BookingFlowScreen';
import { BookingHistoryScreen } from '../screens/customer/BookingHistoryScreen';
import { BookingDetailScreen } from '../screens/customer/BookingDetailScreen';
import { ProfileScreen } from '../screens/customer/ProfileScreen';

// Auth Screens
import { CustomerAuthScreen } from '../screens/auth/CustomerAuthScreen';
import { AdminLoginScreen } from '../screens/auth/AdminLoginScreen';

// Admin Screens
import { AdminBookingsScreen } from '../screens/admin/AdminBookingsScreen';
import { AdminServicesScreen } from '../screens/admin/AdminServicesScreen';
import { AdminCustomersScreen } from '../screens/admin/AdminCustomersScreen';
import { AdminSettingsScreen } from '../screens/admin/AdminSettingsScreen';
import { AdminOrderAlertBar } from '../components/AdminOrderAlertBar';

const CustomerStack = createNativeStackNavigator<CustomerStackParamList>();
const CustomerTab = createBottomTabNavigator<CustomerTabParamList>();
const AdminTab = createBottomTabNavigator<AdminTabParamList>();

const DynamoNavTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: COLORS.gold,
    background: COLORS.bg,
    card: COLORS.bgElevated,
    text: COLORS.text,
    border: COLORS.border,
    notification: COLORS.gold,
  },
};

const CustomerTabs: React.FC = () => (
  <CustomerTab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: COLORS.goldLight,
      tabBarInactiveTintColor: COLORS.textMuted,
      tabBarStyle: styles.tabBar,
      tabBarLabelStyle: styles.tabLabel,
    }}
  >
    <CustomerTab.Screen
      name="Home"
      component={HomeScreen}
      options={{
        tabBarIcon: ({ color, focused }) => (
          <Ionicons name={focused ? 'home' : 'home-outline'} size={22} color={color} />
        ),
      }}
    />
    <CustomerTab.Screen
      name="Book"
      component={BookingFlowScreen}
      options={{
        tabBarLabel: 'Book Wash',
        tabBarIcon: ({ color, focused }) => (
          <View style={[styles.bookIconWrap, focused && styles.bookIconWrapActive]}>
            <MaterialCommunityIcons
              name="car-wash"
              size={22}
              color={focused ? COLORS.textOnGold : color}
            />
          </View>
        ),
      }}
    />
    <CustomerTab.Screen
      name="Bookings"
      component={BookingHistoryScreen}
      options={{
        tabBarIcon: ({ color, focused }) => (
          <Ionicons
            name={focused ? 'calendar' : 'calendar-outline'}
            size={22}
            color={color}
          />
        ),
      }}
    />
    <CustomerTab.Screen
      name="Profile"
      component={ProfileScreen}
      options={{
        tabBarIcon: ({ color, focused }) => (
          <Ionicons
            name={focused ? 'person' : 'person-outline'}
            size={22}
            color={color}
          />
        ),
      }}
    />
  </CustomerTab.Navigator>
);

const CustomerNavigator: React.FC = () => (
  <CustomerStack.Navigator
    screenOptions={{
      headerShown: false,
      contentStyle: { backgroundColor: COLORS.bg },
      animation: 'slide_from_right',
    }}
  >
    <CustomerStack.Screen name="CustomerTabs" component={CustomerTabs} />
    <CustomerStack.Screen name="BookingDetail" component={BookingDetailScreen} />
    <CustomerStack.Screen
      name="CustomerAuth"
      component={CustomerAuthScreen}
      options={{ animation: 'slide_from_bottom' }}
    />
    <CustomerStack.Screen
      name="AdminLogin"
      component={AdminLoginScreen}
      options={{ animation: 'fade_from_bottom' }}
    />
  </CustomerStack.Navigator>
);

const AdminNavigator: React.FC = () => (
  <View style={{ flex: 1 }}>
    <AdminOrderAlertBar />
    <AdminTab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.goldLight,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: styles.adminTabBar,
        tabBarLabelStyle: styles.tabLabel,
      }}
    >
      <AdminTab.Screen
        name="AdminBookings"
        component={AdminBookingsScreen}
        options={{
          tabBarLabel: 'Bookings',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'clipboard' : 'clipboard-outline'}
              size={22}
              color={color}
            />
          ),
        }}
      />
      <AdminTab.Screen
        name="AdminServices"
        component={AdminServicesScreen}
        options={{
          tabBarLabel: 'Pricing',
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'tag-multiple' : 'tag-multiple-outline'}
              size={22}
              color={color}
            />
          ),
        }}
      />
      <AdminTab.Screen
        name="AdminCustomers"
        component={AdminCustomersScreen}
        options={{
          tabBarLabel: 'Customers',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'people' : 'people-outline'}
              size={22}
              color={color}
            />
          ),
        }}
      />
      <AdminTab.Screen
        name="AdminSettings"
        component={AdminSettingsScreen}
        options={{
          tabBarLabel: 'System',
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'shield-crown' : 'shield-crown-outline'}
              size={22}
              color={color}
            />
          ),
        }}
      />
    </AdminTab.Navigator>
  </View>
);

function isAdminPortalRequested(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('portal') === 'admin';
  } catch {
    return false;
  }
}

const AdminAuthStack = createNativeStackNavigator<CustomerStackParamList>();

const AdminAuthNavigator: React.FC = () => (
  <AdminAuthStack.Navigator
    screenOptions={{
      headerShown: false,
      contentStyle: { backgroundColor: COLORS.bg },
    }}
  >
    <AdminAuthStack.Screen name="AdminLogin" component={AdminLoginScreen} />
  </AdminAuthStack.Navigator>
);

export const RootNavigator: React.FC = () => {
  const { user } = useAuth();
  const adminPortal = isAdminPortalRequested();

  return (
    <NavigationContainer theme={DynamoNavTheme}>
      {user?.role === 'admin' ? (
        <AdminNavigator />
      ) : adminPortal ? (
        <AdminAuthNavigator />
      ) : (
        <CustomerNavigator />
      )}
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#0A0907',
    borderTopColor: 'rgba(212, 175, 55, 0.22)',
    borderTopWidth: 1,
    height: 76,
    paddingTop: 6,
    paddingBottom: 14,
  },
  adminTabBar: {
    backgroundColor: '#0E0B06',
    borderTopColor: COLORS.goldBorderStrong,
    borderTopWidth: 1,
    height: 76,
    paddingTop: 6,
    paddingBottom: 14,
  },
  tabLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.3,
    marginTop: 2,
    lineHeight: 13,
  },
  bookIconWrap: {
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 14,
  },
  bookIconWrapActive: {
    backgroundColor: COLORS.goldLight,
  },
});
