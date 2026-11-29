import React, { useState, useEffect, useCallback } from 'react';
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
import {
  Expense,
  FixedCost,
  Tag,
  Refuel,
  EfficiencyGoal,
  GoalStatusResult,
  EcoTip,
} from '@autogest/shared-types';
import { useAppStore } from '../store/useAppStore';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { AnalysisTabKey, MainTabParamList } from '../navigation/types';
import { ExpenseService } from '../services/expenseService';
import { FixedCostService } from '../services/fixedCostService';
import { TagService } from '../services/tagService';
import { RefuelRepository } from '../repositories/RefuelRepository';
import { EfficiencyGoalRepository } from '../repositories/EfficiencyGoalRepository';
import { statusDaMeta, perfilDeRodagem, recomendar } from '../services/efficiencyGoalService';
import catalogJson from '../assets/eco_tips_catalog.json';
import {
  obterDetalhamentoGastosDoPeriodo,
  GastosDetalhadosPeriodo,
} from '../services/expenseAggregation';
import {
  ExpenseFormModal,
  FixedCostFormModal,
  ConfirmModal,
  VehicleHeaderSelector,
  UsageAndCostIndicatorsCard,
  ExpenseCategoryChartCard,
  BudgetCard,
  BudgetModal,
  ConsumptionChartCard,
} from '../components';
import { EfficiencyGoalCard } from '../components/EfficiencyGoalCard';
import { SettingsHeaderButton } from '../components/SettingsHeaderButton';
import { formatCurrency } from '../utils/formatters';
import { Icon, IconName } from '../components/Icon';
import { Card } from '../components/ui';
import { colors, spacing, radius, typography } from '../theme';

const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export const ReportsScreen: React.FC = () => {
  const { selectedVehicle, dashboardIndicators, dataVersion } = useAppStore();
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<MainTabParamList, 'Reports'>>();

  const [activeTab, setActiveTab] = useState<AnalysisTabKey>(
    route.params?.initialTab || 'financeiro',
  );

  useEffect(() => {
    if (route.params?.initialTab) {
      setActiveTab(route.params.initialTab);
    }
  }, [route.params?.initialTab]);

  const currentDate = new Date();
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth() + 1); // 1-12

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [expenseTagsMap, setExpenseTagsMap] = useState<Record<string, Tag[]>>({});
  const [fixedCosts, setFixedCosts] = useState<FixedCost[]>([]);
  const [fixedCostsMonthlyTotal, setFixedCostsMonthlyTotal] = useState<number>(0);
  const [breakdown, setBreakdown] = useState<GastosDetalhadosPeriodo | null>(null);
  const [loading, setLoading] = useState(false);

  // Estado da aba Consumo + Orçamento
  const [vehicleRefuels, setVehicleRefuels] = useState<Refuel[]>([]);
  const [efficiencyGoal, setEfficiencyGoal] = useState<EfficiencyGoal | null>(null);
  const [goalStatus, setGoalStatus] = useState<GoalStatusResult>({
    progresso: 0,
    situacao: 'sem_dados',
    percentual: 0,
  });
  const [topEcoTip, setTopEcoTip] = useState<EcoTip | undefined>(undefined);
  const [budgetModalVisible, setBudgetModalVisible] = useState(false);
  const [refreshBudgetTrigger, setRefreshBudgetTrigger] = useState(0);

  // Modais de criação / edição / exclusão de Despesas
  const [formModalVisible, setFormModalVisible] = useState(false);
  const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null);

  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

  // Modais de criação / edição / exclusão de Custos Fixos Mensais (US23.2)
  const [fixedCostModalVisible, setFixedCostModalVisible] = useState(false);
  const [fixedCostToEdit, setFixedCostToEdit] = useState<FixedCost | null>(null);
  const [fixedCostToDelete, setFixedCostToDelete] = useState<FixedCost | null>(null);

  const loadData = useCallback(async () => {
    if (!selectedVehicle) {
      setExpenses([]);
      setExpenseTagsMap({});
      setFixedCosts([]);
      setFixedCostsMonthlyTotal(0);
      setBreakdown(null);
      return;
    }

    setLoading(true);
    try {
      // Lista de despesas do mês selecionado e custos fixos do veículo
      const [monthExpenses, vehicleFixedCosts, monthlyFixedSum] = await Promise.all([
        ExpenseService.listByMonth(selectedVehicle.id, selectedYear, selectedMonth),
        FixedCostService.listByVehicle(selectedVehicle.id),
        FixedCostService.getMonthlyTotalByVehicle(selectedVehicle.id),
      ]);
      setExpenses(monthExpenses);
      setFixedCosts(vehicleFixedCosts);
      setFixedCostsMonthlyTotal(monthlyFixedSum);

      if (monthExpenses.length > 0) {
        const ids = monthExpenses.map(e => e.id);
        const tagsMap = await TagService.obterMapaTagsRegistros('despesa', ids);
        setExpenseTagsMap(tagsMap);
      } else {
        setExpenseTagsMap({});
      }

      // Agregação de gastos do mês (despesas + abastecimentos)
      const startDate = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-01`;
      const lastDay = new Date(selectedYear, selectedMonth, 0).getDate();
      const endDate = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

      const details = await obterDetalhamentoGastosDoPeriodo(
        selectedVehicle.id,
        startDate,
        endDate,
      );
      setBreakdown(details);
    } catch (e) {
      console.error('Erro ao carregar despesas:', e);
    } finally {
      setLoading(false);
    }
  }, [selectedVehicle, selectedYear, selectedMonth, dataVersion]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!selectedVehicle?.id) {
      setVehicleRefuels([]);
      setEfficiencyGoal(null);
      setGoalStatus({ progresso: 0, situacao: 'sem_dados', percentual: 0 });
      setTopEcoTip(undefined);
      return;
    }

    Promise.all([
      RefuelRepository.listByVehicle(selectedVehicle.id),
      EfficiencyGoalRepository.findByVehicle(selectedVehicle.id),
    ])
      .then(([refuels, g]) => {
        setVehicleRefuels(refuels);
        setEfficiencyGoal(g);
        const profile = perfilDeRodagem(refuels, g?.targetKml);
        setGoalStatus(statusDaMeta(profile.consumoMedioKml, g?.targetKml));
        const catalog = (catalogJson as any)?.dicas || [];
        setTopEcoTip(recomendar(profile, catalog)[0]);
      })
      .catch(() => {});
  }, [selectedVehicle?.id, dataVersion]);

  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear(y => y - 1);
    } else {
      setSelectedMonth(m => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear(y => y + 1);
    } else {
      setSelectedMonth(m => m + 1);
    }
  };

  const handleOpenCreate = () => {
    setExpenseToEdit(null);
    setFormModalVisible(true);
  };

  const handleOpenEdit = (expense: Expense) => {
    setExpenseToEdit(expense);
    setFormModalVisible(true);
  };

  const handleOpenDelete = (expense: Expense) => {
    setExpenseToDelete(expense);
    setDeleteModalVisible(true);
  };

  const handleConfirmDelete = async () => {
    if (!expenseToDelete) return;
    try {
      await ExpenseService.deleteExpense(expenseToDelete.id);
      await loadData();
    } catch (e) {
      console.error('Erro ao excluir despesa:', e);
    } finally {
      setDeleteModalVisible(false);
      setExpenseToDelete(null);
    }
  };

  const handleOpenCreateFixedCost = () => {
    setFixedCostToEdit(null);
    setFixedCostModalVisible(true);
  };

  const handleOpenEditFixedCost = (fixedCost: FixedCost) => {
    setFixedCostToEdit(fixedCost);
    setFixedCostModalVisible(true);
  };

  const handleConfirmDeleteFixedCost = async () => {
    if (!fixedCostToDelete) return;
    try {
      await FixedCostService.deleteFixedCost(fixedCostToDelete.id);
      await loadData();
    } catch (e) {
      console.error('Erro ao excluir custo fixo:', e);
    } finally {
      setFixedCostToDelete(null);
    }
  };

  const getCategoryIconName = (cat: string): IconName => {
    switch (cat) {
      case 'Lavagem':
        return 'Sparkles';
      case 'Seguro':
        return 'Shield';
      case 'Imposto':
        return 'Landmark';
      case 'Combustível':
        return 'Fuel';
      case 'Manutenção':
        return 'Wrench';
      default:
        return 'Tag';
    }
  };

  const currentStartDate = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-01`;
  const currentLastDay = new Date(selectedYear, selectedMonth, 0).getDate();
  const currentEndDate = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(currentLastDay).padStart(2, '0')}`;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {/* Cabeçalho: seletor de veículo + Ajustes */}
        <View style={styles.topActionsRow}>
          <View style={{ flex: 1, marginRight: spacing.sm }}>
            <VehicleHeaderSelector compact onAddNewPress={() => navigation.navigate('Garage')} />
          </View>
          <SettingsHeaderButton />
        </View>

        <View style={styles.header}>
          <View style={styles.headerTitleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>DESEMPENHO E CUSTOS</Text>
              <Text style={styles.title}>Análises</Text>
            </View>
            <TouchableOpacity
              style={[styles.exportReportBtn, { flexDirection: 'row', alignItems: 'center', gap: 5 }]}
              onPress={() => navigation.navigate('ReportExportModal')}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Exportar Relatório em PDF ou CSV"
            >
              <Icon name="Upload" size={13} color={colors.textSecondary} />
              <Text style={styles.exportReportBtnText}>Exportar</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Segmented Control: Financeiro | Consumo | Simuladores */}
        <View style={styles.segmentedControl}>
          {(
            [
              { key: 'financeiro', label: 'Financeiro' },
              { key: 'consumo', label: 'Consumo' },
              { key: 'simuladores', label: 'Simuladores' },
            ] as Array<{ key: AnalysisTabKey; label: string }>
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

        {activeTab === 'simuladores' ? (
          <View style={{ gap: spacing.md }}>
            <TouchableOpacity
              onPress={() => navigation.navigate('SimulatorModal')}
              activeOpacity={0.85}
              accessibilityRole="button"
            >
              <Card>
                <View style={styles.toolCardRow}>
                  <View style={styles.toolIconCircle}>
                    <Icon name="Calculator" size={20} color={colors.lime} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.bodyBold, { color: colors.textPrimary }]}>
                      Simulador de Combustível e Viagem
                    </Text>
                    <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                      Compare etanol × gasolina, economia mensal e custo estimado de trajeto
                    </Text>
                  </View>
                  <Icon name="ChevronRight" size={18} color={colors.textMuted} />
                </View>
              </Card>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.navigate('ComparisonModal')}
              activeOpacity={0.85}
              accessibilityRole="button"
            >
              <Card>
                <View style={styles.toolCardRow}>
                  <View style={styles.toolIconCircle}>
                    <Icon name="BarChart2" size={20} color={colors.lime} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.bodyBold, { color: colors.textPrimary }]}>
                      Comparativo de Custos e Consumo
                    </Text>
                    <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                      Compare rendimento e custo por km entre combustíveis ou entre seus veículos
                    </Text>
                  </View>
                  <Icon name="ChevronRight" size={18} color={colors.textMuted} />
                </View>
              </Card>
            </TouchableOpacity>
          </View>
        ) : !selectedVehicle ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>Nenhum veículo selecionado</Text>
            <Text style={styles.emptySubtitle}>
              Selecione um veículo no topo para acompanhar análises de consumo e gastos.
            </Text>
          </View>
        ) : activeTab === 'consumo' ? (
          <View style={{ gap: spacing.md }}>
            <ConsumptionChartCard refuels={vehicleRefuels} />

            <EfficiencyGoalCard
              goal={efficiencyGoal}
              status={goalStatus}
              averageKml={dashboardIndicators?.averageConsumptionKml || null}
              topTip={topEcoTip}
              onPressManage={() => navigation.navigate('EfficiencyGoalsModal')}
            />

            <TouchableOpacity
              onPress={() => navigation.navigate('DrivingProfileModal')}
              activeOpacity={0.85}
              accessibilityRole="button"
            >
              <Card>
                <View style={styles.toolCardRow}>
                  <View style={styles.toolIconCircle}>
                    <Icon name="Gauge" size={18} color={colors.lime} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.bodyBold, { color: colors.textPrimary }]}>
                      Perfil de condução
                    </Text>
                    <Text style={[typography.caption, { color: colors.textSecondary }]}>
                      Autoavaliação e correlação com o rendimento
                    </Text>
                  </View>
                  <Icon name="ChevronRight" size={18} color={colors.textMuted} />
                </View>
              </Card>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.navigate('ConsumptionModal')}
              activeOpacity={0.85}
              accessibilityRole="button"
            >
              <Card>
                <View style={styles.toolCardRow}>
                  <View style={styles.toolIconCircle}>
                    <Icon name="TrendingUp" size={18} color={colors.lime} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.bodyBold, { color: colors.textPrimary }]}>
                      Histórico completo de consumo
                    </Text>
                    <Text style={[typography.caption, { color: colors.textSecondary }]}>
                      Média móvel detalhada por abastecimento
                    </Text>
                  </View>
                  <Icon name="ChevronRight" size={18} color={colors.textMuted} />
                </View>
              </Card>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Barra de Navegação de Mês */}
            <View style={styles.monthNavigator}>
              <TouchableOpacity
                onPress={handlePrevMonth}
                style={styles.monthNavBtn}
                activeOpacity={0.7}
              >
                <Text style={styles.monthNavBtnText}>◀</Text>
              </TouchableOpacity>
              <View style={styles.monthDisplay}>
                <Text style={styles.monthDisplayText}>
                  {MONTH_NAMES[selectedMonth - 1]} / {selectedYear}
                </Text>
              </View>
              <TouchableOpacity
                onPress={handleNextMonth}
                style={styles.monthNavBtn}
                activeOpacity={0.7}
              >
                <Text style={styles.monthNavBtnText}>▶</Text>
              </TouchableOpacity>
            </View>

            {/* Teto Orçamentário Mensal */}
            <BudgetCard
              vehicle={selectedVehicle}
              onConfigurePress={() => setBudgetModalVisible(true)}
              refreshTrigger={
                refreshBudgetTrigger +
                expenses.length +
                (breakdown?.total || 0) +
                fixedCostsMonthlyTotal
              }
            />
            {/* Card de Indicadores de Uso e Custo (US24.1, US24.2, US24.3 e US23.3) */}
            <UsageAndCostIndicatorsCard
              vehicle={selectedVehicle}
              externalRange={{
                inicio: currentStartDate,
                fim: currentEndDate,
                label: `${MONTH_NAMES[selectedMonth - 1].substring(0, 3)}/${selectedYear}`,
              }}
              refreshTrigger={expenses.length + (breakdown?.total || 0) + fixedCostsMonthlyTotal}
            />

            {/* Gráficos de Categorização de Gastos (US14.1, US14.2, US14.3, US14.4 e US14.5) */}
            <ExpenseCategoryChartCard
              vehicle={selectedVehicle}
              externalRange={{
                inicio: currentStartDate,
                fim: currentEndDate,
                label: `${MONTH_NAMES[selectedMonth - 1].substring(0, 3)}/${selectedYear}`,
              }}
              refreshTrigger={expenses.length + (breakdown?.total || 0) + fixedCostsMonthlyTotal}
              onOpenFullScreen={() => navigation.navigate('ExpenseCategoryChartModal')}
            />

            {/* Resumo Agregado do Mês: Seções Curtas (Custo por Km e Despesas, máx 3 métricas) */}
            <View style={styles.summaryCard}>
              <View style={styles.summaryTopRow}>
                <View>
                  <Text style={styles.summaryLabel}>Total Geral de Gastos no Mês</Text>
                  <Text style={styles.summaryValue}>{formatCurrency(breakdown?.total || 0)}</Text>
                </View>
                <View style={styles.despesasBadge}>
                  <Text style={styles.despesasBadgeLabel}>Despesas Manuais</Text>
                  <Text style={styles.despesasBadgeValue}>
                    {formatCurrency(breakdown?.totalDespesas || 0)}
                  </Text>
                </View>
              </View>

              {/* Categorias Principais (máx 3 métricas em destaque, rótulos limpos em cinza) */}
              <View style={styles.categoryPillsRow}>
                <View style={styles.pillItem}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Icon name="Fuel" size={11} color={colors.textSecondary} />
                    <Text style={styles.pillLabel}>Combustível</Text>
                  </View>
                  <Text style={styles.pillValue}>
                    {formatCurrency(breakdown?.porCategoria['Combustível'] || 0)}
                  </Text>
                </View>
                <View style={styles.pillItem}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Icon name="Wrench" size={11} color={colors.textSecondary} />
                    <Text style={styles.pillLabel}>Manutenção</Text>
                  </View>
                  <Text style={styles.pillValue}>
                    {formatCurrency(breakdown?.porCategoria['Manutenção'] || 0)}
                  </Text>
                </View>
                <View style={styles.pillItem}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Icon name="Tag" size={11} color={colors.textSecondary} />
                    <Text style={styles.pillLabel}>Outras Despesas</Text>
                  </View>
                  <Text style={styles.pillValue}>
                    {formatCurrency(
                      (breakdown?.totalDespesas || 0) -
                      ((breakdown?.porCategoria['Combustível'] || 0) + (breakdown?.porCategoria['Manutenção'] || 0)) > 0
                        ? (breakdown?.totalDespesas || 0) -
                          ((breakdown?.porCategoria['Combustível'] || 0) + (breakdown?.porCategoria['Manutenção'] || 0))
                        : 0
                    )}
                  </Text>
                </View>
              </View>
            </View>

            {/* Seção de Custos Fixos Mensais por Veículo (US23.2 & US23.3) */}
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Custos Fixos Mensais</Text>
                <Text style={styles.sectionSubtitle}>
                  Total fixo: {formatCurrency(fixedCostsMonthlyTotal)}/mês • Integrado ao Custo/Km
                </Text>
              </View>
              <TouchableOpacity
                style={styles.addExpenseBtn}
                onPress={handleOpenCreateFixedCost}
                activeOpacity={0.8}
              >
                <Text style={styles.addExpenseBtnText}>+ Custo Fixo</Text>
              </TouchableOpacity>
            </View>

            {fixedCosts.length === 0 ? (
              <View style={styles.emptyExpensesBox}>
                <Text style={styles.emptyExpensesTitle}>Nenhum custo fixo mensal</Text>
                <Text style={styles.emptyExpensesText}>
                  Cadastre seguro, estacionamento ou mensalidades para compor o custo real por km.
                </Text>
              </View>
            ) : (
              fixedCosts.map(fc => (
                <View key={fc.id} style={styles.expenseCard}>
                  <View style={styles.expenseLeft}>
                    <View style={styles.categoryIconCircle}>
                      <Icon name="Pin" size={14} color={colors.lime} />
                    </View>
                    <View style={styles.expenseInfo}>
                      <Text style={styles.expenseCategory}>{fc.description}</Text>
                      <Text style={styles.expenseDate}>Recorrência mensal</Text>
                    </View>
                  </View>

                  <View style={styles.expenseRight}>
                    <Text style={styles.expenseAmount}>{formatCurrency(fc.monthlyAmount)}/mês</Text>
                    <View style={styles.itemActions}>
                      <TouchableOpacity
                        style={styles.itemActionBtn}
                        onPress={() => handleOpenEditFixedCost(fc)}
                        activeOpacity={0.7}
                      >
                        <Icon name="Edit2" size={12} color={colors.textPrimary} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.itemActionBtn, styles.itemDeleteBtn]}
                        onPress={() => setFixedCostToDelete(fc)}
                        activeOpacity={0.7}
                      >
                        <Icon name="Trash2" size={12} color={colors.error} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))
            )}

            {/* Cabeçalho da Seção de Despesas com Botão + Nova Despesa */}
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Despesas Lançadas</Text>
                <Text style={styles.sectionSubtitle}>
                  {expenses.length === 1 ? '1 lançamento' : `${expenses.length} lançamentos`} no mês
                </Text>
              </View>
              <TouchableOpacity
                style={styles.addExpenseBtn}
                onPress={handleOpenCreate}
                activeOpacity={0.8}
              >
                <Text style={styles.addExpenseBtnText}>+ Nova Despesa</Text>
              </TouchableOpacity>
            </View>

            {/* Lista de Despesas */}
            {loading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator color={colors.lime} />
              </View>
            ) : expenses.length === 0 ? (
              <View style={styles.emptyExpensesBox}>
                <Icon name="Receipt" size={32} color={colors.textMuted} style={{ marginBottom: spacing.sm }} />
                <Text style={styles.emptyExpensesTitle}>Nenhuma despesa neste mês</Text>
                <Text style={styles.emptyExpensesText}>
                  Registre lavagens, pedágios, seguros e impostos para consolidar seus custos.
                </Text>
                <TouchableOpacity
                  style={styles.emptyAddBtn}
                  onPress={handleOpenCreate}
                  activeOpacity={0.8}
                >
                  <Text style={styles.emptyAddBtnText}>Registrar Primeira Despesa</Text>
                </TouchableOpacity>
              </View>
            ) : (
              expenses.map(item => {
                const itemDate = new Date(item.date).toLocaleDateString('pt-BR');
                return (
                  <View key={item.id} style={styles.expenseCard}>
                    <View style={styles.expenseLeft}>
                      <View style={styles.categoryIconCircle}>
                        <Icon
                          name={getCategoryIconName(item.category)}
                          size={14}
                          color={colors.lime}
                        />
                      </View>
                      <View style={styles.expenseInfo}>
                        <View style={styles.expenseCategoryRow}>
                          <Text style={styles.expenseCategory}>{item.category}</Text>
                          <Text style={styles.expenseDate}>{itemDate}</Text>
                        </View>
                        {item.description && (
                          <Text style={styles.expenseDesc} numberOfLines={1}>
                            {item.description}
                          </Text>
                        )}
                        {(expenseTagsMap[item.id] || []).length > 0 && (
                          <View
                            style={{
                              flexDirection: 'row',
                              flexWrap: 'wrap',
                              gap: 4,
                              marginTop: 4,
                            }}
                          >
                            {(expenseTagsMap[item.id] || []).map(tag => (
                              <View
                                key={tag.id}
                                style={{
                                  backgroundColor: colors.surface,
                                  borderWidth: 1,
                                  borderColor: colors.border,
                                  paddingHorizontal: 6,
                                  paddingVertical: 1,
                                  borderRadius: 8,
                                  flexDirection: 'row',
                                  alignItems: 'center',
                                  gap: 4,
                                }}
                              >
                                <Icon name="Tag" size={10} color={colors.textSecondary} />
                                <Text
                                  style={{
                                    ...typography.caption,
                                    fontSize: 10,
                                    color: colors.textSecondary,
                                  }}
                                >
                                  {tag.name || tag.nome}
                                </Text>
                              </View>
                            ))}
                          </View>
                        )}
                      </View>
                    </View>

                    <View style={styles.expenseRight}>
                      <Text style={styles.expenseAmount}>{formatCurrency(item.amount)}</Text>
                      <View style={styles.itemActions}>
                        <TouchableOpacity
                          style={styles.itemActionBtn}
                          onPress={() => handleOpenEdit(item)}
                          activeOpacity={0.7}
                        >
                          <Icon name="Edit2" size={12} color={colors.textPrimary} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.itemActionBtn, styles.itemDeleteBtn]}
                          onPress={() => handleOpenDelete(item)}
                          activeOpacity={0.7}
                        >
                          <Icon name="Trash2" size={12} color={colors.error} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                );
              })
            )}
          </>
        )}

        {/* Modal de Orçamento Mensal */}
        {selectedVehicle ? (
          <BudgetModal
            visible={budgetModalVisible}
            vehicle={selectedVehicle}
            onClose={() => setBudgetModalVisible(false)}
            onSuccess={() => setRefreshBudgetTrigger(prev => prev + 1)}
          />
        ) : null}

        {/* Modal de Formulário de Despesa (US22.2) */}
        <ExpenseFormModal
          visible={formModalVisible}
          vehicle={selectedVehicle}
          expenseToEdit={expenseToEdit}
          onClose={() => setFormModalVisible(false)}
          onSuccess={() => loadData()}
        />

        {/* Modal de Formulário de Custo Fixo Mensal (US23.2) */}
        <FixedCostFormModal
          visible={fixedCostModalVisible}
          vehicle={selectedVehicle}
          fixedCostToEdit={fixedCostToEdit}
          onClose={() => setFixedCostModalVisible(false)}
          onSuccess={() => loadData()}
        />

        {/* Modal de Confirmação de Exclusão de Despesa (US22.3) */}
        <ConfirmModal
          visible={deleteModalVisible}
          title="Excluir Despesa?"
          message={
            expenseToDelete
              ? `Tem certeza que deseja excluir a despesa de ${expenseToDelete.category} no valor de ${formatCurrency(expenseToDelete.amount)}?`
              : 'Tem certeza que deseja excluir esta despesa?'
          }
          onConfirm={handleConfirmDelete}
          onCancel={() => {
            setDeleteModalVisible(false);
            setExpenseToDelete(null);
          }}
        />

        {/* Modal de Confirmação de Exclusão de Custo Fixo (US23.2) */}
        <ConfirmModal
          visible={!!fixedCostToDelete}
          title="Remover Custo Fixo?"
          message={
            fixedCostToDelete
              ? `Tem certeza que deseja remover o custo fixo "${fixedCostToDelete.description}" de ${formatCurrency(fixedCostToDelete.monthlyAmount)}/mês?`
              : 'Tem certeza que deseja remover este custo fixo?'
          }
          onConfirm={handleConfirmDeleteFixedCost}
          onCancel={() => setFixedCostToDelete(null)}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: spacing.md,
    paddingBottom: 80,
  },
  header: {
    marginBottom: spacing.md,
  },
  eyebrow: {
    ...typography.sectionLabel,
    color: colors.lime,
    marginBottom: spacing.xs,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  monthNavigator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.xs,
    marginBottom: spacing.md,
  },
  monthNavBtn: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
  },
  monthNavBtnText: {
    color: colors.lime,
    fontSize: 16,
    fontWeight: 'bold',
  },
  monthDisplay: {
    paddingVertical: spacing.xs,
  },
  monthDisplayText: {
    ...typography.captionBold,
    color: colors.textPrimary,
    fontSize: 14,
  },
  summaryCard: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
    paddingBottom: spacing.sm,
  },
  summaryLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  summaryValue: {
    ...typography.h2,
    color: colors.lime,
    marginTop: 4,
  },
  despesasBadge: {
    alignItems: 'flex-end',
  },
  despesasBadgeLabel: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 11,
  },
  despesasBadgeValue: {
    ...typography.captionBold,
    color: colors.textPrimary,
    fontSize: 14,
    marginTop: 2,
  },
  categoryPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  pillItem: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.sm,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  pillLabel: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 10,
  },
  pillValue: {
    ...typography.captionBold,
    color: colors.textPrimary,
    fontSize: 11,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  sectionSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  addExpenseBtn: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addExpenseBtnText: {
    ...typography.captionBold,
    color: colors.textPrimary,
    fontSize: 12,
  },
  loadingBox: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyExpensesBox: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyExpensesIcon: {
    fontSize: 36,
    marginBottom: spacing.sm,
  },
  emptyExpensesTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  emptyExpensesText: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.md,
    lineHeight: 18,
  },
  emptyAddBtn: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  emptyAddBtnText: {
    ...typography.captionBold,
    color: colors.lime,
  },
  expenseCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  expenseLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.sm,
  },
  categoryIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  categoryIconText: {
    fontSize: 18,
  },
  expenseInfo: {
    flex: 1,
  },
  expenseCategoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  expenseCategory: {
    ...typography.captionBold,
    color: colors.textPrimary,
    fontSize: 13,
  },
  expenseDate: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 11,
  },
  expenseDesc: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  expenseRight: {
    alignItems: 'flex-end',
  },
  expenseAmount: {
    ...typography.bodyBold,
    color: colors.lime,
    fontSize: 15,
  },
  itemActions: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: 4,
  },
  itemActionBtn: {
    padding: 4,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceRaised,
  },
  itemActionBtnText: {
    fontSize: 11,
  },
  itemDeleteBtn: {
    borderColor: 'rgba(224, 90, 90, 0.3)',
  },
  exportReportBtn: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.sm,
  },
  exportReportBtnText: {
    ...typography.captionBold,
    color: colors.textPrimary,
    fontSize: 12,
  },
  emptyContainer: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    padding: spacing.xl,
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
  emptyTitle: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  emptySubtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  shortcutGroup: {
    padding: 0,
    marginBottom: spacing.sm,
    overflow: 'hidden',
  },
  topActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  headerTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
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
  segmentBtnActive: {
    backgroundColor: colors.lime,
  },
  segmentBtnText: {
    ...typography.captionBold,
    color: colors.textSecondary,
  },
  segmentBtnTextActive: {
    color: colors.black,
  },
  toolCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  toolIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.limeDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
