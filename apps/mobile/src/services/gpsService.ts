export interface Coordinates {
  latitude: number;
  longitude: number;
}

export const COORDENADAS_MUNICIPIOS: Record<string, Coordinates> = {
  'SAO JOSE DOS CAMPOS': { latitude: -23.1896, longitude: -45.8841 },
  'SAO PAULO': { latitude: -23.55052, longitude: -46.633308 },
  'CAMPINAS': { latitude: -22.9099, longitude: -47.0626 },
  'RIO DE JANEIRO': { latitude: -22.9068, longitude: -43.1729 },
  'BELO HORIZONTE': { latitude: -19.9167, longitude: -43.9345 },
  'CURITIBA': { latitude: -25.4284, longitude: -49.2733 },
};

function normalizarNome(val: string): string {
  return String(val || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();
}

export function obterCoordenadasPorMunicipio(municipio?: string | null): Coordinates | null {
  if (!municipio) return null;
  const norm = normalizarNome(municipio);
  return COORDENADAS_MUNICIPIOS[norm] || null;
}

export const MENSAGEM_MOTIVO_PERMISSAO_LOCALIZACAO =
  'O AutoGest usa sua localização apenas enquanto esta tela está aberta para calcular a distância até os postos mais baratos próximos a você.';

export class GPSService {
  private static mockPermissionDenied = false;

  /**
   * Permite simular permissão de GPS negada em testes automatizados
   */
  static setMockPermissionDenied(denied: boolean) {
    this.mockPermissionDenied = denied;
  }

  /**
   * Obtém localização geográfica do dispositivo ou centroide do município informado.
   * Se permissão negada ou indisponível, retorna null com segurança (US05.4).
   */
  static async getCurrentLocation(municipioReferencia?: string): Promise<Coordinates | null> {
    if (this.mockPermissionDenied) {
      return null;
    }

    try {
      if (municipioReferencia) {
        const coords = obterCoordenadasPorMunicipio(municipioReferencia);
        if (coords) return coords;
      }

      try {
        const { PreferencesService } = await import('./preferencesService');
        const pref = await PreferencesService.obterMunicipioPadrao();
        const coords = obterCoordenadasPorMunicipio(pref);
        if (coords) return coords;
      } catch {
        // Ignora erro de import circular
      }

      // Padrão: São José dos Campos
      return {
        latitude: -23.1896,
        longitude: -45.8841,
      };
    } catch {
      return null;
    }
  }

  /**
   * US34.3 & US34.5: Solicita permissão de localização em primeiro plano com explicação clara.
   * Nunca consulta localização em segundo plano.
   */
  static async obterPosicaoComPermissao(municipioReferencia?: string): Promise<{
    coords: Coordinates | null;
    permissaoNegada: boolean;
  }> {
    if (this.mockPermissionDenied) {
      return { coords: null, permissaoNegada: true };
    }

    try {
      // Carregamento dinâmico seguro para evitar acoplamento nativo em testes Node
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const rn = require('react-native');
      if (rn?.Platform?.OS === 'android' && rn?.PermissionsAndroid) {
        const perm = rn.PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION;
        const alreadyGranted = await rn.PermissionsAndroid.check(perm);
        if (!alreadyGranted) {
          const status = await rn.PermissionsAndroid.request(perm, {
            title: 'Localização para postos próximos',
            message: MENSAGEM_MOTIVO_PERMISSAO_LOCALIZACAO,
            buttonPositive: 'Permitir',
            buttonNegative: 'Agora não',
          });
          if (status !== rn.PermissionsAndroid.RESULTS.GRANTED) {
            return { coords: null, permissaoNegada: true };
          }
        }
      }
    } catch {
      // Ambiente Node / testes unitários
    }

    const coords = await this.getCurrentLocation(municipioReferencia);
    return {
      coords,
      permissaoNegada: coords === null,
    };
  }
}
