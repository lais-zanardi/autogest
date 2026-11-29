import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getUserInitials } from '../utils/userInitials';

describe('Navegação — avatar de Perfil e Ajustes', () => {
  it('gera iniciais com primeira e última palavra do nome', () => {
    assert.equal(getUserInitials('Maria da Silva'), 'MS');
    assert.equal(getUserInitials('  joão   pedro  '), 'JP');
  });

  it('usa as duas primeiras letras quando há apenas um nome', () => {
    assert.equal(getUserInitials('Ana'), 'AN');
    assert.equal(getUserInitials('x'), 'X');
  });

  it('retorna AG quando o nome está ausente ou vazio', () => {
    assert.equal(getUserInitials(undefined), 'AG');
    assert.equal(getUserInitials(null), 'AG');
    assert.equal(getUserInitials('   '), 'AG');
  });
});
