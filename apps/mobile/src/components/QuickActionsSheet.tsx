import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, Pressable } from 'react-native';
import { colors, spacing, radius, typography } from '../theme';
import { Icon } from './Icon';
import { getQuickActions, QuickActionId } from '../services/quickActions';

interface QuickActionsSheetProps {
  visible: boolean;
  hasSelectedVehicle: boolean;
  vehicleLabel?: string | null;
  onSelect: (action: QuickActionId) => void;
  onClose: () => void;
  onGoToVehicle: () => void;
}

/**
 * Bottom sheet das ações rápidas abertas pelo FAB central.
 */
export const QuickActionsSheet: React.FC<QuickActionsSheetProps> = ({
  visible,
  hasSelectedVehicle,
  vehicleLabel,
  onSelect,
  onClose,
  onGoToVehicle,
}) => {
  const actions = getQuickActions(hasSelectedVehicle);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Fechar ações rápidas" />
      <View style={styles.sheet} accessibilityViewIsModal>
        <View style={styles.handle} />
        <Text style={styles.eyebrow}>REGISTRAR</Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {hasSelectedVehicle && vehicleLabel ? vehicleLabel : 'Nenhum veículo selecionado'}
        </Text>

        {!hasSelectedVehicle && (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              Cadastre ou selecione um veículo para registrar abastecimentos, despesas e manutenções.
            </Text>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={onGoToVehicle}
              activeOpacity={0.8}
              accessibilityRole="button"
            >
              <Text style={styles.emptyBtnText}>Ir para Veículo</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.list}>
          {actions.map((action, index) => (
            <TouchableOpacity
              key={action.id}
              style={[styles.row, index === 0 && styles.rowFirst, action.disabled && styles.rowDisabled]}
              onPress={() => onSelect(action.id)}
              disabled={action.disabled}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityState={{ disabled: action.disabled }}
              accessibilityLabel={action.title}
              accessibilityHint={action.subtitle}
            >
              <View style={styles.iconCircle}>
                <Icon name={action.icon} size={18} color={colors.lime} />
              </View>
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>{action.title}</Text>
                <Text style={styles.rowSubtitle} numberOfLines={1}>
                  {action.subtitle}
                </Text>
              </View>
              <Icon name="ChevronRight" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  sheet: {
    backgroundColor: colors.surfaceRaised,
    borderTopLeftRadius: radius.surface,
    borderTopRightRadius: radius.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
  },
  eyebrow: {
    ...typography.sectionLabel,
    color: colors.lime,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
    marginBottom: spacing.md,
  },
  emptyBox: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  emptyText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  emptyBtn: {
    alignSelf: 'flex-start',
    backgroundColor: colors.lime,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  emptyBtnText: {
    ...typography.captionBold,
    color: colors.black,
  },
  list: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  rowFirst: {
    borderTopWidth: 0,
  },
  rowDisabled: {
    opacity: 0.4,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.limeDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  rowSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
