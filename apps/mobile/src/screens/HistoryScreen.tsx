import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Expense, Maintenance, Refuel } from '@autogest/shared-types';
import { useAppStore } from '../store/useAppStore';
import {
  VehicleHeaderSelector,
  ExpenseFormModal,
  MaintenanceFormModal,
} from '../components';
import { Icon, IconName } from '../components/Icon';
import { SettingsHeaderButton } from '../components/SettingsHeaderButton';
import {
  buildHistoryTimeline,
  HistoryFilterType,
  HistoryRecordKind,
  HistorySourceData,
  HistoryTimelineItem,
  HistoryTimelineService,
} from '../services/historyTimelineService';
import { formatCurrency, formatarDataColeta, formatKm } from '../utils/formatters';
import { colors, spacing, radius, typography } from '../theme';

const FILTER_OPTIONS: Array<{ key: HistoryFilterType; label: string }> = [
  { key: 'todos', label: 'Tudo' },
  { key: 'abastecimento', label: 'Abastecimentos' },
  { key: 'despesa', label: 'Despesas' },
  { key: 'manutencao', label: 'Manutenções' },
  { key: 'viagem', label: 'Viagens' },
];

const KIND_ICON: Record<HistoryRecordKind, IconName> = {
  abastecimento: 'Fuel',
  despesa: 'Receipt',
  manutencao: 'Wrench',
  viagem: 'Navigation',
};

const EMPTY_SOURCE: HistorySourceData = {
  refuels: [],
  expenses: [],
  maintenances: [],
  trips: [],
};

/**
 * Aba "Histórico" — timeline unificada de abastecimentos, despesas, manutenções e viagens
 * do veículo selecionado, com busca integrada e acesso à busca avançada.
 */
export const HistoryScreen: React.FC = () => {
  const { selectedVehicle, dataVersion, bumpDataVersion } = useAppStore();
  const navigation = useNavigation<any>();

  const [source, setSource] = useState<HistorySourceData>(EMPTY_SOURCE);
  const [filter, setFilter] = useState<HistoryFilterType>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null);
  const [maintenanceToEdit, setMaintenanceToEdit] = useState<Maintenance | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!selectedVehicle?.id) {
        setSource(EMPTY_SOURCE);
        setErrorMsg(null);
        return;
      }

      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setErrorMsg(null);

      try {
        const data = await HistoryTimelineService.loadForVehicle(selectedVehicle.id);
        setSource(data);
      } catch {
        setErrorMsg('Não foi possível carregar os registros do veículo.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedVehicle?.id],
  );

  useEffect(() => {
    loadData(false);
  }, [loadData, dataVersion]);

  const items = useMemo(
    () => buildHistoryTimeline(source, { filter, searchQuery }),
    [source, filter, searchQuery],
  );

  const handlePressItem = (item: HistoryTimelineItem) => {
    switch (item.kind) {
      case 'abastecimento':
        navigation.navigate('NewFuelingModal', { refuelToEdit: item.raw as Refuel });
        break;
      case 'despesa':
        setExpenseToEdit(item.raw as Expense);
        break;
      case 'manutencao':
        setMaintenanceToEdit(item.raw as Maintenance);
        break;
      case 'viagem':
        navigation.navigate('TripModal');
        break;
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <VehicleHeaderSelector compact onAddNewPress={() => navigation.navigate('Garage')} />
            </View>
            <SettingsHeaderButton />
          </View>
          <View style={styles.headerTitleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>REGISTROS</Text>
              <Text style={styles.title}>Histórico</Text>
            </View>
            <TouchableOpacity
              style={styles.advancedBtn}
              onPress={() => navigation.navigate('SearchModal')}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Busca e filtros avançados"
            >
              <Icon name="SlidersHorizontal" size={14} color={colors.textPrimary} />
              <Text style={styles.advancedBtnText}>Filtros</Text>
            </TouchableOpacity>
          </View>
        </View>

        {!selectedVehicle ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Nenhum veículo selecionado</Text>
            <Text style={styles.emptyDesc}>
              Selecione ou cadastre um veículo para consultar abastecimentos, despesas, manutenções
              e viagens.
            </Text>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => navigation.navigate('Garage')}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryBtnText}>Ir para Veículo</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.searchBox}>
              <Icon name="Search" size={16} color={colors.textMuted} />
              <TextInput
                style={styles.searchInput}
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Buscar posto, serviço, categoria..."
                placeholderTextColor={colors.textMuted}
                returnKeyType="search"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')} accessibilityLabel="Limpar busca">
                  <Icon name="X" size={16} color={colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.filtersScroll}
              contentContainerStyle={styles.filtersRow}
            >
              {FILTER_OPTIONS.map(opt => {
                const active = filter === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                    onPress={() => setFilter(opt.key)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {filter === 'viagem' && (
              <TouchableOpacity
                style={styles.tripBannerBtn}
                onPress={() => navigation.navigate('TripModal')}
                activeOpacity={0.8}
              >
                <Icon name="Navigation" size={15} color={colors.lime} />
                <Text style={styles.tripBannerText}>Gerenciar ou iniciar nova viagem</Text>
                <Icon name="ChevronRight" size={16} color={colors.lime} />
              </TouchableOpacity>
            )}

            {loading ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="large" color={colors.lime} />
              </View>
            ) : errorMsg ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>Erro ao carregar</Text>
                <Text style={styles.emptyDesc}>{errorMsg}</Text>
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => loadData(false)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.primaryBtnText}>Tentar novamente</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <FlatList
                data={items}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                refreshControl={
                  <RefreshControl
                    refreshing={refreshing}
                    onRefresh={() => loadData(true)}
                    tintColor={colors.lime}
                  />
                }
                ListEmptyComponent={
                  <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>
                      {searchQuery || filter !== 'todos'
                        ? 'Nenhum registro encontrado'
                        : 'Nenhum registro ainda'}
                    </Text>
                    <Text style={styles.emptyDesc}>
                      {searchQuery || filter !== 'todos'
                        ? 'Ajuste a busca ou o filtro para ver outros lançamentos deste veículo.'
                        : 'Toque no botão + abaixo para registrar o primeiro abastecimento, despesa ou manutenção.'}
                    </Text>
                    {(searchQuery || filter !== 'todos') && (
                      <TouchableOpacity
                        style={styles.primaryBtn}
                        onPress={() => {
                          setSearchQuery('');
                          setFilter('todos');
                        }}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.primaryBtnText}>Limpar filtros</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                }
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.rowCard}
                    onPress={() => handlePressItem(item)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.rowIcon}>
                      <Icon name={KIND_ICON[item.kind]} size={16} color={colors.lime} />
                    </View>
                    <View style={styles.rowBody}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Text style={styles.rowSubtitle} numberOfLines={1}>
                        {item.subtitle}
                      </Text>
                      <Text style={styles.rowMeta}>
                        {formatarDataColeta(item.date)}
                        {item.odometerKm !== null ? ` • ${formatKm(item.odometerKm)}` : ''}
                      </Text>
                    </View>
                    {item.amountReais !== null ? (
                      <Text style={styles.rowAmount}>{formatCurrency(item.amountReais)}</Text>
                    ) : (
                      <Icon name="ChevronRight" size={16} color={colors.textMuted} />
                    )}
                  </TouchableOpacity>
                )}
              />
            )}
          </>
        )}

        <ExpenseFormModal
          visible={!!expenseToEdit}
          vehicle={selectedVehicle}
          expenseToEdit={expenseToEdit}
          onClose={() => setExpenseToEdit(null)}
          onSuccess={() => {
            setExpenseToEdit(null);
            bumpDataVersion();
          }}
        />

        <MaintenanceFormModal
          visible={!!maintenanceToEdit}
          vehicle={selectedVehicle}
          maintenanceToEdit={maintenanceToEdit}
          onClose={() => setMaintenanceToEdit(null)}
          onSuccess={() => {
            setMaintenanceToEdit(null);
            bumpDataVersion();
          }}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.md },
  header: { paddingTop: spacing.md, marginBottom: spacing.sm, gap: spacing.sm },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: { ...typography.sectionLabel, color: colors.lime, marginBottom: 2 },
  title: { ...typography.h1, color: colors.textPrimary },
  advancedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 36,
  },
  advancedBtnText: { ...typography.captionBold, color: colors.textPrimary },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 44,
    marginBottom: spacing.sm,
  },
  searchInput: { ...typography.body, color: colors.textPrimary, flex: 1 },
  filtersScroll: { flexGrow: 0, marginBottom: spacing.sm, minHeight: 44 },
  filtersRow: { gap: spacing.xs, paddingVertical: 4, alignItems: 'center' },
  filterChip: {
    height: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipActive: { backgroundColor: colors.limeDim, borderColor: colors.lime },
  filterChipText: {
    ...typography.caption,
    color: colors.textSecondary,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  filterChipTextActive: {
    ...typography.captionBold,
    color: colors.lime,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  tripBannerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
  },
  tripBannerText: { ...typography.captionBold, color: colors.lime, flex: 1 },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { paddingBottom: 96, gap: spacing.sm },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.limeDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: { flex: 1, gap: 2 },
  rowTitle: { ...typography.bodyBold, color: colors.textPrimary },
  rowSubtitle: { ...typography.caption, color: colors.textSecondary },
  rowMeta: { ...typography.caption, color: colors.textMuted, fontSize: 11 },
  rowAmount: { ...typography.bodyBold, color: colors.textPrimary },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  emptyTitle: { ...typography.h3, color: colors.textPrimary, textAlign: 'center' },
  emptyDesc: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
  primaryBtn: {
    backgroundColor: colors.lime,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    marginTop: spacing.xs,
  },
  primaryBtnText: { ...typography.captionBold, color: colors.black },
});
