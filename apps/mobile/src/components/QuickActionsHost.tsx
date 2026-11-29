import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useAppStore } from '../store/useAppStore';
import { DashboardIndicatorsService } from '../services/dashboardIndicators';
import { VehicleService } from '../services/vehicleService';
import { QuickActionId } from '../services/quickActions';
import { QuickActionsSheet } from './QuickActionsSheet';
import { ExpenseFormModal } from './ExpenseFormModal';
import { MaintenanceFormModal } from './MaintenanceFormModal';
import { UpdateOdometerModal } from './UpdateOdometerModal';

interface QuickActionsHostProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * Orquestra as ações rápidas do FAB: abre o formulário correspondente para o
 * veículo selecionado e notifica as telas para recarregarem após salvar.
 */
export const QuickActionsHost: React.FC<QuickActionsHostProps> = ({ visible, onClose }) => {
  const navigation = useNavigation<any>();
  const { selectedVehicle, bumpDataVersion } = useAppStore();
  const [openForm, setOpenForm] = useState<'expense' | 'maintenance' | 'odometer' | null>(null);

  const handleRecordSaved = () => {
    if (selectedVehicle?.id) {
      DashboardIndicatorsService.refreshForVehicle(selectedVehicle.id).catch(() => {});
    }
    bumpDataVersion();
  };

  const handleSelect = (action: QuickActionId) => {
    onClose();
    switch (action) {
      case 'fueling':
        navigation.navigate('NewFuelingModal');
        break;
      case 'ocr':
        navigation.navigate('NewFuelingModal', { startWithOcr: true });
        break;
      case 'expense':
      case 'maintenance':
      case 'odometer':
        setOpenForm(action);
        break;
    }
  };

  return (
    <>
      <QuickActionsSheet
        visible={visible}
        hasSelectedVehicle={!!selectedVehicle}
        vehicleLabel={selectedVehicle ? `${selectedVehicle.model} • ${selectedVehicle.plate}` : null}
        onSelect={handleSelect}
        onClose={onClose}
        onGoToVehicle={() => {
          onClose();
          navigation.navigate('MainTabs', { screen: 'Garage' });
        }}
      />

      <ExpenseFormModal
        visible={openForm === 'expense'}
        vehicle={selectedVehicle}
        onClose={() => setOpenForm(null)}
        onSuccess={handleRecordSaved}
      />

      <MaintenanceFormModal
        visible={openForm === 'maintenance'}
        vehicle={selectedVehicle}
        onClose={() => setOpenForm(null)}
        onSuccess={handleRecordSaved}
      />

      <UpdateOdometerModal
        visible={openForm === 'odometer'}
        vehicle={selectedVehicle}
        onClose={() => setOpenForm(null)}
        onSuccess={() => {
          VehicleService.listVehicles();
          handleRecordSaved();
        }}
      />
    </>
  );
};
