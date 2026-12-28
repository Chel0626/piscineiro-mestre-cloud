// Fonte única de formatação de moeda no padrão brasileiro (BRL).
// Segue o mesmo padrão do formatCurrency local do BillingWidget, centralizado
// aqui para evitar duplicar a lógica nos pontos de exibição.
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}
