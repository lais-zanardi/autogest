import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Trip, EfficiencyGoal } from '@autogest/shared-types';
import { useAppStore } from '../store/useAppStore';
import { VehicleService } from '../services/vehicleService';
import { DashboardIndicatorsService } from '../services/dashboardIndicators';
import { TripService } from '../services/tripService';
import { EfficiencyGoalRepository } from '../repositories/EfficiencyGoalRepository';
import {
  VehicleHeaderSelector,
  UpdateOdometerModal,
  ExpenseFormModal,
  CoachMarkTarget,
} from '../components';
import { Card, SectionLabel } from '../components/ui';
import { SettingsHeaderButton } from '../components/SettingsHeaderButton';
import { Icon } from '../components/Icon';
import { formatCurrency, formatKml, formatKm, formatNumber } from '../utils/formatters';
import { colors, spacing, radius, typography } from '../theme';

/**
 * Tela "Início" — resumo calmo e de alto sinal do veículo selecionado.
 * Detalhes financeiros/consumo vivem em Análises; ficha/manutenção vivem em Garagem.
 */
export const DashboardScreen: React.FC = () => {
  const { selectedVehicle, dashboardIndicators, isLoadingDashboard, dataVersion, bumpDataVersion } =
    useAppStore();
  const navigation = useNavigation<any>();

  const [odometerModalVisible, setOdometerModalVisible] = useState(false);
  const [expenseModalVisible, setExpenseModalVisible] = useState(false);
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null);
  const [efficiencyGoal, setEfficiencyGoal] = useState<EfficiencyGoal | null>(null);

  useEffect(() => {
    VehicleService.listVehicles();
    let cleanup: (() => void) | undefined;
    import('../services/maintenanceAlertService').then(({ MaintenanceAlertService }) => {
      MaintenanceAlertService.startPeriodicEvaluation();
      cleanup = () => MaintenanceAlertService.stopPeriodicEvaluation();
    });
    return () => {
      cleanup?.();
    };
  }, []);

  useEffect(() => {
    if (!selectedVehicle?.id) {
      setActiveTrip(null);
      setEfficiencyGoal(null);
      return;
    }

    DashboardIndicatorsService.refreshForVehicle(selectedVehicle.id).catch(() => {});
    TripService.obterViagemAtiva(selectedVehicle.id)
      .then(setActiveTrip)
      .catch(() => setActiveTrip(null));
    EfficiencyGoalRepository.findByVehicle(selectedVehicle.id)
      .then(setEfficiencyGoal)
      .catch(() => setEfficiencyGoal(null));
  }, [selectedVehicle?.id, dataVersion]);

  const nextMaint = dashboardIndicators?.nextMaintenance || null;
  const currentOdometer =
    dashboardIndicators?.totalMileageKm ||
    selectedVehicle?.currentOdometer ||
    selectedVehicle?.initialOdometer ||
    0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
        {/* Cabeçalho: seletor do veículo ativo + Ajustes */}
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <VehicleHeaderSelector compact onAddNewPress={() => navigation.navigate('Garage')} />
            </View>
            <SettingsHeaderButton />
          </View>
        </View>

        {/* Banner de Viagem Ativa (visível apenas quando há viagem em andamento) */}
        {activeTrip && (
          <TouchableOpacity
            style={styles.tripBanner}
            onPress={() => navigation.navigate('TripModal')}
            activeOpacity={0.8}
            accessibilityLabel="Ver viagem em andamento"
          >
            <View style={{ flex: 1 }}>
              <View style={styles.tripHeaderRow}>
                <Icon name="Navigation" size={14} color={colors.lime} />
                <Text style={[typography.caption, { color: colors.lime, fontWeight: '700' }]}>
                  VIAGEM EM ANDAMENTO
                </Text>
              </View>
              <View style={styles.tripRouteRow}>
                <Text style={[typography.bodyBold, { color: colors.textPrimary }]}>
                  {activeTrip.origin}
                </Text>
                <Icon name="ArrowRight" size={12} color={colors.textSecondary} />
                <Text style={[typography.bodyBold, { color: colors.textPrimary }]}>
                  {activeTrip.destination}
                </Text>
              </View>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                Km inicial: {formatKm(activeTrip.startOdometer)}
              </Text>
            </View>
            <View style={styles.tripActionPill}>
              <Text style={styles.tripActionText}>Ver</Text>
            </View>
          </TouchableOpacity>
        )}

        {!selectedVehicle ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Nenhum veículo selecionado</Text>
            <Text style={styles.emptyDesc}>
              Acesse a Garagem para cadastrar ou selecionar um veículo ativo para acompanhar suas
              métricas e abastecimentos.
            </Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => navigation.navigate('Garage')}>
              <Text style={styles.emptyBtnText}>Ir para Garagem</Text>
            </TouchableOpacity>
          </View>
        ) : isLoadingDashboard && !dashboardIndicators ? (
          <View style={styles.loadingCard} accessibilityLabel="Carregando indicadores do painel">
            <ActivityIndicator size="large" color={colors.lime} />
            <Text style={styles.loadingTitle}>Calculando indicadores...</Text>
            <Text style={styles.loadingDesc}>
              Consolidando gastos do mês, consumo médio, autonomia e alertas preventivos.
            </Text>
          </View>
        ) : (
          <>
            {dashboardIndicators && !dashboardIndicators.hasData && (
              <View style={styles.noDataBanner} accessibilityLabel="Veículo sem registros">
                <Text style={styles.noDataEyebrow}>PRIMEIROS PASSOS</Text>
                <Text style={styles.noDataTitle}>Comece a registrar os dados do veículo</Text>
                <Text style={styles.noDataDesc}>
                  Ainda não há abastecimentos, despesas ou manutenções para {selectedVehicle.model}.
                </Text>
                <View style={styles.noDataActions}>
                  <TouchableOpacity
                    style={styles.noDataPrimaryBtn}
                    onPress={() => setExpenseModalVisible(true)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.noDataPrimaryBtnText}>+ Lançar Despesa</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.noDataSecondaryBtn}
                    onPress={() => setOdometerModalVisible(true)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.noDataSecondaryBtnText}>Atualizar Km</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* 1. Rendimento + Meta → Análises › Consumo */}
            <CoachMarkTarget targetId="tour-target-dashboard-metrics">
              <TouchableOpacity
                onPress={() => navigation.navigate('Reports', { initialTab: 'consumo' })}
                activeOpacity={0.85}
                accessibilityLabel="Ver análise de consumo"
                style={{ marginBottom: spacing.md }}
              >
                <Card variant="highlight">
                  <View style={styles.rowBetween}>
                    <SectionLabel label="RENDIMENTO" style={{ marginVertical: 0 }} />
                    {efficiencyGoal?.targetKml ? (
                      <Text style={[typography.caption, { color: colors.textSecondary }]}>
                        Meta: {formatKml(efficiencyGoal.targetKml)}
                      </Text>
                    ) : null}
                  </View>
                  <Text style={[typography.title, { color: colors.lime, fontSize: 28, marginVertical: 4 }]}>
                    {formatKml(dashboardIndicators?.averageConsumptionKml)}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    Consumo médio • Ver histórico e metas →
                  </Text>
                </Card>
              </TouchableOpacity>

              {/* 2. Grade Financeira 2×2 */}
              <View style={styles.grid}>
                <TouchableOpacity
                  style={styles.gridItem}
                  onPress={() => navigation.navigate('Reports', { initialTab: 'financeiro' })}
                  activeOpacity={0.85}
                >
                  <Card style={styles.metricCard}>
                    <View>
                      <SectionLabel label="FINANCEIRO" style={{ marginVertical: 0, marginBottom: 2 }} />
                      <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={1}>
                        Gasto do Mês
                      </Text>
                    </View>
                    <Text style={[typography.heading, { color: colors.textPrimary, marginVertical: 4 }]} numberOfLines={1}>
                      {formatCurrency(dashboardIndicators?.monthTotalSpent || 0)}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textMuted, fontSize: 10 }]} numberOfLines={1}>
                      Ver detalhes →
                    </Text>
                  </Card>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.gridItem}
                  onPress={() => navigation.navigate('Reports', { initialTab: 'financeiro' })}
                  activeOpacity={0.85}
                >
                  <Card style={styles.metricCard}>
                    <View>
                      <SectionLabel label="EFICIÊNCIA" style={{ marginVertical: 0, marginBottom: 2 }} />
                      <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={1}>
                        Custo Médio / Km
                      </Text>
                    </View>
                    <Text style={[typography.heading, { color: colors.textPrimary, marginVertical: 4 }]} numberOfLines={1}>
                      {dashboardIndicators &&
                      dashboardIndicators.averageCostPerKm !== null &&
                      dashboardIndicators.averageCostPerKm > 0
                        ? `${formatCurrency(dashboardIndicators.averageCostPerKm)}/km`
                        : '-- /km'}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textMuted, fontSize: 10 }]} numberOfLines={1}>
                      {dashboardIndicators &&
                      dashboardIndicators.averageCostPerKm !== null &&
                      dashboardIndicators.averageCostPerKm > 0
                        ? 'Variáveis + fixos'
                        : 'sem km no período'}
                    </Text>
                  </Card>
                </TouchableOpacity>

                <View style={styles.gridItem}>
                  <Card style={styles.metricCard}>
                    <View>
                      <SectionLabel
                        label={`TANQUE (${formatNumber(selectedVehicle.tankCapacityL)} L)`}
                        style={{ marginVertical: 0, marginBottom: 2 }}
                      />
                      <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={1}>
                        Autonomia Projetada
                      </Text>
                    </View>
                    <Text style={[typography.heading, { color: colors.textPrimary, marginVertical: 4 }]} numberOfLines={1}>
                      {formatKm(dashboardIndicators?.projectedAutonomyKm || 0)}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textMuted, fontSize: 10 }]} numberOfLines={1}>
                      Estimativa restante
                    </Text>
                  </Card>
                </View>

                <TouchableOpacity
                  style={styles.gridItem}
                  onPress={() => setOdometerModalVisible(true)}
                  activeOpacity={0.85}
                >
                  <Card style={styles.metricCard}>
                    <View>
                      <SectionLabel label="HODÔMETRO" style={{ marginVertical: 0, marginBottom: 2 }} />
                      <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={1}>
                        Quilometragem Total
                      </Text>
                    </View>
                    <Text style={[typography.heading, { color: colors.textPrimary, marginVertical: 4 }]} numberOfLines={1}>
                      {formatKm(currentOdometer)}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textMuted, fontSize: 10 }]} numberOfLines={1}>
                      Atualizar km →
                    </Text>
                  </Card>
                </TouchableOpacity>
              </View>
            </CoachMarkTarget>

            {/* 3. Próxima Manutenção → Garagem › Manutenção */}
            <TouchableOpacity
              onPress={() => navigation.navigate('Garage', { initialTab: 'manutencao' })}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Ver manutenção do veículo"
              style={{ marginBottom: spacing.md }}
            >
              <Card>
                <View style={styles.actionCardRow}>
                  <View style={styles.iconCircle}>
                    <Icon
                      name="Wrench"
                      size={18}
                      color={nextMaint?.status === 'vencido' ? colors.error : colors.lime}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <SectionLabel label="PRÓXIMA MANUTENÇÃO" style={{ marginVertical: 0, marginBottom: 2 }} />
                    {nextMaint ? (
                      <>
                        <Text style={[typography.bodyBold, { color: colors.textPrimary }]} numberOfLines={1}>
                          {nextMaint.serviceName}
                        </Text>
                        <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={1}>
                          {nextMaint.status === 'vencido'
                            ? 'Revisão em atraso'
                            : nextMaint.remainingKm !== null && nextMaint.remainingKm !== undefined
                              ? `Faltam ${formatKm(Math.max(0, nextMaint.remainingKm))}`
                              : nextMaint.remainingDays !== null && nextMaint.remainingDays !== undefined
                                ? `Faltam ${Math.max(0, nextMaint.remainingDays)} dias`
                                : 'Acompanhar preventiva'}
                        </Text>
                      </>
                    ) : (
                      <>
                        <Text style={[typography.bodyBold, { color: colors.textPrimary }]}>
                          Manutenções e preventivas
                        </Text>
                        <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={1}>
                          Agendamentos, pneus, fluidos e oficinas
                        </Text>
                      </>
                    )}
                  </View>
                  <Icon name="ChevronRight" size={18} color={colors.textMuted} />
                </View>
              </Card>
            </TouchableOpacity>

            {/* 4. Combustível e Postos */}
            <TouchableOpacity
              onPress={() => navigation.navigate('FuelMarketModal')}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Abrir combustível e postos"
            >
              <Card>
                <View style={styles.actionCardRow}>
                  <View style={styles.iconCircle}>
                    <Icon name="Fuel" size={18} color={colors.lime} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <SectionLabel label="COMBUSTÍVEL E POSTOS" style={{ marginVertical: 0, marginBottom: 2 }} />
                    <Text style={[typography.bodyBold, { color: colors.textPrimary }]}>
                      Preço na região e postos próximos
                    </Text>
                    <Text style={[typography.caption, { color: colors.textSecondary }]} numberOfLines={1}>
                      Média ANP, postos mais baratos e alertas de preço
                    </Text>
                  </View>
                  <Icon name="ChevronRight" size={18} color={colors.textMuted} />
                </View>
              </Card>
            </TouchableOpacity>

            <UpdateOdometerModal
              visible={odometerModalVisible}
              vehicle={selectedVehicle}
              onClose={() => setOdometerModalVisible(false)}
              onSuccess={() => {
                VehicleService.listVehicles();
                bumpDataVersion();
              }}
            />

            <ExpenseFormModal
              visible={expenseModalVisible}
              vehicle={selectedVehicle}
              onClose={() => setExpenseModalVisible(false)}
              onSuccess={() => bumpDataVersion()}
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.md, paddingBottom: 96 },
  header: { marginBottom: spacing.md },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tripBanner: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.lime,
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tripHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  tripRouteRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  tripActionPill: {
    backgroundColor: colors.lime,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  tripActionText: { color: colors.black, fontWeight: '700', fontSize: 11 },
  loadingCard: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  loadingTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  loadingDesc: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
  noDataBanner: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: 'rgba(198, 255, 77, 0.3)',
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  noDataEyebrow: {
    ...typography.sectionLabel,
    color: colors.lime,
    fontSize: 10,
    marginBottom: 4,
  },
  noDataTitle: { ...typography.h3, color: colors.textPrimary, marginBottom: 4 },
  noDataDesc: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  noDataActions: { flexDirection: 'row', gap: spacing.sm },
  noDataPrimaryBtn: {
    backgroundColor: colors.lime,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.sm,
  },
  noDataPrimaryBtnText: { ...typography.captionBold, color: colors.black, fontWeight: '700' },
  noDataSecondaryBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.sm,
  },
  noDataSecondaryBtnText: { ...typography.captionBold, color: colors.textPrimary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  gridItem: { width: '48%' },
  metricCard: { minHeight: 110, justifyContent: 'space-between' },
  actionCardRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.limeDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  emptyTitle: { ...typography.h2, color: colors.textPrimary, marginBottom: spacing.xs },
  emptyDesc: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  emptyBtn: {
    backgroundColor: colors.lime,
    borderRadius: radius.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  emptyBtnText: { ...typography.bodyBold, color: colors.black },
});
