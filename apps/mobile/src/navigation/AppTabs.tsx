import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import { MainTabParamList } from './types';
import { DashboardScreen } from '../screens/DashboardScreen';
import { HistoryScreen } from '../screens/HistoryScreen';
import { GarageScreen } from '../screens/GarageScreen';
import { ReportsScreen } from '../screens/ReportsScreen';
import { CoachMarkProvider, CoachMarkTarget } from '../components/CoachMarkTour';
import { QuickActionsHost } from '../components/QuickActionsHost';
import { useTheme } from '../theme';
import { Icon } from '../components/Icon';

const Tab = createBottomTabNavigator<MainTabParamList>();

// Componente placeholder para a ação do FAB central
const DummyActionScreen: React.FC = () => null;

/**
 * Barra inferior: Início · + · Análises · Veículo.
 * "Perfil e Ajustes" é aberto pelo avatar no header do Início (SettingsModal).
 */
export const AppTabs: React.FC = () => {
  const { colors } = useTheme();
  const navigation = useNavigation<any>();
  const [quickActionsVisible, setQuickActionsVisible] = useState(false);

  const handleNavigateTourStep = (screen: 'Garage' | 'NewFuelingModal' | 'Dashboard') => {
    try {
      if (screen === 'NewFuelingModal') {
        navigation.navigate('MainTabs', { screen: 'Dashboard' });
      } else {
        navigation.navigate('MainTabs', { screen });
      }
    } catch {
      // Ignora caso navegador ainda esteja montando
    }
  };

  return (
    <CoachMarkProvider onNavigateStep={handleNavigateTourStep}>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            borderTopWidth: 1,
            height: 64,
            paddingBottom: 8,
            paddingTop: 8,
          },
          tabBarActiveTintColor: colors.lime,
          tabBarInactiveTintColor: colors.textSecondary,
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '600',
          },
        }}
      >
        <Tab.Screen
          name="Dashboard"
          component={DashboardScreen}
          options={{
            tabBarLabel: 'Início',
            tabBarIcon: ({ color, size }) => <Icon name="LayoutDashboard" color={color} size={size ?? 20} />,
          }}
        />
        <Tab.Screen
          name="History"
          component={HistoryScreen}
          options={{
            tabBarLabel: 'Histórico',
            tabBarIcon: ({ color, size }) => <Icon name="Clock" color={color} size={size ?? 20} />,
          }}
        />
        <Tab.Screen
          name="NewRefuelAction"
          component={DummyActionScreen}
          options={{
            tabBarLabel: '',
            tabBarButton: () => (
              <View style={styles.fabWrapper}>
                <CoachMarkTarget targetId="tour-target-first-refuel">
                  <TouchableOpacity
                    style={[styles.fabButton, { backgroundColor: colors.lime }]}
                    onPress={() => setQuickActionsVisible(true)}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel="Ações rápidas: registrar abastecimento, despesa, manutenção ou hodômetro"
                  >
                    <Icon name="Plus" size={24} color={colors.black} strokeWidth={2.5} />
                  </TouchableOpacity>
                </CoachMarkTarget>
              </View>
            ),
          }}
        />
        <Tab.Screen
          name="Reports"
          component={ReportsScreen}
          options={{
            tabBarLabel: 'Análises',
            tabBarIcon: ({ color, size }) => <Icon name="TrendingUp" color={color} size={size ?? 20} />,
          }}
        />
        <Tab.Screen
          name="Garage"
          component={GarageScreen}
          options={{
            tabBarLabel: 'Veículo',
            tabBarIcon: ({ color, size }) => <Icon name="Car" color={color} size={size ?? 20} />,
          }}
        />
      </Tab.Navigator>
      <QuickActionsHost visible={quickActionsVisible} onClose={() => setQuickActionsVisible(false)} />
    </CoachMarkProvider>
  );
};

const styles = StyleSheet.create({
  fabWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    top: -14,
  },
  fabButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
});
