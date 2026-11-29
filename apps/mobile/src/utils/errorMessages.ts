const TECHNICAL_ERROR_PATTERNS: RegExp[] = [
  /axioserror/i,
  /request failed with status/i,
  /json\.parse/i,
  /unexpected token/i,
  /sqlite_/i,
  /syntaxerror/i,
  /typeerror/i,
  /referenceerror/i,
  /cannot read propert/i,
  /undefined is not/i,
  /null is not/i,
  /econn/i,
  /enotfound/i,
  /network error/i,
  /network request failed/i,
  /timeout/i,
  /timed out/i,
  /\n\s+at\s+/,
];

function isTechnicalMessage(msg: string): boolean {
  return TECHNICAL_ERROR_PATTERNS.some(pattern => pattern.test(msg));
}

function extractRawMessage(err: unknown): string | null {
  if (!err) return null;
  if (typeof err === 'string') return err.trim() || null;

  if (typeof err === 'object') {
    const anyErr = err as any;
    const candidates = [
      anyErr?.response?.data?.error,
      anyErr?.response?.data?.message,
      anyErr?.message,
    ];
    for (const candidate of candidates) {
      if (typeof candidate === 'string' && candidate.trim()) {
        return candidate.trim();
      }
    }
  }
  return null;
}

/**
 * Converte erros técnicos (Axios, rede, SQLite, JSON.parse, stack traces) em mensagens
 * amigáveis em português para o usuário final, preservando mensagens de validação de domínio.
 */
export function getFriendlyErrorMessage(err: unknown, fallback: string): string {
  const anyErr = err as any;
  const status: number | undefined =
    typeof anyErr?.response?.status === 'number' ? anyErr.response.status : undefined;
  const code: string = typeof anyErr?.code === 'string' ? anyErr.code : '';
  const raw = extractRawMessage(err) || '';

  if (
    code === 'ECONNABORTED' ||
    /timeout/i.test(raw) ||
    /timed out/i.test(raw)
  ) {
    return 'O servidor demorou para responder. Tente novamente em instantes.';
  }

  if (
    code === 'ERR_NETWORK' ||
    code === 'ECONNREFUSED' ||
    code === 'ENOTFOUND' ||
    /network error/i.test(raw) ||
    /network request failed/i.test(raw)
  ) {
    return 'Sem conexão com a internet. Verifique sua rede e tente novamente.';
  }

  if (status === 401 || status === 403) {
    return 'Sua sessão expirou. Entre novamente para continuar.';
  }

  if (status !== undefined && status >= 500) {
    return 'O serviço está temporariamente indisponível. Seus dados locais continuam seguros.';
  }

  if (raw && !isTechnicalMessage(raw)) {
    return raw;
  }

  return fallback;
}
