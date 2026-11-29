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
import { useNavigation } from '@react-navigation/native';
import { Vehicle } from '@autogest/shared-types';
import { useAppStore } from '../store/useAppStore';
import { VehicleService } from '../services/vehicleService';
import {
  VehicleFormModal,
  ConfirmModal,
  UpdateOdometerModal,
  CoachMarkTarget,
  VehicleHeaderSelector,
  MaintenanceRuleModal,
  TireAndFluidModal,
} from '../components';
import { Card, ListRow, SectionLabel } from '../components/ui';
import { formatKm, formatNumber, formatCurrency } from '../utils/formatters';
import { colors, spacing, radius, typography } from '../theme';
import { Icon } from '../components/Icon';

/**
 * Aba "Veículo" — hub do veículo selecionado (ficha, manutenção, fotos, FIPE e QR Code)
 * com seletor de frota no topo e cadastro de novos veículos.
 */
export const GarageScreen: React.FC = () => {
  const { vehicles, selectedVehicle, bumpDataVersion } = useAppStore();
  const navigation = useNavigation<any>();

  const [formModalVisible, setFormModalVisible] = useState(false);
  const [vehicleToEdit, setVehicleToEdit] = useState<Vehicle | null>(null);

  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null);

  const [odometerModalVisible, setOdometerModalVisible] = useState(false);
  const [rulesModalVisible, setRulesModalVisible] = useState(false);
  const [tireFluidModalVisible, setTireFluidModalVisible] = useState(false);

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

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho: seletor de veículo + botão + Novo */}
        <View style={styles.header}>
          <View style={{ flex: 1, marginRight: spacing.sm }}>
            <Text style={styles.eyebrow}>
              {vehicles.length <= 1 ? 'MEU VEÍCULO' : `FROTA • ${vehicles.length} VEÍCULOS`}
            </Text>
            <VehicleHeaderSelector compact onAddNewPress={handleOpenCreate} />
          </View>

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

            {/* Manutenção e Cuidados */}
            <SectionLabel label="MANUTENÇÃO E CUIDADOS" />
            <Card style={styles.groupCard}>
              <ListRow
                title="Agendamentos de manutenção"
                subtitle="Lembretes e próximas revisões"
                icon="Calendar"
                onPress={() =>
                  navigation.navigate('MaintenanceScheduleModal', { vehicleId: activeVehicle.id })
                }
                isFirst
              />
              <ListRow
                title="Regras preventivas"
                subtitle="Alertas por quilometragem ou prazo"
                icon="Bell"
                onPress={() => setRulesModalVisible(true)}
              />
              <ListRow
                title="Pneus e fluidos"
                subtitle="Calibragem, trocas e nível de fluidos"
                icon="CircleDot"
                onPress={() => setTireFluidModalVisible(true)}
              />
              <ListRow
                title="Inspeção visual"
                subtitle="Checklist de faróis, pneus e limpadores"
                icon="CheckCircle"
                onPress={() => navigation.navigate('VisualInspectionModal')}
              />
              <ListRow
                title="Oficinas"
                subtitle="Contatos, telefone e atendimentos"
                icon="Wrench"
                onPress={() =>
                  navigation.navigate('WorkshopsModal', { initialVehicleId: activeVehicle.id })
                }
              />
            </Card>

            {/* Documentação e Valor */}
            <SectionLabel label="DOCUMENTAÇÃO E VALOR" />
            <Card style={styles.groupCard}>
              <ListRow
                title="Fotos do veículo"
                subtitle="Galeria cronológica e foto de capa"
                icon="Camera"
                onPress={() => navigation.navigate('VehiclePhotosModal')}
                isFirst
              />
              <ListRow
                title="Valor de mercado (FIPE)"
                subtitle={
                  activeVehicle.fipeValue
                    ? `Referência atual: ${formatCurrency(activeVehicle.fipeValue)}`
                    : 'Consultar Tabela FIPE'
                }
                icon="Tag"
                onPress={() => navigation.navigate('VehicleMarketValueModal')}
              />
              <ListRow
                title="Compartilhar perfil (QR Code)"
                subtitle="Link público e revogável do veículo"
                icon="QrCode"
                onPress={() => navigation.navigate('VehicleShareModal')}
              />
            </Card>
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

        <MaintenanceRuleModal
          visible={rulesModalVisible}
          vehicle={activeVehicle}
          onClose={() => setRulesModalVisible(false)}
          onSuccess={() => bumpDataVersion()}
        />

        <TireAndFluidModal
          visible={tireFluidModalVisible}
          vehicle={activeVehicle}
          onClose={() => setTireFluidModalVisible(false)}
          onSuccess={() => bumpDataVersion()}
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
  eyebrow: {
    ...typography.sectionLabel,
    color: colors.lime,
    marginBottom: 4,
  },
  addBtn: {
    backgroundColor: colors.lime,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addBtnText: {
    ...typography.bodyBold,
    color: colors.black,
    fontWeight: '700',
  },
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
  plateText: {
    ...typography.captionBold,
    color: colors.textPrimary,
    letterSpacing: 1,
    fontSize: 12,
  },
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
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.lime,
    marginRight: 6,
  },
  activeBadgeText: {
    ...typography.captionBold,
    color: colors.textPrimary,
    fontSize: 10,
    letterSpacing: 0.5,
  },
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
  metaLabel: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 10,
    textTransform: 'uppercase',
  },
  metaValue: {
    ...typography.captionBold,
    color: colors.textPrimary,
    fontSize: 12,
    marginTop: 2,
  },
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
  groupCard: { padding: 0, marginBottom: spacing.sm, overflow: 'hidden' },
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
  emptyTitle: {
    ...typography.h2,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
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
