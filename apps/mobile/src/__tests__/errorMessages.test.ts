import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getFriendlyErrorMessage } from '../utils/errorMessages';

describe('Sanitização de erros — getFriendlyErrorMessage', () => {
  const FALLBACK = 'Não foi possível concluir a operação.';

  it('mapeia falha de conexão de rede', () => {
    assert.equal(
      getFriendlyErrorMessage({ code: 'ERR_NETWORK', message: 'Network Error' }, FALLBACK),
      'Sem conexão com a internet. Verifique sua rede e tente novamente.',
    );
  });

  it('mapeia timeout de requisição', () => {
    assert.equal(
      getFriendlyErrorMessage({ code: 'ECONNABORTED', message: 'timeout of 10000ms exceeded' }, FALLBACK),
      'O servidor demorou para responder. Tente novamente em instantes.',
    );
  });

  it('mapeia erros HTTP 401/403 e 5xx', () => {
    assert.equal(
      getFriendlyErrorMessage({ response: { status: 401 } }, FALLBACK),
      'Sua sessão expirou. Entre novamente para continuar.',
    );
    assert.equal(
      getFriendlyErrorMessage({ response: { status: 502 } }, FALLBACK),
      'O serviço está temporariamente indisponível. Seus dados locais continuam seguros.',
    );
  });

  it('oculta mensagens técnicas em inglês ou SQLite usando o fallback', () => {
    assert.equal(
      getFriendlyErrorMessage(new Error('JSON.parse: unexpected token <'), FALLBACK),
      FALLBACK,
    );
    assert.equal(
      getFriendlyErrorMessage(new Error('SQLITE_CONSTRAINT: NOT NULL failed'), FALLBACK),
      FALLBACK,
    );
    assert.equal(
      getFriendlyErrorMessage(new Error("Cannot read properties of undefined (reading 'id')"), FALLBACK),
      FALLBACK,
    );
  });

  it('preserva mensagens de validação de domínio em português', () => {
    assert.equal(
      getFriendlyErrorMessage(new Error('O nome da oficina é obrigatório.'), FALLBACK),
      'O nome da oficina é obrigatório.',
    );
  });
});
