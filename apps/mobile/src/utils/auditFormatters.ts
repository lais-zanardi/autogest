import { formatarDataColeta } from './formatters';

const ENTITY_LABELS: Record<string, string> = {
  veiculos: 'Veículo',
  abastecimentos: 'Abastecimento',
  despesas: 'Despesa',
  manutencoes: 'Manutenção',
  custos_fixos: 'Custo fixo',
  orcamentos: 'Orçamento',
  backup: 'Backup de segurança',
  regras_manutencao: 'Regra preventiva',
};

const ACTION_VERBS: Record<string, string> = {
  criacao: 'registrado',
  edicao: 'alterado',
  exclusao: 'removido',
  geracao_backup: 'criado',
  restauracao_backup: 'restaurado',
};

const FIELD_LABELS: Record<string, string> = {
  model: 'Modelo',
  plate: 'Placa',
  name: 'Apelido',
  year: 'Ano',
  odometer: 'Hodômetro',
  currentOdometer: 'Hodômetro atual',
  liters: 'Litros',
  pricePerLiter: 'Preço por litro',
  totalValue: 'Valor total',
  fuelType: 'Combustível',
  stationName: 'Posto',
  isFullTank: 'Tanque cheio',
  description: 'Descrição',
  category: 'Categoria',
  amount: 'Valor',
  monthlyAmount: 'Valor mensal',
  date: 'Data',
  type: 'Tipo',
  serviceType: 'Serviço',
  workshop: 'Oficina',
  notes: 'Observações',
  limitAmount: 'Limite mensal',
};

/**
 * Gera um título amigável para o evento do histórico de atividades,
 * sem expor nomes técnicos de tabelas nem UUIDs.
 */
export function formatAuditTitle(entidade: string, acao: string): string {
  const entityLabel = ENTITY_LABELS[entidade] || 'Registro';
  const verb = ACTION_VERBS[acao];
  return verb ? `${entityLabel} ${verb}` : entityLabel;
}

export function formatAuditFieldLabel(key: string): string {
  return FIELD_LABELS[key] || key.replace(/_/g, ' ');
}

export function formatAuditFieldValue(value: unknown): string {
  if (value === undefined || value === null || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Sim' : 'Não';
  if (typeof value === 'number') return value.toLocaleString('pt-BR');
  if (typeof value === 'string') {
    if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
      return formatarDataColeta(value);
    }
    return value;
  }
  return 'Atualizado';
}
