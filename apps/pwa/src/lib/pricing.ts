import { STANDARD_PRODUCTS, ProductDefinition } from '@/lib/products';

/**
 * Uma linha da tabela `products` filtrada por tenant.
 */
export interface PriceEntry {
  id: string;
  name: string;
  price: number;
}

/**
 * Produto da lista base com o preço já cruzado da tabela do tenant (se houver).
 */
export interface ProductWithPrice extends ProductDefinition {
  price: number | null;
}

/**
 * Formata um valor numérico como moeda brasileira (BRL).
 */
export function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/**
 * Descobre o preço de um item cruzando com a tabela de preços do tenant.
 * Adaptação defensiva da lógica do owner: nunca retorna NaN (aplica `|| 0`).
 * No fluxo do PWA o preço vem sempre do cruzamento por `name`; o ramo
 * "objeto com price" é defensivo e mantém paridade com o owner.
 */
export function getItemPrice(product: any, prices: PriceEntry[]): number {
  if (typeof product === 'object' && product?.price !== undefined) {
    return Number(product.price) || 0;
  }
  const name = typeof product === 'object' ? product?.name : product;
  const key = normalizeName(name);
  const entry = prices.find((p) => normalizeName(p.name) === key);
  return entry ? Number(entry.price) || 0 : 0;
}

/**
 * Normaliza um nome para o cruzamento preço↔item, reduzindo falhas de match
 * por diferenças de capitalização ou espaços nas extremidades.
 */
export function normalizeName(name: unknown): string {
  return String(name ?? '').trim().toLowerCase();
}

/**
 * Interpreta o valor digitado no input de preço.
 * Aceita vírgula como separador decimal. Retorna `null` quando vazio/inválido
 * (NaN, negativo ou acima do limite defensivo de 1.000.000).
 */
export function parsePriceInput(value: string): number | null {
  if (value == null) return null;
  const trimmed = String(value).trim();
  if (trimmed === '') return null;
  const parsed = parseFloat(trimmed.replace(',', '.'));
  if (Number.isNaN(parsed)) return null;
  if (parsed < 0) return null;
  if (parsed > 1_000_000) return null;
  return parsed;
}

/**
 * Monta um índice `name -> PriceEntry` a partir das linhas do tenant.
 * Desempate determinístico: a linha de menor `id` vence (primeira ocorrência
 * após ordenar por `id` crescente). Duplicatas restantes são ignoradas.
 */
export function buildPriceMap(prices: PriceEntry[]): Map<string, PriceEntry> {
  const sorted = [...prices].sort((a, b) => a.id.localeCompare(b.id));
  const map = new Map<string, PriceEntry>();
  for (const entry of sorted) {
    if (!map.has(entry.name)) {
      map.set(entry.name, entry);
    }
  }
  return map;
}

/**
 * Mescla a lista base (STANDARD_PRODUCTS) com os preços do tenant, deduplicando
 * por `name` (cobre a linha `hipoclorito` duplicada em STANDARD_PRODUCTS).
 */
export function mergeStandardWithPrices(
  standard: ProductDefinition[],
  prices: PriceEntry[]
): ProductWithPrice[] {
  const priceMap = buildPriceMap(prices);
  const seen = new Set<string>();
  const result: ProductWithPrice[] = [];
  for (const product of standard) {
    if (seen.has(product.name)) continue;
    seen.add(product.name);
    const entry = priceMap.get(product.name);
    result.push({ ...product, price: entry ? entry.price : null });
  }
  return result;
}

/**
 * Conveniência: mescla usando a lista padrão.
 */
export function mergeStandard(prices: PriceEntry[]): ProductWithPrice[] {
  return mergeStandardWithPrices(STANDARD_PRODUCTS, prices);
}

/**
 * Monta as linhas de orçamento do WhatsApp e o total, no formato exato do owner:
 *   `✅ {qty}x {name} - {itemTotal BRL}`
 *   `*Total estimado: {total BRL}*`
 */
export function buildWhatsappBudget(
  products: any[],
  prices: PriceEntry[]
): { lines: string; total: number } {
  let total = 0;
  let lines = '';
  (products || []).forEach((item: any) => {
    const name = typeof item === 'object' ? item?.name : item;
    const qty = typeof item === 'object' ? item?.quantity || 1 : 1;
    const price = getItemPrice(item, prices);
    const itemTotal = price * qty;
    total += itemTotal;
    lines += `✅ ${qty}x ${name} - ${formatBRL(itemTotal)}\n`;
  });
  return { lines, total };
}
