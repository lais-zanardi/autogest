import { DatabaseConnection } from '../database/DatabaseConnection';
import { POSTOS_TABLE } from './cheapestStationsService';
import { PRECOS_TABLE, CLIMA_TABLE } from './regionalPricesService';
import { HISTORICO_PRECOS_TABLE } from './priceAlertService';
import { LOCAIS_VISITADOS_TABLE } from './visitedPlacesService';
import { OFICINAS_TABLE } from './workshopService';

function toIsoDay(d: Date): string {
  return d.toISOString().split('T')[0];
}

async function mergeTableData<T extends Record<string, any>>(
  db: DatabaseConnection,
  tableName: string,
  newItems: T[],
  idKey: keyof T = 'id' as keyof T,
): Promise<void> {
  const existing = (await db.getTableData<T>(tableName)) || [];
  const map = new Map<string, T>();
  for (const item of existing) {
    const k = String((item as any)[idKey] || JSON.stringify(item));
    map.set(k, item);
  }
  for (const item of newItems) {
    const k = String((item as any)[idKey] || JSON.stringify(item));
    map.set(k, { ...(map.get(k) || {}), ...item });
  }
  await db.saveTableData(tableName, Array.from(map.values()));
}

export async function seedEntrega3IfEmpty(): Promise<boolean> {
  const db = DatabaseConnection.getInstance();
  const existingPostos = await db.getTableData<any>(POSTOS_TABLE);

  // Limpa locais visitados antigos do seed inicial de São Paulo caso ainda existam
  const existingLocais = (await db.getTableData<any>(LOCAIS_VISITADOS_TABLE)) || [];
  const oldSpIds = ['local_01', 'local_02', 'local_03', 'local_04'];
  if (existingLocais.some(l => oldSpIds.includes(l.id))) {
    const cleaned = existingLocais.filter(l => !oldSpIds.includes(l.id));
    await db.saveTableData(LOCAIS_VISITADOS_TABLE, cleaned);
  }

  const hasSjc = existingPostos?.some(
    p => p.municipio?.toLowerCase().includes('josé') || p.municipio?.toLowerCase().includes('jose'),
  );

  // Se já há postos cadastrados incluindo São José dos Campos, não precisa sobrescrever
  if (existingPostos && existingPostos.length > 0 && hasSjc) {
    return false;
  }

  const now = new Date();
  const nowIso = now.toISOString();

  // Datas relativas dos últimos 30 dias para histórico determinístico
  const d0 = toIsoDay(now);
  const d7 = toIsoDay(new Date(now.getTime() - 7 * 86400000));
  const d14 = toIsoDay(new Date(now.getTime() - 14 * 86400000));
  const d21 = toIsoDay(new Date(now.getTime() - 21 * 86400000));
  const d28 = toIsoDay(new Date(now.getTime() - 28 * 86400000));

  // 1. Postos com preços e coordenadas GPS reais (São José dos Campos e São Paulo)
  const postos = [
    // São José dos Campos - SP
    {
      id: 'posto_sjc_01',
      nome: 'Posto Shell Aquarius',
      bandeira: 'SHELL',
      endereco: 'Av. Cassiano Ricardo, 1200 - Jd. Aquarius',
      municipio: 'São José dos Campos',
      uf: 'SP',
      latitude: -23.2185,
      longitude: -45.9068,
      preco_gasolina_centavos: 579,
      preco_etanol_centavos: 379,
      preco_diesel_centavos: 589,
      preco_gnv_centavos: 449,
      atualizado_em: nowIso,
    },
    {
      id: 'posto_sjc_02',
      nome: 'Posto Ipiranga Colinas',
      bandeira: 'IPIRANGA',
      endereco: 'Av. São João, 2200 - Jd. das Colinas',
      municipio: 'São José dos Campos',
      uf: 'SP',
      latitude: -23.2045,
      longitude: -45.8992,
      preco_gasolina_centavos: 569,
      preco_etanol_centavos: 369,
      preco_diesel_centavos: 579,
      preco_gnv_centavos: null,
      atualizado_em: nowIso,
    },
    {
      id: 'posto_sjc_03',
      nome: 'Posto Petrobras Dutra',
      bandeira: 'PETROBRAS',
      endereco: 'Av. Dr. Sebastião Henrique da Cunha Pontes, 8000 - Chácaras Reunidas',
      municipio: 'São José dos Campos',
      uf: 'SP',
      latitude: -23.2356,
      longitude: -45.8821,
      preco_gasolina_centavos: 585,
      preco_etanol_centavos: 385,
      preco_diesel_centavos: 595,
      preco_gnv_centavos: 439,
      atualizado_em: nowIso,
    },
    {
      id: 'posto_sjc_04',
      nome: 'Posto BR Vila Ema',
      bandeira: 'PETROBRAS',
      endereco: 'Av. Heitor Villa Lobos, 950 - Vila Ema',
      municipio: 'São José dos Campos',
      uf: 'SP',
      latitude: -23.1982,
      longitude: -45.8924,
      preco_gasolina_centavos: 575,
      preco_etanol_centavos: 375,
      preco_diesel_centavos: 585,
      preco_gnv_centavos: null,
      atualizado_em: nowIso,
    },
    {
      id: 'posto_sjc_05',
      nome: 'Posto Ale Centro SJC',
      bandeira: 'ALE',
      endereco: 'Rua XV de Novembro, 450 - Centro',
      municipio: 'São José dos Campos',
      uf: 'SP',
      latitude: -23.1845,
      longitude: -45.8856,
      preco_gasolina_centavos: 559,
      preco_etanol_centavos: 365,
      preco_diesel_centavos: 575,
      preco_gnv_centavos: null,
      atualizado_em: nowIso,
    },
    {
      id: 'posto_sjc_06',
      nome: 'Posto Shell Cidade Jardim',
      bandeira: 'SHELL',
      endereco: 'Av. Cidade Jardim, 1500 - Jd. Satélite',
      municipio: 'São José dos Campos',
      uf: 'SP',
      latitude: -23.2285,
      longitude: -45.8795,
      preco_gasolina_centavos: 589,
      preco_etanol_centavos: 389,
      preco_diesel_centavos: 599,
      preco_gnv_centavos: null,
      atualizado_em: nowIso,
    },
    // São Paulo - SP
    {
      id: 'posto_sp_01',
      nome: 'Posto Shell Select Paulista',
      bandeira: 'SHELL',
      endereco: 'Av. Paulista, 1842 - Bela Vista',
      municipio: 'São Paulo',
      uf: 'SP',
      latitude: -23.5614,
      longitude: -46.6563,
      preco_gasolina_centavos: 579,
      preco_etanol_centavos: 389,
      preco_diesel_centavos: 599,
      preco_gnv_centavos: 449,
      atualizado_em: nowIso,
    },
    {
      id: 'posto_sp_02',
      nome: 'Posto Ipiranga Faria Lima',
      bandeira: 'IPIRANGA',
      endereco: 'Av. Brg. Faria Lima, 2200 - Pinheiros',
      municipio: 'São Paulo',
      uf: 'SP',
      latitude: -23.5782,
      longitude: -46.6891,
      preco_gasolina_centavos: 569,
      preco_etanol_centavos: 379,
      preco_diesel_centavos: 589,
      preco_gnv_centavos: null,
      atualizado_em: nowIso,
    },
    {
      id: 'posto_sp_03',
      nome: 'Posto Petrobras Jardins',
      bandeira: 'PETROBRAS',
      endereco: 'Al. Santos, 980 - Cerqueira César',
      municipio: 'São Paulo',
      uf: 'SP',
      latitude: -23.5678,
      longitude: -46.6521,
      preco_gasolina_centavos: 585,
      preco_etanol_centavos: 395,
      preco_diesel_centavos: 605,
      preco_gnv_centavos: 459,
      atualizado_em: nowIso,
    },
    {
      id: 'posto_sp_04',
      nome: 'Posto Ipiranga Pinheiros',
      bandeira: 'IPIRANGA',
      endereco: 'Rua dos Pinheiros, 850 - Pinheiros',
      municipio: 'São Paulo',
      uf: 'SP',
      latitude: -23.5639,
      longitude: -46.6834,
      preco_gasolina_centavos: 559,
      preco_etanol_centavos: 369,
      preco_diesel_centavos: 579,
      preco_gnv_centavos: null,
      atualizado_em: nowIso,
    },
    {
      id: 'posto_sp_05',
      nome: 'Posto Shell Rebouças',
      bandeira: 'SHELL',
      endereco: 'Av. Rebouças, 1500 - Pinheiros',
      municipio: 'São Paulo',
      uf: 'SP',
      latitude: -23.5665,
      longitude: -46.6789,
      preco_gasolina_centavos: 575,
      preco_etanol_centavos: 385,
      preco_diesel_centavos: 595,
      preco_gnv_centavos: null,
      atualizado_em: nowIso,
    },
    {
      id: 'posto_sp_06',
      nome: 'Posto Ale Consolação',
      bandeira: 'ALE',
      endereco: 'Rua da Consolação, 2600 - Consolação',
      municipio: 'São Paulo',
      uf: 'SP',
      latitude: -23.5542,
      longitude: -46.6621,
      preco_gasolina_centavos: 555,
      preco_etanol_centavos: 365,
      preco_diesel_centavos: 575,
      preco_gnv_centavos: 439,
      atualizado_em: nowIso,
    },
    {
      id: 'posto_sp_07',
      nome: 'Posto Petrobras Moema',
      bandeira: 'PETROBRAS',
      endereco: 'Av. Ibirapuera, 2400 - Moema',
      municipio: 'São Paulo',
      uf: 'SP',
      latitude: -23.6041,
      longitude: -46.6625,
      preco_gasolina_centavos: 589,
      preco_etanol_centavos: 399,
      preco_diesel_centavos: 609,
      preco_gnv_centavos: null,
      atualizado_em: nowIso,
    },
    {
      id: 'posto_sp_08',
      nome: 'Posto Ipiranga Vila Mariana',
      bandeira: 'IPIRANGA',
      endereco: 'Rua Domingos de Morais, 1500 - Vila Mariana',
      municipio: 'São Paulo',
      uf: 'SP',
      latitude: -23.5862,
      longitude: -46.6389,
      preco_gasolina_centavos: 565,
      preco_etanol_centavos: 375,
      preco_diesel_centavos: 585,
      preco_gnv_centavos: null,
      atualizado_em: nowIso,
    },
  ];
  await mergeTableData(db, POSTOS_TABLE, postos);

  // 2. Preços médios municipais da ANP (São José dos Campos, São Paulo e Campinas)
  const precosCombustivel = [
    // São José dos Campos - Gasolina
    { id: 'preco_sjc_gas_0', municipio: 'São José dos Campos', uf: 'SP', combustivel: 'Gasolina', preco_centavos: 579, data_coleta: d0, fonte: 'ANP', granularidade: 'municipal', sincronizado_em: nowIso },
    { id: 'preco_sjc_gas_7', municipio: 'São José dos Campos', uf: 'SP', combustivel: 'Gasolina', preco_centavos: 582, data_coleta: d7, fonte: 'ANP', granularidade: 'municipal', sincronizado_em: nowIso },
    { id: 'preco_sjc_gas_14', municipio: 'São José dos Campos', uf: 'SP', combustivel: 'Gasolina', preco_centavos: 585, data_coleta: d14, fonte: 'ANP', granularidade: 'municipal', sincronizado_em: nowIso },
    { id: 'preco_sjc_gas_21', municipio: 'São José dos Campos', uf: 'SP', combustivel: 'Gasolina', preco_centavos: 589, data_coleta: d21, fonte: 'ANP', granularidade: 'municipal', sincronizado_em: nowIso },
    { id: 'preco_sjc_gas_28', municipio: 'São José dos Campos', uf: 'SP', combustivel: 'Gasolina', preco_centavos: 592, data_coleta: d28, fonte: 'ANP', granularidade: 'municipal', sincronizado_em: nowIso },
    // São José dos Campos - Etanol
    { id: 'preco_sjc_eta_0', municipio: 'São José dos Campos', uf: 'SP', combustivel: 'Etanol', preco_centavos: 375, data_coleta: d0, fonte: 'ANP', granularidade: 'municipal', sincronizado_em: nowIso },
    { id: 'preco_sjc_eta_7', municipio: 'São José dos Campos', uf: 'SP', combustivel: 'Etanol', preco_centavos: 379, data_coleta: d7, fonte: 'ANP', granularidade: 'municipal', sincronizado_em: nowIso },
    // São José dos Campos - Diesel e GNV
    { id: 'preco_sjc_die_0', municipio: 'São José dos Campos', uf: 'SP', combustivel: 'Diesel', preco_centavos: 585, data_coleta: d0, fonte: 'ANP', granularidade: 'municipal', sincronizado_em: nowIso },
    { id: 'preco_sjc_gnv_0', municipio: 'São José dos Campos', uf: 'SP', combustivel: 'GNV', preco_centavos: 439, data_coleta: d0, fonte: 'ANP', granularidade: 'municipal', sincronizado_em: nowIso },

    // São Paulo - Gasolina
    { id: 'preco_sp_gas_0', municipio: 'São Paulo', uf: 'SP', combustivel: 'Gasolina', preco_centavos: 579, data_coleta: d0, fonte: 'ANP', granularidade: 'municipal', sincronizado_em: nowIso },
    { id: 'preco_sp_gas_7', municipio: 'São Paulo', uf: 'SP', combustivel: 'Gasolina', preco_centavos: 582, data_coleta: d7, fonte: 'ANP', granularidade: 'municipal', sincronizado_em: nowIso },
    { id: 'preco_sp_gas_14', municipio: 'São Paulo', uf: 'SP', combustivel: 'Gasolina', preco_centavos: 585, data_coleta: d14, fonte: 'ANP', granularidade: 'municipal', sincronizado_em: nowIso },
    { id: 'preco_sp_gas_21', municipio: 'São Paulo', uf: 'SP', combustivel: 'Gasolina', preco_centavos: 589, data_coleta: d21, fonte: 'ANP', granularidade: 'municipal', sincronizado_em: nowIso },
    { id: 'preco_sp_gas_28', municipio: 'São Paulo', uf: 'SP', combustivel: 'Gasolina', preco_centavos: 592, data_coleta: d28, fonte: 'ANP', granularidade: 'municipal', sincronizado_em: nowIso },
    // São Paulo - Etanol
    { id: 'preco_sp_eta_0', municipio: 'São Paulo', uf: 'SP', combustivel: 'Etanol', preco_centavos: 385, data_coleta: d0, fonte: 'ANP', granularidade: 'municipal', sincronizado_em: nowIso },
    { id: 'preco_sp_eta_7', municipio: 'São Paulo', uf: 'SP', combustivel: 'Etanol', preco_centavos: 389, data_coleta: d7, fonte: 'ANP', granularidade: 'municipal', sincronizado_em: nowIso },
    // São Paulo - Diesel e GNV
    { id: 'preco_sp_die_0', municipio: 'São Paulo', uf: 'SP', combustivel: 'Diesel', preco_centavos: 595, data_coleta: d0, fonte: 'ANP', granularidade: 'municipal', sincronizado_em: nowIso },
    { id: 'preco_sp_gnv_0', municipio: 'São Paulo', uf: 'SP', combustivel: 'GNV', preco_centavos: 449, data_coleta: d0, fonte: 'ANP', granularidade: 'municipal', sincronizado_em: nowIso },

    // Campinas
    { id: 'preco_camp_gas_0', municipio: 'Campinas', uf: 'SP', combustivel: 'Gasolina', preco_centavos: 569, data_coleta: d0, fonte: 'ANP', granularidade: 'municipal', sincronizado_em: nowIso },
    { id: 'preco_camp_eta_0', municipio: 'Campinas', uf: 'SP', combustivel: 'Etanol', preco_centavos: 375, data_coleta: d0, fonte: 'ANP', granularidade: 'municipal', sincronizado_em: nowIso },
  ];
  await mergeTableData(db, PRECOS_TABLE, precosCombustivel);

  // 3. Cache do clima para São José dos Campos, São Paulo e Campinas
  const cacheClima = [
    {
      municipio: 'São José dos Campos',
      data: d0,
      temperatura_atual: 25,
      temperatura_min: 17,
      temperatura_max: 28,
      condicao: 'Ensolarado',
      expira_em: new Date(now.getTime() + 24 * 3600000).toISOString(),
    },
    {
      municipio: 'São Paulo',
      data: d0,
      temperatura_atual: 24,
      temperatura_min: 18,
      temperatura_max: 27,
      condicao: 'Ensolarado',
      expira_em: new Date(now.getTime() + 24 * 3600000).toISOString(),
    },
    {
      municipio: 'Campinas',
      data: d0,
      temperatura_atual: 26,
      temperatura_min: 19,
      temperatura_max: 29,
      condicao: 'Parcialmente Nublado',
      expira_em: new Date(now.getTime() + 24 * 3600000).toISOString(),
    },
  ];
  await mergeTableData(db, CLIMA_TABLE, cacheClima, 'municipio' as any);

  // 4. Histórico local de preços para o gráfico de 30 e 90 dias
  const historicoPrecos = [
    // São José dos Campos
    { id: 'hist_sjc_g0', municipio: 'São José dos Campos', combustivel: 'Gasolina', preco_centavos: 579, data_coleta: d0 },
    { id: 'hist_sjc_g7', municipio: 'São José dos Campos', combustivel: 'Gasolina', preco_centavos: 582, data_coleta: d7 },
    { id: 'hist_sjc_g14', municipio: 'São José dos Campos', combustivel: 'Gasolina', preco_centavos: 585, data_coleta: d14 },
    { id: 'hist_sjc_g21', municipio: 'São José dos Campos', combustivel: 'Gasolina', preco_centavos: 589, data_coleta: d21 },
    { id: 'hist_sjc_g28', municipio: 'São José dos Campos', combustivel: 'Gasolina', preco_centavos: 592, data_coleta: d28 },
    { id: 'hist_sjc_e0', municipio: 'São José dos Campos', combustivel: 'Etanol', preco_centavos: 375, data_coleta: d0 },
    { id: 'hist_sjc_e7', municipio: 'São José dos Campos', combustivel: 'Etanol', preco_centavos: 379, data_coleta: d7 },

    // São Paulo
    { id: 'hist_sp_g0', municipio: 'São Paulo', combustivel: 'Gasolina', preco_centavos: 579, data_coleta: d0 },
    { id: 'hist_sp_g7', municipio: 'São Paulo', combustivel: 'Gasolina', preco_centavos: 582, data_coleta: d7 },
    { id: 'hist_sp_g14', municipio: 'São Paulo', combustivel: 'Gasolina', preco_centavos: 585, data_coleta: d14 },
    { id: 'hist_sp_g21', municipio: 'São Paulo', combustivel: 'Gasolina', preco_centavos: 589, data_coleta: d21 },
    { id: 'hist_sp_g28', municipio: 'São Paulo', combustivel: 'Gasolina', preco_centavos: 592, data_coleta: d28 },
    { id: 'hist_sp_e0', municipio: 'São Paulo', combustivel: 'Etanol', preco_centavos: 385, data_coleta: d0 },
    { id: 'hist_sp_e7', municipio: 'São Paulo', combustivel: 'Etanol', preco_centavos: 389, data_coleta: d7 },
    { id: 'hist_sp_e14', municipio: 'São Paulo', combustivel: 'Etanol', preco_centavos: 392, data_coleta: d14 },
  ];
  await mergeTableData(db, HISTORICO_PRECOS_TABLE, historicoPrecos);

  // 5. Locais visitados para o Mapa (São José dos Campos e São Paulo)
  const locaisVisitados = [
    // São José dos Campos
    {
      id: 'local_sjc_01',
      tipo: 'posto',
      referencia_id: 'posto_sjc_01',
      nome: 'Posto Shell Aquarius',
      latitude: -23.2185,
      longitude: -45.9068,
      data: d0,
      criado_em: nowIso,
      atualizado_em: nowIso,
      excluido_em: null,
    },
    {
      id: 'local_sjc_02',
      tipo: 'posto',
      referencia_id: 'posto_sjc_02',
      nome: 'Posto Ipiranga Colinas',
      latitude: -23.2045,
      longitude: -45.8992,
      data: d7,
      criado_em: nowIso,
      atualizado_em: nowIso,
      excluido_em: null,
    },
    {
      id: 'local_sjc_03',
      tipo: 'posto',
      referencia_id: 'posto_sjc_04',
      nome: 'Posto BR Vila Ema',
      latitude: -23.1982,
      longitude: -45.8924,
      data: d14,
      criado_em: nowIso,
      atualizado_em: nowIso,
      excluido_em: null,
    },
    {
      id: 'local_sjc_04',
      tipo: 'oficina',
      referencia_id: 'oficina_sjc_01',
      nome: 'Centro Automotivo Aquarius',
      latitude: -23.2195,
      longitude: -45.9080,
      data: d21,
      criado_em: nowIso,
      atualizado_em: nowIso,
      excluido_em: null,
    },
  ];
  await mergeTableData(db, LOCAIS_VISITADOS_TABLE, locaisVisitados);

  // 6. Oficinas favoritas (São José dos Campos e São Paulo)
  const oficinas = [
    // São José dos Campos
    {
      id: 'oficina_sjc_01',
      nome: 'Centro Automotivo Aquarius',
      telefone: '(12) 3922-1020',
      endereco: 'Av. Cassiano Ricardo, 1500 - Jd. Aquarius, São José dos Campos - SP',
      latitude: -23.2195,
      longitude: -45.9080,
      observacoes: 'Especializada em injeção eletrônica, freios e suspensão.',
      favorita: true,
      criado_em: nowIso,
      atualizado_em: nowIso,
      excluido_em: null,
    },
    {
      id: 'oficina_sjc_02',
      nome: 'Auto Mecânica Vale Sul',
      telefone: '(12) 3931-4500',
      endereco: 'Av. Andrômeda, 1200 - Jd. Satélite, São José dos Campos - SP',
      latitude: -23.2250,
      longitude: -45.8810,
      observacoes: 'Revisão periódica, alinhamento 3D e balanceamento.',
      favorita: true,
      criado_em: nowIso,
      atualizado_em: nowIso,
      excluido_em: null,
    },
    // São Paulo
    {
      id: 'oficina_01',
      nome: 'Centro Automotivo Jardins',
      telefone: '(11) 3045-8900',
      endereco: 'Av. Brigadeiro Luís Antônio, 2500 - Jardim Paulista, São Paulo - SP',
      latitude: -23.5682,
      longitude: -46.6645,
      observacoes: 'Oficina especializada em freios, suspensão e injeção eletrônica.',
      favorita: true,
      criado_em: nowIso,
      atualizado_em: nowIso,
      excluido_em: null,
    },
    {
      id: 'oficina_02',
      nome: 'AutoTech Pinheiros',
      telefone: '(11) 3812-4400',
      endereco: 'Rua Teodoro Sampaio, 1800 - Pinheiros, São Paulo - SP',
      latitude: -23.5598,
      longitude: -46.6823,
      observacoes: 'Alinhamento 3D, balanceamento e troca de pneus.',
      favorita: true,
      criado_em: nowIso,
      atualizado_em: nowIso,
      excluido_em: null,
    },
  ];
  await mergeTableData(db, OFICINAS_TABLE, oficinas);

  return true;
}
