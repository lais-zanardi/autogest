import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  findExactMunicipality,
  searchMunicipalities,
} from '../services/municipalityService';

describe('Seleção de município ANP — municipalityService', () => {
  it('retorna capitais sugeridas quando a consulta tem menos de 2 caracteres', () => {
    const suggestions = searchMunicipalities('');
    assert.ok(suggestions.length > 0);
    assert.ok(suggestions.every(c => c.capital === true));
  });

  it('busca municípios ignorando acentos e maiúsculas e prioriza prefixo', () => {
    const res = searchMunicipalities('sao');
    assert.ok(res.some(c => c.nome === 'São Paulo' && c.uf === 'SP'));
    assert.ok(res.some(c => c.nome === 'São José dos Campos' && c.uf === 'SP'));
    assert.ok(res[0].nome.startsWith('São'));
  });

  it('filtra por nome parcial ou UF e retorna vazio para cidade inexistente', () => {
    const camp = searchMunicipalities('campi');
    assert.ok(camp.some(c => c.nome === 'Campinas'));
    assert.ok(camp.some(c => c.nome === 'Campina Grande'));

    assert.deepEqual(searchMunicipalities('zzzzz'), []);
  });

  it('resolve grafia sem acento para o nome oficial ANP', () => {
    const found = findExactMunicipality('goiania');
    assert.equal(found?.nome, 'Goiânia');
    assert.equal(found?.uf, 'GO');
    assert.equal(findExactMunicipality('Cidade Inexistente'), null);
  });
});
