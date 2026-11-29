import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getQuickActions, QUICK_ACTIONS } from '../services/quickActions';

describe('FAB — ações rápidas unificadas', () => {
  it('expõe abastecimento, OCR, despesa, manutenção e hodômetro nesta ordem', () => {
    assert.deepEqual(
      QUICK_ACTIONS.map(a => a.id),
      ['fueling', 'ocr', 'expense', 'maintenance', 'odometer'],
    );
  });

  it('habilita todas as ações quando há veículo selecionado', () => {
    const actions = getQuickActions(true);
    assert.equal(actions.length, QUICK_ACTIONS.length);
    assert.ok(actions.every(a => a.disabled === false));
  });

  it('desabilita todas as ações quando não há veículo selecionado', () => {
    const actions = getQuickActions(false);
    assert.ok(actions.every(a => a.disabled === true));
  });

  it('não altera a definição base ao calcular o estado', () => {
    getQuickActions(false);
    assert.ok(QUICK_ACTIONS.every(a => !('disabled' in a)));
  });

  it('não possui ações duplicadas', () => {
    const ids = QUICK_ACTIONS.map(a => a.id);
    assert.equal(new Set(ids).size, ids.length);
  });
});
