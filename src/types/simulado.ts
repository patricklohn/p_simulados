/** Regra de aprovação da prova objetiva de um simulado. */
export interface iSimuladoRules {
  /** Percentual mínimo de acerto (0 a 100). */
  minPercent: number;
  /** Zerar uma área de conhecimento reprova. */
  noZeroArea: boolean;
  /** Percentual mínimo de acerto em cada área de conhecimento (ex.: FURB, 50% em Gerais e em Específicos). */
  minAreaPercent?: number;
}

/** Status do acesso do usuário a um simulado (o gestor libera no banco). */
export type tSimuladoAccess = 'pending' | 'active' | 'blocked';

/** Simulado do catálogo (`GET /api/catalogo`), mostrado no cadastro e no seletor. */
export interface iSimuladoInfo {
  id: string;
  name: string;
  shortName: string;
  description: string;
  icon: string | null;
}

/** Simulado do usuário logado, com o status do acesso. */
export interface iUserSimulado extends iSimuladoInfo {
  status: tSimuladoAccess;
}

/** Simulado atual dentro do conteúdo (`GET /api/conteudo`). */
export interface iCurrentSimulado extends iSimuladoInfo {
  rules: iSimuladoRules;
}

/** `seeds/data/<id>/simulado.json`. */
export interface iSimuladoSeed {
  nome: string;
  nomeCurto: string;
  descricao: string;
  icone?: string;
  posicao?: number;
  /** Se `false`, o simulado não aparece no cadastro nem no seletor. Padrão: `true`. */
  ativo?: boolean;
  regras: iSimuladoRules;
}

/** Header com o simulado escolhido no app (o `http-client` envia; a API confere o acesso). */
export const SIMULADO_HEADER = 'x-simulado-id';
