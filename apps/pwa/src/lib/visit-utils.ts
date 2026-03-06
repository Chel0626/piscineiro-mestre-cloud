// Funções utilitárias para o VisitForm para lidar com o novo formato de produtos
import { STANDARD_PRODUCTS } from '../config/plans';

export interface ProductUsage {
  id: string;
  name: string;
  quantity: number;
  unit: string;
}

/**
 * Converte um array de objetos de produto para uma string amigável para exibição
 */
export const formatProductsToString = (products: ProductUsage[]): string => {
  return products
    .filter(p => p.quantity > 0)
    .map(p => `• ${p.name}: ${p.quantity} ${p.unit}`)
    .join('\n');
};

/**
 * Inicializa a lista de produtos com base nas sugestões e produtos padrão
 */
export const getInitialProductsUsed = (suggested: ProductUsage[]): ProductUsage[] => {
  // Começamos com os sugeridos que foram selecionados
  const initial = [...suggested];
  
  // Podemos adicionar outros produtos comuns aqui se quisermos que apareçam na lista por padrão
  return initial;
};
