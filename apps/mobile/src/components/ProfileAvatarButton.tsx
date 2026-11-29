import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAppStore } from '../store/useAppStore';
import { colors } from '../theme';
import { getUserInitials } from '../utils/userInitials';

/**
 * Avatar compacto do header que abre "Perfil e Ajustes".
 * Substitui a antiga aba Ajustes da barra inferior.
 */
export const ProfileAvatarButton: React.FC = () => {
  const { user } = useAppStore();
  const navigation = useNavigation<any>();

  return (
    <TouchableOpacity
      style={styles.avatar}
      onPress={() => navigation.navigate('SettingsModal')}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel="Abrir perfil e ajustes"
    >
      <Text style={styles.initials}>{getUserInitials(user?.name)}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: colors.lime,
    fontSize: 14,
    fontWeight: '800',
  },
});
