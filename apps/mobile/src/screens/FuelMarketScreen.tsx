import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { colors, spacing, radius, typography } from '../theme';
import { Icon } from '../components/Icon';
import { Card, ListRow, SectionLabel } from '../components/ui';
import {
  RegionalPricesService,
  RegionalPricesViewData,
} from '../services/regionalPricesService';
import { PreferencesService } from '../services/preferencesService';
import { formatarMoeda } from '../utils/formatters';
import { getFriendlyErrorMessage } from '../utils/errorMessages';

interface FuelMarketScreenProps {
  onClose: () => void;
}

/**
 * Hub "Combustível e postos" — reúne preços regionais (ANP/clima),
 * postos mais baratos por GPS, histórico de preços/alertas e mapa de locais visitados.
 */
export const FuelMarketScreen: React.FC<FuelMarketScreenProps> = ({ onClose }) => {
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [summary, setSummary] = useState<RegionalPricesViewData | null>(null);

  const loadSummary = useCallback(async (forceRefresh: boolean = false) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const prefs = await PreferencesService.obterPreferencias();
      const res = await RegionalPricesService.consultarPrecosRegiao({
        municipio: prefs.municipio_padrao || 'São Paulo',
        combustivel: prefs.combustivel_principal || 'Gasolina',
        forceRefresh,
      });
      setSummary(res);
    } catch (err: any) {
      setSummary(null);
      setErrorMsg(
        getFriendlyErrorMessage(err, 'Não foi possível consultar os preços da região.'),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary(false);
  }, [loadSummary]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={onClose}
          style={styles.iconButton}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
        >
          <Icon name="ChevronLeft" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Combustível e postos</Text>
        <TouchableOpacity
          onPress={() => loadSummary(true)}
          style={styles.iconButton}
          accessibilityRole="button"
          accessibilityLabel="Atualizar preços da região"
        >
          <Icon name="RefreshCw" size={18} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SectionLabel label="PREÇO NA REGIÃO" style={{ marginTop: 0 }} />

        {loading ? (
          <Card style={styles.summaryCard}>
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={colors.lime} />
              <Text style={styles.mutedText}>Consultando média regional (ANP)...</Text>
            </View>
          </Card>
        ) : errorMsg ? (
          <Card style={styles.summaryCard}>
            <Text style={styles.bodyBoldText}>Dados regionais indisponíveis</Text>
            <Text style={styles.mutedText}>{errorMsg}</Text>
            <TouchableOpacity
              style={styles.retryBtn}
              onPress={() => loadSummary(true)}
              activeOpacity={0.8}
              accessibilityRole="button"
            >
              <Text style={styles.retryBtnText}>Tentar novamente</Text>
            </TouchableOpacity>
          </Card>
        ) : summary ? (
          <TouchableOpacity
            onPress={() => navigation.navigate('RegionalPricesModal')}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Abrir detalhes de preços da região"
          >
            <Card variant="highlight" style={styles.summaryCard}>
              <View style={styles.summaryTopRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.mutedText}>
                    {summary.combustivel} • {summary.municipio}
                    {summary.uf ? `/${summary.uf}` : ''}
                  </Text>
                  <View style={styles.priceRow}>
                    <Text style={styles.heroPrice}>
                      {formatarMoeda(summary.preco_medio_centavos / 100)}
                    </Text>
                    <Text style={styles.heroUnit}> /L</Text>
                  </View>
                </View>
                {summary.clima && typeof summary.clima.temperatura_atual === 'number' ? (
                  <View style={styles.weatherPill}>
                    <Icon name="Sun" size={14} color={colors.lime} />
                    <Text style={styles.weatherText}>
                      {Math.round(summary.clima.temperatura_atual)}°C
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.statusRow}>
                {(summary.offline || summary.origem === 'cache') && (
                  <View style={styles.staleBadge}>
                    <Text style={styles.staleBadgeText}>
                      {summary.offline ? 'Offline (cache)' : 'Cache local'}
                    </Text>
                  </View>
                )}
                <Text style={styles.captionText} numberOfLines={2}>
                  {summary.aviso_data}
                </Text>
              </View>
            </Card>
          </TouchableOpacity>
        ) : null}

        <SectionLabel label="EXPLORAR E MONITORAR" />
        <Card style={styles.listCard}>
          <ListRow
            title="Postos mais baratos"
            subtitle="Postos próximos ordenados por preço (GPS)"
            icon="MapPin"
            onPress={() => navigation.navigate('CheapestStationsModal')}
            isFirst
          />
          <ListRow
            title="Histórico de preços e alertas"
            subtitle="Tendência e alerta de preço-limite"
            icon="TrendingDown"
            onPress={() => navigation.navigate('PriceHistoryModal')}
          />
          <ListRow
            title="Preços da região (ANP e clima)"
            subtitle="Comparar combustíveis e trocar município"
            icon="Fuel"
            onPress={() => navigation.navigate('RegionalPricesModal')}
          />
          <ListRow
            title="Mapa de locais visitados"
            subtitle="Postos e oficinas onde você já foi"
            icon="Map"
            onPress={() => navigation.navigate('VisitedPlacesMapModal')}
          />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { ...typography.h3, color: colors.textPrimary },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.sm },
  summaryCard: { gap: spacing.sm },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 4,
  },
  heroPrice: {
    ...typography.h1,
    color: colors.lime,
    includeFontPadding: false,
    lineHeight: 32,
    paddingVertical: 2,
  },
  heroUnit: {
    ...typography.caption,
    color: colors.textSecondary,
    includeFontPadding: false,
    marginLeft: 4,
  },
  weatherPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  weatherText: { ...typography.captionBold, color: colors.textPrimary },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  staleBadge: {
    backgroundColor: colors.amberDim,
    borderRadius: radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  staleBadgeText: {
    ...typography.captionBold,
    color: colors.amber,
    fontSize: 10,
  },
  captionText: { ...typography.caption, color: colors.textMuted, flex: 1 },
  bodyBoldText: { ...typography.bodyBold, color: colors.textPrimary },
  mutedText: { ...typography.caption, color: colors.textSecondary },
  retryBtn: {
    alignSelf: 'flex-start',
    backgroundColor: colors.lime,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginTop: 4,
  },
  retryBtnText: { ...typography.captionBold, color: colors.black },
  listCard: { padding: 0, overflow: 'hidden' },
});
