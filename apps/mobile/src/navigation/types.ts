import { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  Dashboard: undefined;
  NewRefuelAction: undefined;
  Reports: undefined;
  Garage: undefined;
};

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  BiometricLock: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  SettingsModal: undefined;
  NewFuelingModal: undefined;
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
  RegionalPricesModal: undefined;
  CheapestStationsModal: undefined;
  PriceHistoryModal: undefined;
  WorkshopsModal: undefined;
  VisitedPlacesMapModal: undefined;
  SimulatorModal: undefined;
  VisualInspectionModal: undefined;
  VehiclePhotosModal: undefined;
  DrivingProfileModal: undefined;
  ComparisonModal: undefined;
  VehicleShareModal: undefined;
  MonthlySummaryEmailModal: undefined;
};
