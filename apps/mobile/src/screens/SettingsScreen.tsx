import React from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SyncStatusBadge } from '../components/SyncStatusBadge';
import { TutorialService } from '../services/tutorialService';
import { useAppStore } from '../store/useAppStore';
import { useTheme, spacing } from '../theme';
import { Icon } from '../components/Icon';
import { DemoSection } from '../components/DemoSection';
import { Card, ListRow, SectionLabel, Button, IconButton } from '../components/ui';
import { getUserInitials } from '../utils/userInitials';

interface SettingsScreenProps {
  onClose: () => void;
}

/**
 * Perfil & Ajustes — somente configurações de conta e do aplicativo.
 * Features de uso (consumo, postos, oficinas, etc.) vivem em suas casas canônicas
 * (Análises, Veículo, Histórico e Combustível & Postos). Ver docs/ux/navigation.md.
 */
export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onClose }) => {
  const { colors, typography } = useTheme();
  const { user, logout } = useAppStore();
  const navigation = useNavigation<any>();

  return (
    <SafeAreaView style={[styles.screenContainer, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.settingsScroll}>
        <View style={styles.settingsHeader}>
          <View style={styles.headerRow}>
            <Text style={[typography.h2, { color: colors.textPrimary }]}>Perfil e Ajustes</Text>
            <IconButton icon="X" size={18} onPress={onClose} accessibilityLabel="Fechar ajustes" />
          </View>
          <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
            Conta, preferências e segurança dos dados
          </Text>
        </View>

        {/* Card do Usuário */}
        <Card style={styles.profileCard}>
          <View style={[styles.avatarCircle, { backgroundColor: colors.lime }]}>
            <Text style={[styles.avatarText, { color: colors.black }]}>
              {getUserInitials(user?.name)}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={[typography.bodyBold, { color: colors.textPrimary }]}>
              {user?.name || 'Motorista AutoGest'}
            </Text>
            {user?.email ? (
              <Text style={[typography.caption, { color: colors.textSecondary }]}>{user.email}</Text>
            ) : null}
          </View>
        </Card>

        {/* Card de Sincronização em Nuvem (US02.6) */}
        <SyncStatusBadge variant="card" />

        <SectionLabel label="PREFERÊNCIAS" />
        <Card style={styles.cardGroup}>
          <ListRow
            title="Preferências gerais"
            subtitle="Unidades, notificações e biometria"
            icon={<Icon name="Settings" size={18} color={colors.textSecondary} />}
            onPress={() => navigation.navigate('PreferencesModal')}
            isFirst
          />
          <ListRow
            title="Resumo mensal por e-mail"
            subtitle="Receber gastos, consumo e km do mês"
            icon={<Icon name="Mail" size={18} color={colors.textSecondary} />}
            onPress={() => navigation.navigate('MonthlySummaryEmailModal')}
          />
        </Card>

        <SectionLabel label="DADOS E SEGURANÇA" />
        <Card style={styles.cardGroup}>
          <ListRow
            title="Criar backup local (.agbak)"
            subtitle="Exportar banco criptografado localmente"
            icon={<Icon name="Lock" size={18} color={colors.textSecondary} />}
            onPress={() => navigation.navigate('CreateBackupModal')}
            isFirst
          />
          <ListRow
            title="Restaurar backup (.agbak)"
            subtitle="Restaurar a partir de arquivo local"
            icon={<Icon name="Download" size={18} color={colors.textSecondary} />}
            onPress={() => navigation.navigate('RestoreBackupModal')}
          />
          <ListRow
            title="Histórico de alterações"
            subtitle="Auditoria e trilha de eventos"
            icon={<Icon name="FileText" size={18} color={colors.textSecondary} />}
            onPress={() => navigation.navigate('AuditHistoryModal')}
          />
        </Card>

        {/* Seção de Demonstração (restrita a builds __DEV__ com DEMO_MODE=true) */}
        {typeof __DEV__ !== 'undefined' && __DEV__ && process.env.DEMO_MODE === 'true' ? (
          <DemoSection />
        ) : null}

        <SectionLabel label="AJUDA E SOBRE" />
        <Card style={styles.cardGroup}>
          <ListRow
            title="Rever tutorial"
            subtitle="Apresentação guiada de funcionalidades"
            icon={<Icon name="Target" size={18} color={colors.textSecondary} />}
            onPress={() => {
              onClose();
              TutorialService.startTour().catch(() => {});
            }}
            isFirst
          />
          <ListRow
            title="Termos e privacidade"
            subtitle="Política de privacidade e uso local"
            icon={<Icon name="FileText" size={18} color={colors.textSecondary} />}
          />
          <ListRow
            title="AutoGest Mobile"
            subtitle="Versão 1.0.0 (Build 42)"
            value="v1.0.0"
            icon={<Icon name="Shield" size={18} color={colors.textSecondary} />}
          />
        </Card>

        <View style={styles.logoutWrapper}>
          <Button
            label="Encerrar sessão"
            variant="ghost"
            onPress={() => logout()}
            icon={<Icon name="LogOut" size={18} color={colors.error} />}
            labelStyle={{ color: colors.error }}
          />
        </View>

        <View style={styles.footerNote}>
          <Text style={[typography.caption, { color: colors.textMuted, textAlign: 'center' }]}>
            AutoGest v1.0.0 • Gestão Inteligente de Veículos
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
  },
  settingsScroll: {
    padding: spacing.lg,
    paddingBottom: 40,
  },
  settingsHeader: {
    marginBottom: spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  cardGroup: {
    padding: 0,
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '800',
  },
  profileInfo: {
    flex: 1,
  },
  logoutWrapper: {
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  footerNote: {
    marginTop: spacing.md,
    alignItems: 'center',
  },
});
