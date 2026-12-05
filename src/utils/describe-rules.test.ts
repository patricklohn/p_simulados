import { describeRules } from './describe-rules';

it('descreve a regra do PMSC', () => {
  expect(describeRules({ minPercent: 50, noZeroArea: true })).toBe('no mínimo 50% dos pontos e nenhuma área zerada');
});

it('descreve a regra com mínimo por área', () => {
  expect(describeRules({ minPercent: 50, noZeroArea: false, minAreaPercent: 50 })).toBe(
    'no mínimo 50% dos pontos e 50% em cada área'
  );
});
