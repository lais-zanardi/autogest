import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Vehicle, Maintenance, TireRecord, FluidRecord } from '@autogest/shared-types';
import { GarageTabKey, MainTabParamList } from '../navigation/types';
import { useAppStore } from '../store/useAppStore';
import { VehicleService } from '../services/vehicleService';
import { MaintenanceService } from '../services/maintenanceService';
import { TireAndFluidService } from '../services/tireAndFluidService';
import {
  VehicleFormModal,
  ConfirmModal,
  UpdateOdometerModal,
  CoachMarkTarget,
  VehicleHeaderSelector,
  MaintenanceAlertsCard,
  MaintenanceRuleModal,
  MaintenanceFormModal,
  MaintenanceHistoryCard,
  TireAndFluidCard,
  TireAndFluidModal,
  TireFluidTab,
} from '../components';
import { Card, SectionLabel } from '../components/ui';
import { SettingsHeaderButton } from '../components/SettingsHeaderButton';
import { formatKm, formatNumber, formatCurrency } from '../utils/formatters';
import { colors, spacing, radius, typography } from '../theme';
import { Icon } from '../components/Icon';

/**
 * Aba "Garagem" — dividida entre Visão Geral do veículo (ficha, FIPE, fotos, QR)
 * e Manutenção (alertas, agendamentos, inspeção, oficinas, pneus/fluidos e histórico).
 */
export const GarageScreen: React.FC = () => {
  const { vehicles, selectedVehicle, dataVersion, bumpDataVersion } = useAppStore();
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<MainTabParamList, 'Garage'>>();

  const [activeTab, setActiveTab] = useState<GarageTabKey>(
    route.params?.initialTab || 'visao_geral',
  );

  useEffect(() => {
    if (route.params?.initialTab) {
      setActiveTab(route.params.initialTab);
    }
  }, [route.params?.initialTab]);

  const [formModalVisible, setFormModalVisible] = useState(false);
  const [vehicleToEdit, setVehicleToEdit] = useState<Vehicle | null>(null);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null);
  const [odometerModalVisible, setOdometerModalVisible] = useState(false);

  // Estados da aba Manutenção
  const [rulesModalVisible, setRulesModalVisible] = useState(false);
  const [maintenanceModalVisible, setMaintenanceModalVisible] = useState(false);
  const [maintenanceToEdit, setMaintenanceToEdit] = useState<Maintenance | null>(null);
  const [maintenanceToDelete, setMaintenanceToDelete] = useState<Maintenance | null>(null);
  const [refreshMaintTrigger, setRefreshMaintTrigger] = useState(0);

  const [tireFluidModalVisible, setTireFluidModalVisible] = useState(false);
  const [tireFluidTab, setTireFluidTab] = useState<TireFluidTab>('pneu');
  const [tireToEdit, setTireToEdit] = useState<TireRecord | null>(null);
  const [fluidToEdit, setFluidToEdit] = useState<FluidRecord | null>(null);
  const [tireToDelete, setTireToDelete] = useState<TireRecord | null>(null);
  const [fluidToDelete, setFluidToDelete] = useState<FluidRecord | null>(null);
  const [refreshTireFluidTrigger, setRefreshTireFluidTrigger] = useState(0);

  useEffect(() => {
    VehicleService.listVehicles();
  }, []);

  const handleOpenCreate = () => {
    setVehicleToEdit(null);
    setFormModalVisible(true);
  };

  const handleOpenEdit = (vehicle: Vehicle) => {
    setVehicleToEdit(vehicle);
    setFormModalVisible(true);
  };

  const handleOpenDelete = (vehicle: Vehicle) => {
    setVehicleToDelete(vehicle);
    setDeleteModalVisible(true);
  };

  const handleConfirmDelete = async () => {
    if (!vehicleToDelete) return;
    try {
      await VehicleService.deleteVehicle(vehicleToDelete.id);
    } catch (e) {
      console.error('Erro ao excluir veículo:', e);
    } finally {
      setDeleteModalVisible(false);
      setVehicleToDelete(null);
    }
  };

  const activeVehicle = selectedVehicle || vehicles[0] || null;
  const combinedMaintTrigger = refreshMaintTrigger + dataVersion;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho: título + Novo + Ajustes */}
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>
              {vehicles.length <= 1 ? 'MEU VEÍCULO' : `FROTA • ${vehicles.length} VEÍCULOS`}
            </Text>
            <Text style={styles.title}>Garagem</Text>
          </View>

          <View style={styles.headerActions}>
            <CoachMarkTarget targetId="tour-target-vehicle-create">
              <TouchableOpacity
                style={styles.addBtn}
                onPress={handleOpenCreate}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Cadastrar novo veículo"
              >
                <Text style={styles.addBtnText}>+ Novo</Text>
              </TouchableOpacity>
            </CoachMarkTarget>
            <SettingsHeaderButton />
          </View>
        </View>

        {!activeVehicle ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <Icon name="Car" size={28} color={colors.lime} />
            </View>
            <Text style={styles.emptyTitle}>Nenhum veículo cadastrado</Text>
            <Text style={styles.emptyDescription}>
              Cadastre seu primeiro veículo para acompanhar consumo de combustível, manutenções e
              custos em tempo real.
            </Text>
            <TouchableOpacity
              style={styles.emptyActionBtn}
              onPress={handleOpenCreate}
              activeOpacity={0.8}
            >
              <Text style={styles.emptyActionBtnText}>Cadastrar Primeiro Veículo</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={{ marginBottom: spacing.md }}>
              <VehicleHeaderSelector compact onAddNewPress={handleOpenCreate} />
            </View>

            {/* Segmented Control: Visão Geral | Manutenção */}
            <View style={styles.segmentedControl}>
              {(
                [
                  { key: 'visao_geral', label: 'Visão Geral' },
                  { key: 'manutencao', label: 'Manutenção' },
                ] as Array<{ key: GarageTabKey; label: string }>
              ).map(tab => {
                const active = activeTab === tab.key;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                    onPress={() => setActiveTab(tab.key)}
                    activeOpacity={0.8}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                  >
                    <Text style={[styles.segmentBtnText, active && styles.segmentBtnTextActive]}>
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {activeTab === 'visao_geral' ? (
              <>
                {/* Ficha do Veículo Selecionado */}
                <View style={[styles.card, styles.cardActive]}>
                  <View style={styles.cardHeader}>
                    <View style={styles.plateContainer}>
                      <Text style={styles.plateText}>{activeVehicle.plate}</Text>
                    </View>
                    <View style={styles.activeBadge}>
                      <View style={styles.activeDot} />
                      <Text style={styles.activeBadgeText}>ATIVO</Text>
                    </View>
                  </View>

                  <View style={styles.cardBody}>
                    <Text style={styles.vehicleModel}>{activeVehicle.model}</Text>
                    {activeVehicle.name && activeVehicle.name !== activeVehicle.model && (
                      <Text style={styles.vehicleNick}>"{activeVehicle.name}"</Text>
                    )}

                    <View style={styles.metadataGrid}>
                      <View style={styles.metaItem}>
                        <Text style={styles.metaLabel}>Ano</Text>
                        <Text style={styles.metaValue}>{activeVehicle.year}</Text>
                      </View>
                      <View style={styles.metaItem}>
                        <Text style={styles.metaLabel}>Tanque</Text>
                        <Text style={styles.metaValue}>{formatNumber(activeVehicle.tankCapacityL)} L</Text>
                      </View>
                      <View style={styles.metaItem}>
                        <Text style={styles.metaLabel}>Combustível</Text>
                        <Text style={styles.metaValue}>{activeVehicle.preferredFuel}</Text>
                      </View>
                      <View style={styles.metaItem}>
                        <Text style={styles.metaLabel}>Odômetro</Text>
                        <Text style={styles.metaValue}>
                          {formatKm(activeVehicle.currentOdometer || activeVehicle.initialOdometer || 0)}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.cardFooter}>
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => setOdometerModalVisible(true)}
                      activeOpacity={0.7}
                    >
                      <Icon name="Gauge" size={12} color={colors.textSecondary} />
                      <Text style={styles.actionBtnText}>Atualizar km</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => handleOpenEdit(activeVehicle)}
                      activeOpacity={0.7}
                    >
                      <Icon name="Edit2" size={12} color={colors.textSecondary} />
                      <Text style={styles.actionBtnText}>Editar</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.deleteTextBtn}
                      onPress={() => handleOpenDelete(activeVehicle)}
                      activeOpacity={0.7}
                    >
                      <Icon name="Trash2" size={12} color={colors.error} />
                      <Text style={styles.deleteBtnText}>Excluir</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Valor de Mercado (FIPE) */}
                <TouchableOpacity
                  onPress={() => navigation.navigate('VehicleMarketValueModal')}
                  activeOpacity={0.85}
                  style={{ marginBottom: spacing.md }}
                >
                  <Card>
                    <View style={styles.rowBetween}>
                      <View style={styles.toolCardLeft}>
                        <View style={styles.iconCircle}>
                          <Icon name="Tag" size={18} color={colors.lime} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <SectionLabel label="TABELA FIPE" style={{ marginVertical: 0, marginBottom: 2 }} />
                          <Text style={[typography.bodyBold, { color: colors.textPrimary }]}>
                            {activeVehicle.fipeValue
                              ? formatCurrency(activeVehicle.fipeValue)
                              : 'Consultar valor de mercado'}
                          </Text>
                          <Text style={[typography.caption, { color: colors.textSecondary }]}>
                            {activeVehicle.fipeValue
                              ? 'Ver histórico e depreciação'
                              : 'Vincular modelo e acompanhar cotação'}
                          </Text>
                        </View>
                      </View>
                      <Icon name="ChevronRight" size={18} color={colors.textMuted} />
                    </View>
                  </Card>
                </TouchableOpacity>

                {/* Ações do veículo lado a lado: Fotos + Compartilhar */}
                <View style={styles.twoColGrid}>
                  <TouchableOpacity
                    style={styles.twoColItem}
                    onPress={() => navigation.navigate('VehiclePhotosModal')}
                    activeOpacity={0.85}
                  >
                    <Card style={styles.compactCard}>
                      <View style={styles.iconCircle}>
                        <Icon name="Camera" size={18} color={colors.lime} />
                      </View>
                      <Text style={[typography.bodyBold, { color: colors.textPrimary }]}>
                        Fotos do veículo
                      </Text>
                      <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={2}>
                        Galeria e foto de capa
                      </Text>
                    </Card>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.twoColItem}
                    onPress={() => navigation.navigate('VehicleShareModal')}
                    activeOpacity={0.85}
                  >
                    <Card style={styles.compactCard}>
                      <View style={styles.iconCircle}>
                        <Icon name="QrCode" size={18} color={colors.lime} />
                      </View>
                      <Text style={[typography.bodyBold, { color: colors.textPrimary }]}>
                        Compartilhar QR
                      </Text>
                      <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={2}>
                        Link público e revogável
                      </Text>
                    </Card>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <>
                <MaintenanceAlertsCard
                  vehicle={activeVehicle}
                  onOpenRulesPress={() => setRulesModalVisible(true)}
                  onRegisterMaintenancePress={() => {
                    setMaintenanceToEdit(null);
                    setMaintenanceModalVisible(true);
                  }}
                  refreshTrigger={combinedMaintTrigger}
                />

                {/* Agendamentos + Inspeção visual */}
                <View style={[styles.twoColGrid, { marginBottom: spacing.md }]}>
                  <TouchableOpacity
                    style={styles.twoColItem}
                    onPress={() =>
                      navigation.navigate('MaintenanceScheduleModal', { vehicleId: activeVehicle.id })
                    }
                    activeOpacity={0.85}
                  >
                    <Card style={styles.compactCard}>
                      <View style={styles.iconCircle}>
                        <Icon name="Calendar" size={18} color={colors.lime} />
                      </View>
                      <Text style={[typography.bodyBold, { color: colors.textPrimary }]}>
                        Agendamentos
                      </Text>
                      <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={2}>
                        Lembretes de revisão
                      </Text>
                    </Card>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.twoColItem}
                    onPress={() => navigation.navigate('VisualInspectionModal')}
                    activeOpacity={0.85}
                  >
                    <Card style={styles.compactCard}>
                      <View style={styles.iconCircle}>
                        <Icon name="CheckCircle" size={18} color={colors.lime} />
                      </View>
                      <Text style={[typography.bodyBold, { color: colors.textPrimary }]}>
                        Inspeção visual
                      </Text>
                      <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={2}>
                        Faróis, pneus e palhetas
                      </Text>
                    </Card>
                  </TouchableOpacity>
                </View>

                {/* Oficinas (com filtro pré-aplicado no veículo atual) */}
                <TouchableOpacity
                  onPress={() =>
                    navigation.navigate('WorkshopsModal', { initialVehicleId: activeVehicle.id })
                  }
                  activeOpacity={0.85}
                  style={{ marginBottom: spacing.md }}
                >
                  <Card>
                    <View style={styles.rowBetween}>
                      <View style={styles.toolCardLeft}>
                        <View style={styles.iconCircle}>
                          <Icon name="Wrench" size={18} color={colors.lime} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[typography.bodyBold, { color: colors.textPrimary }]}>
                            Oficinas
                          </Text>
                          <Text style={[typography.caption, { color: colors.textSecondary }]}>
                            Contatos, telefone e atendimentos deste veículo
                          </Text>
                        </View>
                      </View>
                      <Icon name="ChevronRight" size={18} color={colors.textMuted} />
                    </View>
                  </Card>
                </TouchableOpacity>

                <TireAndFluidCard
                  vehicle={activeVehicle}
                  onAddNewPress={tab => {
                    setTireToEdit(null);
                    setFluidToEdit(null);
                    setTireFluidTab(tab);
                    setTireFluidModalVisible(true);
                  }}
                  onEditTirePress={record => {
                    setFluidToEdit(null);
                    setTireToEdit(record);
                    setTireFluidModalVisible(true);
                  }}
                  onDeleteTirePress={record => setTireToDelete(record)}
                  onEditFluidPress={record => {
                    setTireToEdit(null);
                    setFluidToEdit(record);
                    setTireFluidModalVisible(true);
                  }}
                  onDeleteFluidPress={record => setFluidToDelete(record)}
                  refreshTrigger={refreshTireFluidTrigger + dataVersion}
                />

                <MaintenanceHistoryCard
                  vehicle={activeVehicle}
                  onAddNewPress={() => {
                    setMaintenanceToEdit(null);
                    setMaintenanceModalVisible(true);
                  }}
                  onEditPress={m => {
                    setMaintenanceToEdit(m);
                    setMaintenanceModalVisible(true);
                  }}
                  onDeletePress={m => setMaintenanceToDelete(m)}
                  refreshTrigger={combinedMaintTrigger}
                />
              </>
            )}
          </>
        )}

        <UpdateOdometerModal
          visible={odometerModalVisible}
          vehicle={activeVehicle}
          onClose={() => setOdometerModalVisible(false)}
          onSuccess={() => {
            VehicleService.listVehicles();
            bumpDataVersion();
          }}
        />

        <VehicleFormModal
          visible={formModalVisible}
          vehicleToEdit={vehicleToEdit}
          onClose={() => setFormModalVisible(false)}
          onSuccess={() => setFormModalVisible(false)}
        />

        <MaintenanceFormModal
          visible={maintenanceModalVisible}
          vehicle={activeVehicle}
          maintenanceToEdit={maintenanceToEdit}
          onClose={() => setMaintenanceModalVisible(false)}
          onSuccess={() => {
            setRefreshMaintTrigger(prev => prev + 1);
            bumpDataVersion();
          }}
        />

        <MaintenanceRuleModal
          visible={rulesModalVisible}
          vehicle={activeVehicle}
          onClose={() => setRulesModalVisible(false)}
          onSuccess={() => {
            setRefreshMaintTrigger(prev => prev + 1);
            bumpDataVersion();
          }}
        />

        <TireAndFluidModal
          visible={tireFluidModalVisible}
          vehicle={activeVehicle}
          initialTab={tireFluidTab}
          tireToEdit={tireToEdit}
          fluidToEdit={fluidToEdit}
          onClose={() => setTireFluidModalVisible(false)}
          onSuccess={() => {
            setRefreshTireFluidTrigger(prev => prev + 1);
            bumpDataVersion();
          }}
        />

        <ConfirmModal
          visible={!!tireToDelete}
          title="Excluir Registro de Pneu"
          message="Deseja realmente excluir este registro de pneu? Esta ação ocultará o registro do histórico."
          onConfirm={async () => {
            if (tireToDelete) {
              await TireAndFluidService.deleteTireRecord(tireToDelete.id);
              setTireToDelete(null);
              setRefreshTireFluidTrigger(prev => prev + 1);
              bumpDataVersion();
            }
          }}
          onCancel={() => setTireToDelete(null)}
        />

        <ConfirmModal
          visible={!!fluidToDelete}
          title="Excluir Registro de Fluido"
          message="Deseja realmente excluir este registro de fluido? Esta ação ocultará o registro do histórico."
          onConfirm={async () => {
            if (fluidToDelete) {
              await TireAndFluidService.deleteFluidRecord(fluidToDelete.id);
              setFluidToDelete(null);
              setRefreshTireFluidTrigger(prev => prev + 1);
              bumpDataVersion();
            }
          }}
          onCancel={() => setFluidToDelete(null)}
        />

        <ConfirmModal
          visible={!!maintenanceToDelete}
          title="Excluir Manutenção"
          message="Deseja realmente excluir este registro de manutenção? Esta ação ocultará o registro do histórico."
          onConfirm={async () => {
            if (maintenanceToDelete) {
              await MaintenanceService.deleteMaintenance(maintenanceToDelete.id);
              setMaintenanceToDelete(null);
              setRefreshMaintTrigger(prev => prev + 1);
              bumpDataVersion();
            }
          }}
          onCancel={() => setMaintenanceToDelete(null)}
        />

        <ConfirmModal
          visible={deleteModalVisible}
          title="Excluir Veículo?"
          message={
            vehicleToDelete
              ? `Tem certeza que deseja excluir o veículo ${vehicleToDelete.model} (${vehicleToDelete.plate})? Esta ação ocultará o veículo e todos os seus registros vinculados.`
              : 'Tem certeza que deseja excluir este veículo?'
          }
          onConfirm={handleConfirmDelete}
          onCancel={() => {
            setDeleteModalVisible(false);
            setVehicleToDelete(null);
          }}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.md, paddingBottom: 96 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  eyebrow: { ...typography.sectionLabel, color: colors.lime, marginBottom: 2 },
  title: { ...typography.h1, color: colors.textPrimary },
  addBtn: {
    backgroundColor: colors.lime,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addBtnText: { ...typography.bodyBold, color: colors.black, fontWeight: '700' },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
    marginBottom: spacing.md,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: { backgroundColor: colors.lime },
  segmentBtnText: { ...typography.captionBold, color: colors.textSecondary },
  segmentBtnTextActive: { color: colors.black },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  cardActive: {
    borderColor: 'rgba(198, 255, 77, 0.35)',
    backgroundColor: colors.surfaceRaised,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  plateContainer: {
    backgroundColor: '#050607',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  plateText: { ...typography.captionBold, color: colors.textPrimary, letterSpacing: 1, fontSize: 12 },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  activeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.lime, marginRight: 6 },
  activeBadgeText: { ...typography.captionBold, color: colors.textPrimary, fontSize: 10, letterSpacing: 0.5 },
  cardBody: { marginVertical: spacing.xs },
  vehicleModel: { ...typography.h2, color: colors.textPrimary },
  vehicleNick: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  metadataGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    gap: spacing.sm,
  },
  metaItem: { flex: 1, minWidth: '22%' },
  metaLabel: { ...typography.caption, color: colors.textMuted, fontSize: 10, textTransform: 'uppercase' },
  metaValue: { ...typography.captionBold, color: colors.textPrimary, fontSize: 12, marginTop: 2 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionBtnText: { ...typography.captionBold, color: colors.textSecondary },
  deleteTextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: radius.sm,
  },
  deleteBtnText: { ...typography.captionBold, color: colors.error },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  toolCardLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1 },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.limeDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  twoColGrid: { flexDirection: 'row', gap: spacing.sm },
  twoColItem: { flex: 1 },
  compactCard: { gap: 6, minHeight: 112 },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    marginTop: spacing.xl,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  emptyTitle: { ...typography.h2, color: colors.textPrimary, textAlign: 'center', marginBottom: spacing.xs },
  emptyDescription: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.xl,
  },
  emptyActionBtn: {
    backgroundColor: colors.lime,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.md,
  },
  emptyActionBtnText: { ...typography.bodyBold, color: colors.black },
});
