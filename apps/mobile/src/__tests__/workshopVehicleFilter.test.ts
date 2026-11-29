import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Maintenance, WorkshopRecord, WorkshopVisitRecord } from '@autogest/shared-types';
import { filtrarOficinasPorVeiculo } from '../services/workshopValidation';
import { WorkshopService } from '../services/workshopService';
import { DatabaseConnection } from '../database/DatabaseConnection';

function makeWorkshop(id: string, nome: string, favorita = false): WorkshopRecord {
  return {
    id,
    nome,
    favorita,
    criado_em: '2026-01-01T00:00:00.000Z',
    atualizado_em: '2026-01-01T00:00:00.000Z',
    excluido_em: null,
  };
}

function makeMaint(
  id: string,
  vehicleId: string,
  workshopId?: string | null,
  deletedAt?: string | null,
): Maintenance {
  return {
    id,
    vehicleId,
    type: 'preventiva',
    serviceType: 'troca_oleo',
    description: 'Troca de óleo',
    date: '2026-02-01',
    odometer: 10000,
    totalValue: 250,
    workshopId: workshopId ?? null,
    createdAt: '2026-02-01T00:00:00.000Z',
    updatedAt: '2026-02-01T00:00:00.000Z',
    deletedAt: deletedAt ?? null,
  };
}

function makeVisit(
  id: string,
  oficina_id: string,
  manutencao_id: string,
  excluido_em?: string | null,
): WorkshopVisitRecord {
  return {
    id,
    oficina_id,
    manutencao_id,
    data: '2026-02-01',
    criado_em: '2026-02-01T00:00:00.000Z',
    atualizado_em: '2026-02-01T00:00:00.000Z',
    excluido_em: excluido_em ?? null,
  };
}

describe('Oficinas — filtro derivado por veículo atendido', () => {
  it('filtra oficinas que atenderam um veículo e inclui oficinas sem atendimento apenas em "Todos"', () => {
    const oficinas = [
      makeWorkshop('of_1', 'Auto Center Civic', true),
      makeWorkshop('of_2', 'Mecânica Onix'),
      makeWorkshop('of_3', 'Oficina Sem Uso'),
    ];
    const manutencoes = [
      makeMaint('m_1', 'veh_civic', 'of_1'),
      makeMaint('m_2', 'veh_onix', 'of_2'),
    ];
    const atendimentos = [
      makeVisit('at_1', 'of_1', 'm_1'),
      makeVisit('at_2', 'of_2', 'm_2'),
    ];

    const todas = filtrarOficinasPorVeiculo(oficinas, atendimentos, manutencoes);
    assert.deepEqual(todas.map(o => o.id), ['of_1', 'of_2', 'of_3']);
    assert.deepEqual(todas.find(o => o.id === 'of_3')?.veiculosAtendidosIds, []);

    const civic = filtrarOficinasPorVeiculo(oficinas, atendimentos, manutencoes, {
      vehicleId: 'veh_civic',
    });
    assert.deepEqual(civic.map(o => o.id), ['of_1']);
  });

  it('ignora manutenções e atendimentos com soft delete', () => {
    const oficinas = [makeWorkshop('of_1', 'Oficina A')];
    const manutencoes = [
      makeMaint('m_del', 'veh_civic', 'of_1', '2026-03-01T00:00:00.000Z'),
      makeMaint('m_ok', 'veh_onix', null),
    ];
    const atendimentos = [
      makeVisit('at_1', 'of_1', 'm_del'),
      makeVisit('at_2', 'of_1', 'm_ok', '2026-03-01T00:00:00.000Z'),
    ];

    const civic = filtrarOficinasPorVeiculo(oficinas, atendimentos, manutencoes, {
      vehicleId: 'veh_civic',
    });
    const onix = filtrarOficinasPorVeiculo(oficinas, atendimentos, manutencoes, {
      vehicleId: 'veh_onix',
    });
    assert.equal(civic.length, 0);
    assert.equal(onix.length, 0);
  });

  it('considera vínculo direto via Maintenance.workshopId mesmo sem registro em atendimentos_oficina', () => {
    const oficinas = [makeWorkshop('of_1', 'Oficina A')];
    const manutencoes = [makeMaint('m_1', 'veh_civic', 'of_1')];

    const res = filtrarOficinasPorVeiculo(oficinas, [], manutencoes, { vehicleId: 'veh_civic' });
    assert.deepEqual(res.map(o => o.id), ['of_1']);
    assert.deepEqual(res[0].veiculosAtendidosIds, ['veh_civic']);
  });

  it('combina filtro por veículo com apenasFavoritas', () => {
    const oficinas = [
      makeWorkshop('of_1', 'Oficina Favorita', true),
      makeWorkshop('of_2', 'Oficina Comum', false),
    ];
    const manutencoes = [
      makeMaint('m_1', 'veh_civic', 'of_1'),
      makeMaint('m_2', 'veh_civic', 'of_2'),
    ];

    const res = filtrarOficinasPorVeiculo(oficinas, [], manutencoes, {
      vehicleId: 'veh_civic',
      apenasFavoritas: true,
    });
    assert.deepEqual(res.map(o => o.id), ['of_1']);
  });
});

describe('WorkshopService.listarOficinasComVeiculos', () => {
  beforeEach(async () => {
    const db = DatabaseConnection.getInstance();
    await db.saveTableData('oficinas', []);
    await db.saveTableData('atendimentos_oficina', []);
    await db.saveTableData('manutencoes', []);
  });

  it('consulta o banco local e retorna oficinas filtradas por veículo', async () => {
    const db = DatabaseConnection.getInstance();
    await db.saveTableData('oficinas', [
      makeWorkshop('of_1', 'Oficina Civic'),
      makeWorkshop('of_2', 'Oficina Onix'),
    ]);
    await db.saveTableData('manutencoes', [
      makeMaint('m_1', 'veh_civic', 'of_1'),
      makeMaint('m_2', 'veh_onix', 'of_2'),
    ]);

    const res = await WorkshopService.listarOficinasComVeiculos({ vehicleId: 'veh_civic' });
    assert.deepEqual(res.map(o => o.id), ['of_1']);
  });
});
