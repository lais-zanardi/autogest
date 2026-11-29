import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatAuditTitle,
  formatAuditFieldLabel,
  formatAuditFieldValue,
} from '../utils/auditFormatters';

describe('Histórico de Atividades — auditFormatters', () => {
  it('traduz entidade e ação para título amigável sem expor nomes de tabela', () => {
    assert.equal(formatAuditTitle('abastecimentos', 'edicao'), 'Abastecimento alterado');
    assert.equal(formatAuditTitle('veiculos', 'criacao'), 'Veículo registrado');
    assert.equal(formatAuditTitle('backup', 'restauracao_backup'), 'Backup de segurança restaurado');
    assert.equal(formatAuditTitle('tabela_desconhecida', 'acao_x'), 'Registro');
  });

  it('traduz chaves conhecidas e formata valores sem JSON.stringify', () => {
    assert.equal(formatAuditFieldLabel('odometer'), 'Hodômetro');
    assert.equal(formatAuditFieldValue(true), 'Sim');
    assert.equal(formatAuditFieldValue(false), 'Não');
    assert.equal(formatAuditFieldValue(null), '—');
    assert.equal(formatAuditFieldValue('2026-11-29'), '29/11/2026');
    assert.equal(formatAuditFieldValue({ nested: 1 }), 'Atualizado');
  });
});
