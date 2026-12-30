// Intervalo padrão entre trocas de areia do filtro, em meses.
// Única definição deste número no app — qualquer cálculo de próxima troca deve usar o helper abaixo.
export const SAND_CHANGE_INTERVAL_MONTHS = 24;

/**
 * Calcula a data da próxima troca de areia a partir de uma data base.
 * Retorna a data em formato ISO curto (YYYY-MM-DD), mesmo padrão já usado no app
 * (`new Date(base)` + `setMonth` + `toISOString().split('T')[0]`), evitando deslocamento de fuso.
 */
export function calcularProximaTrocaAreia(base: string | Date): string {
  const d = new Date(base);
  d.setMonth(d.getMonth() + SAND_CHANGE_INTERVAL_MONTHS);
  return d.toISOString().split('T')[0];
}
