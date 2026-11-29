import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Expense, Maintenance, Refuel, Trip } from '@autogest/shared-types';
import { buildHistoryTimeline, HistorySourceData } from '../services/historyTimelineService';

const baseSource: HistorySourceData = {
  refuels: [
    {
      id: 'r1',
      vehicleId: 'v1',
      date: '2026-11-10T10:00:00.000Z',
      odometer: 45200,
      liters: 40,
      pricePerLiter: 6.1,
      totalValue: 244,
      fuelType: 'Gasolina',
      stationName: 'Posto Ipiranga',
      isFullTank: true,
      createdAt: '2026-11-10T10:00:00.000Z',
      updatedAt: '2026-11-10T10:00:00.000Z',
      deletedAt: null,
    } as Refuel,
    {
      id: 'r_del',
      vehicleId: 'v1',
      date: '2026-11-12T10:00:00.000Z',
      odometer: 45300,
      liters: 10,
      pricePerLiter: 6,
      totalValue: 60,
      fuelType: 'Gasolina',
      isFullTank: false,
      createdAt: '2026-11-12T10:00:00.000Z',
      updatedAt: '2026-11-12T10:00:00.000Z',
      deletedAt: '2026-11-12T11:00:00.000Z',
    } as Refuel,
  ],
  expenses: [
    {
      id: 'e1',
      vehicleId: 'v1',
      category: 'Lavagem',
      amount: 75,
      date: '2026-11-15T09:00:00.000Z',
      description: 'Lavagem completa',
      createdAt: '2026-11-15T09:00:00.000Z',
      updatedAt: '2026-11-15T09:00:00.000Z',
      deletedAt: null,
    } as Expense,
  ],
  maintenances: [
    {
      id: 'm1',
      vehicleId: 'v1',
      type: 'preventiva',
      serviceType: 'troca_oleo',
      description: 'Troca de óleo 5W30',
      date: '2026-11-20T14:00:00.000Z',
      odometer: 45500,
      totalValue: 320,
      workshop: 'Auto Center Paulista',
      createdAt: '2026-11-20T14:00:00.000Z',
      updatedAt: '2026-11-20T14:00:00.000Z',
      deletedAt: null,
    } as Maintenance,
  ],
  trips: [
    {
      id: 't1',
      vehicleId: 'v1',
      origin: 'São Paulo',
      destination: 'Campinas',
      startDate: '2026-11-18T08:00:00.000Z',
      startOdometer: 45400,
      status: 'finalizada',
      createdAt: '2026-11-18T08:00:00.000Z',
      updatedAt: '2026-11-18T10:00:00.000Z',
    } as Trip,
  ],
};

describe('Histórico unificado — buildHistoryTimeline', () => {
  it('combina registros ativos e ordena do mais recente para o mais antigo', () => {
    const items = buildHistoryTimeline(baseSource);
    assert.deepEqual(
      items.map(i => i.id),
      ['maint_m1', 'trip_t1', 'expense_e1', 'refuel_r1'],
    );
  });

  it('filtra por categoria selecionada', () => {
    assert.deepEqual(
      buildHistoryTimeline(baseSource, { filter: 'despesa' }).map(i => i.id),
      ['expense_e1'],
    );
    assert.deepEqual(
      buildHistoryTimeline(baseSource, { filter: 'viagem' }).map(i => i.id),
      ['trip_t1'],
    );
  });

  it('aplica busca textual ignorando acentos e maiúsculas', () => {
    const items = buildHistoryTimeline(baseSource, { searchQuery: 'oleo' });
    assert.deepEqual(items.map(i => i.id), ['maint_m1']);

    const byPlace = buildHistoryTimeline(baseSource, { searchQuery: 'ipiranga' });
    assert.deepEqual(byPlace.map(i => i.id), ['refuel_r1']);
  });

  it('retorna lista vazia quando fonte está vazia', () => {
    const items = buildHistoryTimeline({
      refuels: [],
      expenses: [],
      maintenances: [],
      trips: [],
    });
    assert.deepEqual(items, []);
  });
});
