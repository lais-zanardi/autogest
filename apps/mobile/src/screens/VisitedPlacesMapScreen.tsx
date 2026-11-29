import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Alert,
  Image,
} from 'react-native';
import { GroupedVisitedPlace } from '@autogest/shared-types';
import { colors, spacing, radius, typography } from '../theme';
import { Icon } from '../components/Icon';
import { VisitedPlacesService } from '../services/visitedPlacesService';
import {
  LEGENDA_MAPA_LOCAIS,
  MENSAGEM_MAPA_VAZIO,
} from '../services/visitedPlacesDomain';
import { montarUrlMapaRota } from '../services/cheapestStationsDomain';
import { formatarDataColeta } from '../utils/formatters';

interface VisitedPlacesMapScreenProps {
  onClose: () => void;
}

const MAP_HEIGHT = 270;
const TILE_SIZE = 256;

function latLonToWorldPx(lat: number, lon: number, zoom: number): { x: number; y: number } {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const x = ((lon + 180) / 360) * scale;
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const latRad = (clampedLat * Math.PI) / 180;
  const y =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * scale;
  return { x, y };
}

export const VisitedPlacesMapScreen: React.FC<VisitedPlacesMapScreenProps> = ({ onClose }) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [locais, setLocais] = useState<GroupedVisitedPlace[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(13);
  const [canvasWidth, setCanvasWidth] = useState<number>(360);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const agrupados = await VisitedPlacesService.listarLocaisAgrupados();
        if (!active) return;
        setLocais(agrupados);
        setSelectedId(agrupados[0]?.id || null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const selectedPlace = useMemo(
    () => locais.find(l => l.id === selectedId) || locais[0] || null,
    [locais, selectedId],
  );

  // Centraliza o mapa no local selecionado (ou centro de São José dos Campos)
  const mapCenter = useMemo(() => {
    if (selectedPlace) {
      return { lat: selectedPlace.latitude, lon: selectedPlace.longitude };
    }
    if (locais.length === 0) return { lat: -23.1896, lon: -45.8841 };
    const lats = locais.map(l => l.latitude);
    const lons = locais.map(l => l.longitude);
    return {
      lat: (Math.min(...lats) + Math.max(...lats)) / 2,
      lon: (Math.min(...lons) + Math.max(...lons)) / 2,
    };
  }, [locais, selectedPlace]);

  // Calcula os tiles CartoDB Dark Matter e a projeção Web Mercator exata dos marcadores
  const mapProjection = useMemo(() => {
    const centerWorld = latLonToWorldPx(mapCenter.lat, mapCenter.lon, zoom);
    const originX = centerWorld.x - canvasWidth / 2;
    const originY = centerWorld.y - MAP_HEIGHT / 2;

    const maxTileIdx = Math.pow(2, zoom) - 1;
    const minTileX = Math.max(0, Math.floor(originX / TILE_SIZE));
    const maxTileX = Math.min(maxTileIdx, Math.floor((originX + canvasWidth) / TILE_SIZE));
    const minTileY = Math.max(0, Math.floor(originY / TILE_SIZE));
    const maxTileY = Math.min(maxTileIdx, Math.floor((originY + MAP_HEIGHT) / TILE_SIZE));

    const tiles: { key: string; baseUri: string; refUri: string; left: number; top: number }[] = [];
    for (let tx = minTileX; tx <= maxTileX; tx++) {
      for (let ty = minTileY; ty <= maxTileY; ty++) {
        tiles.push({
          key: `${zoom}_${tx}_${ty}`,
          baseUri: `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/${zoom}/${ty}/${tx}`,
          refUri: `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/${zoom}/${ty}/${tx}`,
          left: tx * TILE_SIZE - originX,
          top: ty * TILE_SIZE - originY,
        });
      }
    }

    const markers = locais.map(local => {
      const pt = latLonToWorldPx(local.latitude, local.longitude, zoom);
      const x = pt.x - originX;
      const y = pt.y - originY;
      const visible = x >= -24 && x <= canvasWidth + 24 && y >= -24 && y <= MAP_HEIGHT + 24;
      return { local, x, y, visible };
    });

    return { tiles, markers };
  }, [locais, mapCenter, zoom, canvasWidth]);

  const handleAbrirNoMapa = async (place: GroupedVisitedPlace) => {
    const url = montarUrlMapaRota(place.latitude, place.longitude, place.nome);
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Mapas indisponível', 'Não foi possível abrir o aplicativo de mapas do aparelho.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.iconButton} accessibilityLabel="Voltar">
          <Icon name="ChevronLeft" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mapa de locais</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Legenda acessível com ícone e cor distintos (US36.3 & US36.5) */}
        <View style={styles.legendRow}>
          {(['posto', 'oficina'] as const).map(tipo => {
            const item = LEGENDA_MAPA_LOCAIS[tipo];
            return (
              <View key={tipo} style={styles.legendItem}>
                <View style={[styles.legendBadge, { backgroundColor: item.cor }]}>
                  <Icon name={item.icone} size={13} color={colors.background} />
                </View>
                <Text style={styles.legendText}>{item.rotulo}</Text>
              </View>
            );
          })}
        </View>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.lime} />
            <Text style={styles.mutedText}>Carregando locais visitados...</Text>
          </View>
        ) : locais.length === 0 ? (
          /* Estado vazio com texto exato da US36.4 */
          <View style={styles.emptyCard}>
            <Icon name="MapPin" size={28} color={colors.textSecondary} />
            <Text style={styles.emptyTitle}>Nenhum local registrado</Text>
            <Text style={styles.emptyDescription}>{MENSAGEM_MAPA_VAZIO}</Text>
          </View>
        ) : (
          <>
            {/* Mapa cartográfico escuro (CartoDB Dark Matter) com projeção Mercator exata */}
            <View
              style={styles.mapCanvas}
              onLayout={e => {
                const w = e.nativeEvent.layout.width;
                if (w > 0 && Math.abs(w - canvasWidth) > 1) {
                  setCanvasWidth(w);
                }
              }}
            >
              {/* Tiles reais do mapa geográfico (Esri World Dark Gray Base + Reference) */}
              {mapProjection.tiles.map(tile => (
                <React.Fragment key={tile.key}>
                  <Image
                    source={{ uri: tile.baseUri }}
                    style={{
                      position: 'absolute',
                      left: tile.left,
                      top: tile.top,
                      width: TILE_SIZE,
                      height: TILE_SIZE,
                    }}
                    resizeMode="cover"
                  />
                  <Image
                    source={{ uri: tile.refUri }}
                    style={{
                      position: 'absolute',
                      left: tile.left,
                      top: tile.top,
                      width: TILE_SIZE,
                      height: TILE_SIZE,
                    }}
                    resizeMode="cover"
                  />
                </React.Fragment>
              ))}

              {/* Badges superiores de contexto */}
              <View style={styles.mapHeaderRow}>
                <View style={styles.mapLocationBadge}>
                  <Icon name="MapPin" size={12} color={colors.lime} />
                  <Text style={styles.mapLocationBadgeText} numberOfLines={1}>
                    {selectedPlace?.nome || 'Mapa Geográfico'}
                  </Text>
                </View>
                <View style={styles.zoomControls}>
                  <TouchableOpacity
                    style={styles.zoomBtn}
                    onPress={() => setZoom(z => Math.min(16, z + 1))}
                    accessibilityLabel="Aproximar mapa"
                  >
                    <Text style={styles.zoomBtnText}>+</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.zoomBtn}
                    onPress={() => setZoom(z => Math.max(10, z - 1))}
                    accessibilityLabel="Afastar mapa"
                  >
                    <Text style={styles.zoomBtnText}>−</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {mapProjection.markers
                .filter(m => m.visible)
                .map(({ local, x, y }) => {
                  const cfg = LEGENDA_MAPA_LOCAIS[local.tipo];
                  const isSelected = selectedPlace?.id === local.id;
                  return (
                    <TouchableOpacity
                      key={local.id}
                      style={[
                        styles.marker,
                        {
                          left: x,
                          top: y,
                          backgroundColor: cfg.cor,
                          borderColor: isSelected ? colors.textPrimary : colors.background,
                          zIndex: isSelected ? 20 : 10,
                          transform: [{ scale: isSelected ? 1.2 : 1 }],
                        },
                      ]}
                      onPress={() => setSelectedId(local.id)}
                      accessibilityLabel={`${cfg.rotulo}: ${local.nome}`}
                    >
                      <Icon name={cfg.icone} size={14} color={colors.background} />
                    </TouchableOpacity>
                  );
                })}
            </View>

            {/* Dica explicativa do mapa */}
            <View style={styles.mapTipCard}>
              <Icon name="Navigation" size={13} color={colors.textSecondary} />
              <Text style={styles.mapTipText}>
                Toque nos marcadores para detalhes ou use o botão abaixo para abrir a rota em tempo real no Google Maps ou Waze.
              </Text>
            </View>

            {/* Cartão do marcador selecionado: nome, número de visitas e última data */}
            {selectedPlace ? (
              <View style={styles.detailCard}>
                <View style={styles.detailHeader}>
                  <View
                    style={[
                      styles.legendBadge,
                      { backgroundColor: LEGENDA_MAPA_LOCAIS[selectedPlace.tipo].cor },
                    ]}
                  >
                    <Icon
                      name={LEGENDA_MAPA_LOCAIS[selectedPlace.tipo].icone}
                      size={14}
                      color={colors.background}
                    />
                  </View>
                  <View style={styles.detailInfo}>
                    <Text style={styles.detailTitle}>{selectedPlace.nome}</Text>
                    <Text style={styles.mutedText}>
                      {LEGENDA_MAPA_LOCAIS[selectedPlace.tipo].rotulo}
                    </Text>
                  </View>
                </View>

                <View style={styles.statsRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.sectionLabel}>VISITAS</Text>
                    <Text style={styles.statValue}>{selectedPlace.visitas}</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.sectionLabel}>ÚLTIMA DATA</Text>
                    <Text style={styles.statValue}>
                      {formatarDataColeta(selectedPlace.ultimaData)}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.routeBtn}
                  onPress={() => handleAbrirNoMapa(selectedPlace)}
                  activeOpacity={0.8}
                >
                  <Icon name="Navigation" size={15} color={colors.background} />
                  <Text style={styles.routeBtnText}>Abrir rota no Google Maps / Waze</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {/* Lista resumida de locais agrupados */}
            <Text style={styles.sectionLabel}>LOCAIS VISITADOS ({locais.length})</Text>
            <View style={styles.listCard}>
              {locais.map((local, idx) => {
                const cfg = LEGENDA_MAPA_LOCAIS[local.tipo];
                const isSelected = selectedPlace?.id === local.id;
                return (
                  <TouchableOpacity
                    key={local.id}
                    style={[
                      styles.listRow,
                      idx === locais.length - 1 && styles.listRowLast,
                      isSelected && styles.listRowSelected,
                    ]}
                    onPress={() => setSelectedId(local.id)}
                  >
                    <View style={[styles.legendBadge, { backgroundColor: cfg.cor }]}>
                      <Icon name={cfg.icone} size={13} color={colors.background} />
                    </View>
                    <View style={styles.detailInfo}>
                      <Text style={styles.rowTitle}>{local.nome}</Text>
                      <Text style={styles.mutedText}>
                        {local.visitas} {local.visitas === 1 ? 'visita' : 'visitas'} · Última em{' '}
                        {formatarDataColeta(local.ultimaData)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}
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
  headerSpacer: { width: 36 },
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  legendBadge: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendText: { ...typography.caption, color: colors.textPrimary },
  centerBox: { paddingVertical: spacing.xl, alignItems: 'center', gap: spacing.sm },
  mutedText: { ...typography.caption, color: colors.textSecondary },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyTitle: { ...typography.bodyBold, color: colors.textPrimary },
  emptyDescription: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
  mapCanvas: {
    height: MAP_HEIGHT,
    backgroundColor: '#121517',
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    position: 'relative',
  },
  mapTileBackground: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.38,
  },
  mapDarkOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(18, 21, 23, 0.45)',
  },
  roadMain: {
    position: 'absolute',
    left: '-20%',
    right: '-20%',
    top: '48%',
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    transform: [{ rotate: '-8deg' }],
  },
  mapHeaderRow: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 10,
  },
  mapLocationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(18, 21, 23, 0.9)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    maxWidth: '72%',
  },
  mapLocationBadgeText: {
    ...typography.captionBold,
    fontSize: 11,
    color: colors.textPrimary,
    flexShrink: 1,
  },
  zoomControls: {
    flexDirection: 'row',
    gap: 4,
  },
  zoomBtn: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: 'rgba(18, 21, 23, 0.9)',
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomBtnText: {
    ...typography.bodyBold,
    fontSize: 15,
    lineHeight: 18,
    color: colors.lime,
    includeFontPadding: false,
  },
  mapTipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  mapTipText: {
    ...typography.caption,
    fontSize: 11,
    color: colors.textSecondary,
    flex: 1,
  },
  gridLineH1: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '33%',
    height: 1,
    backgroundColor: colors.borderSubtle,
  },
  gridLineH2: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '66%',
    height: 1,
    backgroundColor: colors.borderSubtle,
  },
  gridLineV1: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '33%',
    width: 1,
    backgroundColor: colors.borderSubtle,
  },
  gridLineV2: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '66%',
    width: 1,
    backgroundColor: colors.borderSubtle,
  },
  marker: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: radius.full,
    marginLeft: -16,
    marginTop: -16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  detailCard: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  detailHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  detailInfo: { flex: 1, gap: 2 },
  detailTitle: { ...typography.bodyBold, color: colors.textPrimary },
  statsRow: { flexDirection: 'row', gap: spacing.sm },
  statBox: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.sm,
    gap: 4,
  },
  sectionLabel: { ...typography.sectionLabel, color: colors.textMuted },
  statValue: { ...typography.h3, color: colors.textPrimary },
  routeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.lime,
    borderRadius: radius.md,
    height: 42,
  },
  routeBtnText: { ...typography.captionBold, color: colors.background },
  listCard: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  listRowLast: { borderBottomWidth: 0 },
  listRowSelected: { opacity: 1 },
  rowTitle: { ...typography.bodyBold, color: colors.textPrimary },
});
