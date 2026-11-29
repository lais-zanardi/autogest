import municipalitiesData from '../data/anpMunicipalities.json';

export interface AnpMunicipality {
  nome: string;
  uf: string;
  busca: string;
  capital?: boolean;
}

const MUNICIPALITIES: AnpMunicipality[] = municipalitiesData as AnpMunicipality[];

export function normalizeCityText(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

/**
 * Busca municípios monitorados pela ANP sem sensibilidade a acentos ou maiúsculas.
 * Quando a consulta tem menos de 2 caracteres, retorna as principais capitais sugeridas.
 */
export function searchMunicipalities(query: string, limit: number = 8): AnpMunicipality[] {
  const normalized = normalizeCityText(query);
  if (normalized.length < 2) {
    return MUNICIPALITIES.filter(m => m.capital).slice(0, limit);
  }

  const matches = MUNICIPALITIES.filter(m => m.busca.includes(normalized));
  return matches
    .sort((a, b) => {
      const aPrefix = normalizeCityText(a.nome).startsWith(normalized) ? 0 : 1;
      const bPrefix = normalizeCityText(b.nome).startsWith(normalized) ? 0 : 1;
      if (aPrefix !== bPrefix) return aPrefix - bPrefix;
      return a.nome.localeCompare(b.nome, 'pt-BR');
    })
    .slice(0, limit);
}

/**
 * Resolve uma grafia digitada (ex.: "sao paulo") para o registro oficial ANP ("São Paulo").
 */
export function findExactMunicipality(name: string): AnpMunicipality | null {
  const normalized = normalizeCityText(name);
  if (!normalized) return null;
  return (
    MUNICIPALITIES.find(
      m => normalizeCityText(m.nome) === normalized || m.busca === normalized,
    ) || null
  );
}
