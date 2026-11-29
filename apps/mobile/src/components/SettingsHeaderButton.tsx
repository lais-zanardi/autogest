import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { colors, radius } from '../theme';
import { Icon } from './Icon';

/**
 * Botão de Ajustes exibido no cabeçalho de todas as abas principais,
 * garantindo acesso direto a conta, preferências e backup com 1 toque.
 */
export const SettingsHeaderButton: React.FC = () => {
  const navigation = useNavigation<any>();

  return (
    <TouchableOpacity
      style={styles.button}
      onPress={() => navigation.navigate('SettingsModal')}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel="Abrir ajustes e perfil"
    >
      <Icon name="Settings" size={18} color={colors.textPrimary} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
