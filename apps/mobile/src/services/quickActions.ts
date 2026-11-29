import type { IconName } from '../components/Icon';

/**
 * Ações rápidas do FAB central (docs/ux/navigation.md — "Quick action").
 * Todas dependem de um veículo selecionado.
 */
export type QuickActionId = 'fueling' | 'ocr' | 'expense' | 'maintenance' | 'odometer';

export interface QuickActionDefinition {
  id: QuickActionId;
  title: string;
  subtitle: string;
  icon: IconName;
}

export interface QuickActionItem extends QuickActionDefinition {
  disabled: boolean;
}

export const QUICK_ACTIONS: readonly QuickActionDefinition[] = [
  {
    id: 'fueling',
    title: 'Novo abastecimento',
    subtitle: 'Litros, valor e hodômetro',
    icon: 'Fuel',
  },
  {
    id: 'ocr',
    title: 'Escanear cupom',
    subtitle: 'Preenche pelo comprovante (revise antes de salvar)',
    icon: 'ScanLine',
  },
  {
    id: 'expense',
    title: 'Nova despesa',
    subtitle: 'Lavagem, seguro, impostos e outros',
    icon: 'Receipt',
  },
  {
    id: 'maintenance',
    title: 'Nova manutenção',
    subtitle: 'Serviço realizado ou preventivo',
    icon: 'Wrench',
  },
  {
    id: 'odometer',
    title: 'Atualizar hodômetro',
    subtitle: 'Registrar a quilometragem atual',
    icon: 'Gauge',
  },
];

/**
 * Retorna as ações rápidas na ordem de exibição, desabilitadas quando não há
 * veículo selecionado (nenhum registro pode ser criado sem veículo).
 */
export function getQuickActions(hasSelectedVehicle: boolean): QuickActionItem[] {
  return QUICK_ACTIONS.map(action => ({ ...action, disabled: !hasSelectedVehicle }));
}
