/** Id de uma matéria (ex.: `informatica`). Cada simulado tem as suas; em simulados novos, use um prefixo (`pf-informatica`). */
export type tSubjectId = string;

/** Id de uma área de conhecimento (ex.: `direito`). Pode reprovar quem zerar a área (regra do simulado). */
export type tAreaId = string;

/** Tópico do conteúdo programático, com o material de estudo. */
export interface iTopic {
  id: string;
  titulo: string;
  maisCobrado: boolean;
  resumo: string;
  pontosChave: string[];
  pegadinhas: string[];
  referencias: string[];
}

export interface iStudyLink {
  titulo: string;
  url: string;
}

/** Matéria com o conteúdo do Anexo II e o material de estudo. */
export interface iSubject {
  id: tSubjectId;
  nome: string;
  area: tAreaId;
  questoesNaProva: number;
  conteudoEdital: string;
  visaoGeral: string;
  dicas: string[];
  fontesEstudo: iStudyLink[];
  topicos: iTopic[];
}
