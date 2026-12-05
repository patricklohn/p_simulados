import type { iSimuladoRules } from '@/types/simulado';

/** Regra de aprovação em texto curto, ex.: "no mínimo 50% dos pontos e nenhuma área zerada". */
export function describeRules(rules: iSimuladoRules): string {
  const parts = [`no mínimo ${rules.minPercent}% dos pontos`];
  if (rules.minAreaPercent !== undefined) parts.push(`${rules.minAreaPercent}% em cada área`);
  if (rules.noZeroArea) parts.push('nenhuma área zerada');
  return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}`;
}
