import { useId } from 'react';
import { LuCheck } from 'react-icons/lu';
import { Box, Description, Error, Legend, Option, Options, Text, Wrapper } from './styles';

export interface iCheckboxOption {
  value: string;
  label: string;
  description?: string;
  icon?: string | null;
}

interface iCheckboxListProps {
  legend: string;
  options: iCheckboxOption[];
  value: string[];
  onChange: (value: string[]) => void;
  error?: string;
  hint?: string;
}

/** Lista de opções marcáveis em cartões (alvo de toque grande, quebra linha no celular). */
export function CheckboxList({ legend, options, value, onChange, error, hint }: iCheckboxListProps) {
  const messageId = useId();
  const selected = new Set(value);
  const toggle = (optionValue: string) =>
    onChange(selected.has(optionValue) ? value.filter((item) => item !== optionValue) : [...value, optionValue]);

  return (
    <Wrapper aria-describedby={error || hint ? messageId : undefined} aria-invalid={error ? true : undefined}>
      <Legend>{legend}</Legend>
      <Options>
        {options.map((option) => {
          const isChecked = selected.has(option.value);
          return (
            <Option key={option.value} $isChecked={isChecked}>
              <input type="checkbox" checked={isChecked} onChange={() => toggle(option.value)} />
              <Box aria-hidden $isChecked={isChecked}>
                {isChecked && <LuCheck />}
              </Box>
              {option.icon && <img src={option.icon} alt="" width={32} height={32} />}
              <Text>
                <strong>{option.label}</strong>
                {option.description && <span>{option.description}</span>}
              </Text>
            </Option>
          );
        })}
      </Options>
      {error ? (
        <Error id={messageId} role="alert">
          {error}
        </Error>
      ) : (
        hint && <Description id={messageId}>{hint}</Description>
      )}
    </Wrapper>
  );
}
