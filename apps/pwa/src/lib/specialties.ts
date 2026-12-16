// Lista fixa de especialidades do piscineiro (padronização).
// Identificadores em inglês; rótulos em português (UI).
export const PISCINEIRO_SPECIALTIES = [
  { value: 'limpeza', label: 'Limpeza' },
  { value: 'recuperacao', label: 'Recuperação' },
  { value: 'hidraulica', label: 'Hidráulica' },
  { value: 'bomba', label: 'Bomba' },
  { value: 'tratamento_quimico', label: 'Tratamento Químico' },
] as const;

export type SpecialtyValue = (typeof PISCINEIRO_SPECIALTIES)[number]['value'];

/** Rótulo pt-BR de uma especialidade; faz fallback para o próprio valor se desconhecida. */
export function specialtyLabel(value: string): string {
  return PISCINEIRO_SPECIALTIES.find((s) => s.value === value)?.label ?? value;
}
