import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { RootStackParamList } from './types';
import { AppTabs } from './AppTabs';
import { RefuelFormScreen } from '../screens/RefuelFormScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { BiometricLockScreen } from '../screens/BiometricLockScreen';
import { CreateBackupScreen } from '../screens/CreateBackupScreen';
import { RestoreBackupScreen } from '../screens/RestoreBackupScreen';
import { AuditHistoryScreen } from '../screens/AuditHistoryScreen';
import { PreferencesScreen } from '../screens/PreferencesScreen';
import { ConsumptionScreen } from '../screens/ConsumptionScreen';
import { SearchScreen } from '../screens/SearchScreen';
import { TripListScreen } from '../screens/TripListScreen';
import { EfficiencyGoalsScreen } from '../screens/EfficiencyGoalsScreen';
import { ReportExportScreen } from '../screens/ReportExportScreen';
import { VehicleMarketValueScreen } from '../screens/VehicleMarketValueScreen';
import { MaintenanceScheduleScreen } from '../screens/MaintenanceScheduleScreen';
import { ExpenseCategoryChartScreen } from '../screens/ExpenseCategoryChartScreen';
import { RegionalPricesScreen } from '../screens/RegionalPricesScreen';
import { CheapestStationsScreen } from '../screens/CheapestStationsScreen';
import { PriceHistoryScreen } from '../screens/PriceHistoryScreen';
import { WorkshopsScreen } from '../screens/WorkshopsScreen';
import { VisitedPlacesMapScreen } from '../screens/VisitedPlacesMapScreen';
import { SimulatorScreen } from '../screens/SimulatorScreen';
import { VisualInspectionScreen } from '../screens/VisualInspectionScreen';
import { VehiclePhotosScreen } from '../screens/VehiclePhotosScreen';
import { DrivingProfileScreen } from '../screens/DrivingProfileScreen';
import { ComparisonScreen } from '../screens/ComparisonScreen';
import { VehicleShareScreen } from '../screens/VehicleShareScreen';
import { MonthlySummaryEmailScreen } from '../screens/MonthlySummaryEmailScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { FuelMarketScreen } from '../screens/FuelMarketScreen';
import { useAppStore } from '../store/useAppStore';
import { AuthService } from '../services/authService';
import { BiometricService } from '../services/biometricService';
import { colors } from '../theme';

const Stack = createNativeStackNavigator<RootStackParamList>();

const NewFuelingModalScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'NewFuelingModal'>>();
  return (
    <RefuelFormScreen
      onClose={() => navigation.goBack()}
      autoStartOcr={route.params?.startWithOcr === true}
      refuelToEdit={route.params?.refuelToEdit ?? null}
    />
  );
};

const CreateBackupModalScreen: React.FC = () => {
  const navigation = useNavigation();
  return <CreateBackupScreen onClose={() => navigation.goBack()} />;
};

const RestoreBackupModalScreen: React.FC = () => {
  const navigation = useNavigation();
  return <RestoreBackupScreen onClose={() => navigation.goBack()} />;
};

const AuditHistoryModalScreen: React.FC = () => {
  const navigation = useNavigation();
  return <AuditHistoryScreen onClose={() => navigation.goBack()} />;
};

const PreferencesModalScreen: React.FC = () => {
  const navigation = useNavigation();
  return <PreferencesScreen onClose={() => navigation.goBack()} />;
};

const ConsumptionModalScreen: React.FC = () => {
  const navigation = useNavigation();
  return <ConsumptionScreen onClose={() => navigation.goBack()} />;
};

const SearchModalScreen: React.FC = () => {
  const navigation = useNavigation();
  return <SearchScreen onClose={() => navigation.goBack()} />;
};

const TripModalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  return (
    <TripListScreen
      onClose={() => navigation.goBack()}
      onNavigateToExpense={() => navigation.navigate('NewFuelingModal')}
    />
  );
};

const EfficiencyGoalsModalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  return <EfficiencyGoalsScreen onClose={() => navigation.goBack()} />;
};

const ReportExportModalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  return <ReportExportScreen onClose={() => navigation.goBack()} />;
};

const VehicleMarketValueModalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  return <VehicleMarketValueScreen onClose={() => navigation.goBack()} />;
};

const MaintenanceScheduleModalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  return <MaintenanceScheduleScreen navigation={navigation} />;
};

const ExpenseCategoryChartModalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  return <ExpenseCategoryChartScreen onBack={() => navigation.goBack()} />;
};

const RegionalPricesModalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  return <RegionalPricesScreen onClose={() => navigation.goBack()} />;
};

const CheapestStationsModalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  return <CheapestStationsScreen onClose={() => navigation.goBack()} />;
};

const PriceHistoryModalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  return <PriceHistoryScreen onClose={() => navigation.goBack()} />;
};

const WorkshopsModalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<RootStackParamList, 'WorkshopsModal'>>();
  return (
    <WorkshopsScreen
      onClose={() => navigation.goBack()}
      initialVehicleId={route.params?.initialVehicleId}
    />
  );
};

const VisitedPlacesMapModalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  return <VisitedPlacesMapScreen onClose={() => navigation.goBack()} />;
};

const SimulatorModalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  return <SimulatorScreen onClose={() => navigation.goBack()} />;
};

const VisualInspectionModalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  return <VisualInspectionScreen onClose={() => navigation.goBack()} />;
};

const VehiclePhotosModalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  return <VehiclePhotosScreen onClose={() => navigation.goBack()} />;
};

const DrivingProfileModalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  return <DrivingProfileScreen onClose={() => navigation.goBack()} />;
};

const ComparisonModalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  return <ComparisonScreen onClose={() => navigation.goBack()} />;
};

const VehicleShareModalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  return <VehicleShareScreen onClose={() => navigation.goBack()} />;
};

const MonthlySummaryEmailModalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  return <MonthlySummaryEmailScreen onClose={() => navigation.goBack()} />;
};

const SettingsModalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  return <SettingsScreen onClose={() => navigation.goBack()} />;
};

const FuelMarketModalScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  return <FuelMarketScreen onClose={() => navigation.goBack()} />;
};

export const RootNavigator: React.FC = () => {
  const {
    isAuthenticated,
    isBiometricsLocked,
    isLoadingAuth,
    setAuth,
    setBiometricsLocked,
    setIsLoadingAuth,
  } = useAppStore();

  const [authScreen, setAuthScreen] = useState<'login' | 'register'>('login');

  useEffect(() => {
    bootstrapSession();
  }, []);

  const bootstrapSession = async () => {
    try {
      const session = await AuthService.getStoredSession();
      if (session) {
        setAuth(session.user, true);

        // US01.4: Verifica se o usuário habilitou biometria para exigir desbloqueio ao abrir o app
        const biometricsEnabled = await BiometricService.isBiometricsEnabled();
        if (biometricsEnabled) {
          setBiometricsLocked(true);
        } else {
          setBiometricsLocked(false);
        }
      } else {
        setAuth(null, false);
        setBiometricsLocked(false);
      }
    } catch {
      setAuth(null, false);
      setBiometricsLocked(false);
    } finally {
      setIsLoadingAuth(false);
    }
  };

  // Splash de carregamento da sessão
  if (isLoadingAuth) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.lime} />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!isAuthenticated ? (
        // US01.2: Guarda de navegação - Sem sessão vai para Login/Cadastro
        <>
          {authScreen === 'login' ? (
            <Stack.Screen name="Login">
              {() => <LoginScreen onNavigateToRegister={() => setAuthScreen('register')} />}
            </Stack.Screen>
          ) : (
            <Stack.Screen name="Register">
              {() => <RegisterScreen onNavigateToLogin={() => setAuthScreen('login')} />}
            </Stack.Screen>
          )}
        </>
      ) : isBiometricsLocked ? (
        // US01.4: Usuário com sessão persistida mas app bloqueado por biometria
        <Stack.Screen name="BiometricLock">
          {() => (
            <BiometricLockScreen
              onFallbackToPassword={() => {
                setAuth(null, false);
                setBiometricsLocked(false);
                setAuthScreen('login');
              }}
            />
          )}
        </Stack.Screen>
      ) : (
        // Usuário autenticado e desbloqueado: Acesso completo ao app
        <>
          <Stack.Screen name="MainTabs" component={AppTabs} />
          <Stack.Screen
            name="SettingsModal"
            component={SettingsModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="NewFuelingModal"
            component={NewFuelingModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="CreateBackupModal"
            component={CreateBackupModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="RestoreBackupModal"
            component={RestoreBackupModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="AuditHistoryModal"
            component={AuditHistoryModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="PreferencesModal"
            component={PreferencesModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="ConsumptionModal"
            component={ConsumptionModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="SearchModal"
            component={SearchModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="TripModal"
            component={TripModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="EfficiencyGoalsModal"
            component={EfficiencyGoalsModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="ReportExportModal"
            component={ReportExportModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="VehicleMarketValueModal"
            component={VehicleMarketValueModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="MaintenanceScheduleModal"
            component={MaintenanceScheduleModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="ExpenseCategoryChartModal"
            component={ExpenseCategoryChartModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="FuelMarketModal"
            component={FuelMarketModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="RegionalPricesModal"
            component={RegionalPricesModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="CheapestStationsModal"
            component={CheapestStationsModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="PriceHistoryModal"
            component={PriceHistoryModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="WorkshopsModal"
            component={WorkshopsModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="VisitedPlacesMapModal"
            component={VisitedPlacesMapModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="SimulatorModal"
            component={SimulatorModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="VisualInspectionModal"
            component={VisualInspectionModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="VehiclePhotosModal"
            component={VehiclePhotosModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="DrivingProfileModal"
            component={DrivingProfileModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="ComparisonModal"
            component={ComparisonModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="VehicleShareModal"
            component={VehicleShareModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="MonthlySummaryEmailModal"
            component={MonthlySummaryEmailModalScreen}
            options={{
              presentation: 'modal',
              headerShown: false,
            }}
          />
        </>
      )}
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
