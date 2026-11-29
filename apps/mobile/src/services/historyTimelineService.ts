import { Expense, Maintenance, Refuel, Trip } from '@autogest/shared-types';
import { FuelingService } from './fuelingService';
import { ExpenseService } from './expenseService';
import { MaintenanceService } from './maintenanceService';
import { TripService } from './tripService';

export type HistoryRecordKind = 'abastecimento' | 'despesa' | 'manutencao' | 'viagem';
export type HistoryFilterType = 'todos' | HistoryRecordKind;

export interface HistoryTimelineItem {
  id: string;
  kind: HistoryRecordKind;
  date: string;
  title: string;
  subtitle: string;
  amountReais: number | null;
  odometerKm: number | null;
  raw: Refuel | Expense | Maintenance | Trip;
}

export interface HistorySourceData {
  refuels: Refuel[];
  expenses: Expense[];
  maintenances: Maintenance[];
  trips: Trip[];
}

function normalizeSearch(value?: string | null): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function toTimestamp(dateStr: string): number {
  const ts = new Date(dateStr).getTime();
  return Number.isFinite(ts) ? ts : 0;
}

/**
 * Normaliza, filtra e ordena (mais recente primeiro) os registros de um veículo
 * para exibição na aba Histórico.
 */
export function buildHistoryTimeline(
  source: HistorySourceData,
  options?: {
    filter?: HistoryFilterType;
    searchQuery?: string;
  },
): HistoryTimelineItem[] {
  const items: HistoryTimelineItem[] = [];

  for (const r of source.refuels || []) {
    if (r.deletedAt || (r as any).excluido_em) continue;
    items.push({
      id: `refuel_${r.id}`,
      kind: 'abastecimento',
      date: r.date,
      title: r.stationName?.trim() || `Abastecimento (${r.fuelType})`,
      subtitle: `${r.fuelType} • ${Number(r.liters || 0).toFixed(1).replace('.', ',')} L`,
      amountReais: Number(r.totalValue || 0),
      odometerKm: Number.isFinite(Number(r.odometer)) ? Number(r.odometer) : null,
      raw: r,
    });
  }

  for (const e of source.expenses || []) {
    if (e.deletedAt || (e as any).excluido_em) continue;
    items.push({
      id: `expense_${e.id}`,
      kind: 'despesa',
      date: e.date,
      title: e.description?.trim() || e.category,
      subtitle: e.category,
      amountReais: Number(e.amount || 0),
      odometerKm: null,
      raw: e,
    });
  }

  for (const m of source.maintenances || []) {
    if (m.deletedAt || (m as any).excluido_em) continue;
    items.push({
      id: `maint_${m.id}`,
      kind: 'manutencao',
      date: m.date,
      title: m.description?.trim() || 'Manutenção',
      subtitle: m.workshop?.trim() ? `${m.type} • ${m.workshop.trim()}` : m.type,
      amountReais: Number(m.totalValue || 0),
      odometerKm: Number.isFinite(Number(m.odometer)) ? Number(m.odometer) : null,
      raw: m,
    });
  }

  for (const t of source.trips || []) {
    if ((t as any).deletedAt || (t as any).excluido_em) continue;
    const isActive = t.status === 'em_andamento';
    items.push({
      id: `trip_${t.id}`,
      kind: 'viagem',
      date: t.startDate,
      title: `${t.origin} → ${t.destination}`,
      subtitle: isActive ? 'Viagem em andamento' : 'Viagem concluída',
      amountReais: null,
      odometerKm: Number.isFinite(Number(t.startOdometer)) ? Number(t.startOdometer) : null,
      raw: t,
    });
  }

  const filter = options?.filter || 'todos';
  const query = normalizeSearch(options?.searchQuery);

  return items
    .filter(item => filter === 'todos' || item.kind === filter)
    .filter(item => {
      if (!query) return true;
      const haystack = normalizeSearch(`${item.title} ${item.subtitle}`);
      return haystack.includes(query);
    })
    .sort((a, b) => toTimestamp(b.date) - toTimestamp(a.date));
}

export class HistoryTimelineService {
  static async loadForVehicle(vehicleId: string): Promise<HistorySourceData> {
    const [refuels, expenses, maintenances, trips] = await Promise.all([
      FuelingService.listRefuels(vehicleId),
      ExpenseService.listByVehicle(vehicleId),
      MaintenanceService.listByVehicle(vehicleId),
      TripService.listarViagens(vehicleId),
    ]);

    return { refuels, expenses, maintenances, trips };
  }
}
