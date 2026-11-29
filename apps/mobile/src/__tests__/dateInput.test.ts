import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { dateBRToIso, isoToDateBR, maskDateBR } from '../utils/dateInput';

describe('Apresentação de datas — dateInput (DD/MM/AAAA)', () => {
  it('aplica máscara progressiva DD/MM/AAAA', () => {
    assert.equal(maskDateBR('29'), '29');
    assert.equal(maskDateBR('2911'), '29/11');
    assert.equal(maskDateBR('29112026'), '29/11/2026');
    assert.equal(maskDateBR('29/11/2026abc99'), '29/11/2026');
  });

  it('converte ISO (AAAA-MM-DD ou timestamp) para DD/MM/AAAA', () => {
    assert.equal(isoToDateBR('2026-11-29'), '29/11/2026');
    assert.equal(isoToDateBR('2026-05-03T14:30:00.000Z'), '03/05/2026');
    assert.equal(isoToDateBR(''), '');
    assert.equal(isoToDateBR(null), '');
  });

  it('converte DD/MM/AAAA válido para ISO e rejeita datas inexistentes', () => {
    assert.equal(dateBRToIso('29/11/2026'), '2026-11-29');
    assert.equal(dateBRToIso('29/02/2024'), '2024-02-29'); // ano bissexto
    assert.equal(dateBRToIso('29/02/2026'), null); // não bissexto
    assert.equal(dateBRToIso('31/04/2026'), null);
    assert.equal(dateBRToIso('15/13/2026'), null);
    assert.equal(dateBRToIso('29/11/20'), null);
  });
});
