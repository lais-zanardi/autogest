import { NavigatorScreenParams } from '@react-navigation/native';
import type { Refuel } from '@autogest/shared-types';

export type AnalysisTabKey = 'financeiro' | 'consumo' | 'simuladores';
export type GarageTabKey = 'visao_geral' | 'manutencao';

export type MainTabParamList = {
  Dashboard: undefined;
  History: undefined;
  NewRefuelAction: undefined;
  Reports: { initialTab?: AnalysisTabKey } | undefined;
  Garage: { initialTab?: GarageTabKey } | undefined;
};

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  BiometricLock: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  SettingsModal: undefined;
  NewFuelingModal: { startWithOcr?: boolean; refuelToEdit?: Refuel } | undefined;
  CreateBackupModal: undefined;
  RestoreBackupModal: undefined;
  AuditHistoryModal: undefined;
  PreferencesModal: undefined;
  ConsumptionModal: undefined;
  SearchModal: undefined;
  TripModal: undefined;
  EfficiencyGoalsModal: undefined;
  ReportExportModal: undefined;
  VehicleMarketValueModal: undefined;
  MaintenanceScheduleModal: { vehicleId?: string } | undefined;
  ExpenseCategoryChartModal: undefined;
  FuelMarketModal: undefined;
  RegionalPricesModal: undefined;
  CheapestStationsModal: undefined;
  PriceHistoryModal: undefined;
  WorkshopsModal: { initialVehicleId?: string } | undefined;
  VisitedPlacesMapModal: undefined;
  SimulatorModal: undefined;
  VisualInspectionModal: undefined;
  VehiclePhotosModal: undefined;
  DrivingProfileModal: undefined;
  ComparisonModal: undefined;
  VehicleShareModal: undefined;
  MonthlySummaryEmailModal: undefined;
};
