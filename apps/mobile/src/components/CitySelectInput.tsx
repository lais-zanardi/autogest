import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { colors, spacing, radius, typography } from '../theme';
import { Icon } from './Icon';
import {
  AnpMunicipality,
  searchMunicipalities,
} from '../services/municipalityService';

interface CitySelectInputProps {
  value: string;
  onSelect: (city: AnpMunicipality) => void;
  onUseCurrentLocation?: () => void;
  locatingGps?: boolean;
  placeholder?: string;
  label?: string;
}

/**
 * Campo de seleção de município monitorado pela ANP com autocomplete (typeahead)
 * insensível a acentos e opção de usar localização atual por GPS.
 */
export const CitySelectInput: React.FC<CitySelectInputProps> = ({
  value,
  onSelect,
  onUseCurrentLocation,
  locatingGps = false,
  placeholder = 'Buscar município (ex: Campinas)',
  label,
}) => {
  const [query, setQuery] = useState(value);
  const [isOpen, setIsOpen] = useState(false);

  // Mantém o texto sincronizado quando o valor externo muda (ex.: carregamento de preferências ou GPS)
  React.useEffect(() => {
    setQuery(value);
  }, [value]);

  const suggestions = useMemo(() => searchMunicipalities(query, 8), [query]);

  const handleSelectCity = (city: AnpMunicipality) => {
    setQuery(city.nome);
    setIsOpen(false);
    onSelect(city);
  };

  const handleClear = () => {
    setQuery('');
    setIsOpen(true);
  };

  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}

      <View style={[styles.inputBox, isOpen && styles.inputBoxFocused]}>
        <Icon name="Search" size={16} color={colors.textMuted} />
        <TextInput
          style={styles.input}
          value={query}
          onChangeText={text => {
            setQuery(text);
            if (!isOpen) setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          autoCorrect={false}
          accessibilityLabel="Buscar município"
        />
        {query.length > 0 && (
          <TouchableOpacity
            onPress={handleClear}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Limpar município"
          >
            <Icon name="X" size={16} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {isOpen && (
        <View style={styles.dropdown}>
          {onUseCurrentLocation && (
            <TouchableOpacity
              style={styles.gpsRow}
              onPress={() => {
                setIsOpen(false);
                onUseCurrentLocation();
              }}
              disabled={locatingGps}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Usar minha localização atual"
            >
              {locatingGps ? (
                <ActivityIndicator size="small" color={colors.lime} />
              ) : (
                <Icon name="MapPin" size={15} color={colors.lime} />
              )}
              <Text style={styles.gpsText}>Usar minha localização atual (GPS)</Text>
            </TouchableOpacity>
          )}

          <Text style={styles.dropdownLabel}>
            {query.trim().length < 2 ? 'PRINCIPAIS CIDADES' : 'SUGESTÕES'}
          </Text>

          {suggestions.length === 0 ? (
            <View style={styles.emptyRow}>
              <Text style={styles.emptyText}>
                Nenhum município coberto encontrado para "{query.trim()}".
              </Text>
            </View>
          ) : (
            suggestions.map((city, idx) => (
              <TouchableOpacity
                key={`${city.nome}-${city.uf}`}
                style={[styles.optionRow, idx === 0 && styles.optionRowFirst]}
                onPress={() => handleSelectCity(city)}
                activeOpacity={0.75}
                accessibilityRole="button"
              >
                <Text style={styles.optionText}>
                  {city.nome} <Text style={styles.optionUf}>({city.uf})</Text>
                </Text>
                <Icon name="ChevronRight" size={14} color={colors.textMuted} />
              </TouchableOpacity>
            ))
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs },
  label: { ...typography.sectionLabel, color: colors.textMuted },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    height: 44,
  },
  inputBoxFocused: {
    borderColor: colors.lime,
  },
  input: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 1,
  },
  dropdown: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    overflow: 'hidden',
    marginTop: 2,
  },
  gpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.limeDim,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  gpsText: { ...typography.captionBold, color: colors.lime },
  dropdownLabel: {
    ...typography.sectionLabel,
    color: colors.textMuted,
    fontSize: 10,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: 4,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  optionRowFirst: { borderTopWidth: 0 },
  optionText: { ...typography.body, color: colors.textPrimary },
  optionUf: { ...typography.caption, color: colors.textSecondary },
  emptyRow: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  emptyText: { ...typography.caption, color: colors.textSecondary },
});
