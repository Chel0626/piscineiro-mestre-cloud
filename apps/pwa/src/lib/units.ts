/**
 * Formata uma quantidade para exibição, convertendo para a unidade maior
 * (kg/L) quando o valor atinge 1000 na unidade base (g/ml).
 *
 * Função pura e SÓ DE EXIBIÇÃO: não altera o valor numérico armazenado.
 *
 * Exemplos:
 *   formatQuantity(800, 'g')  -> '800 g'
 *   formatQuantity(999, 'ml') -> '999 ml'
 *   formatQuantity(1000, 'g') -> '1 kg'
 *   formatQuantity(1200, 'g') -> '1,2 kg'
 *   formatQuantity(1500, 'ml') -> '1,5 L'
 */
export function formatQuantity(value: number, baseUnit: 'g' | 'ml'): string {
  if (value >= 1000) {
    const converted = value / 1000;
    const formatted = converted.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
    const targetUnit = baseUnit === 'g' ? 'kg' : 'L';
    return `${formatted} ${targetUnit}`;
  }

  return `${value} ${baseUnit}`;
}
