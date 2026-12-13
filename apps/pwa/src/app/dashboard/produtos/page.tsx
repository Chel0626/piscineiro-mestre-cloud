'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { Tag, Loader2, Save } from 'lucide-react';
import { STANDARD_PRODUCTS } from '@/lib/products';
import {
  PriceEntry,
  buildPriceMap,
  mergeStandardWithPrices,
  parsePriceInput,
} from '@/lib/pricing';

export default function ProdutosPrecosPage() {
  const { tenant, authLoading } = useAuth();
  const [tenantPrices, setTenantPrices] = useState<Map<string, PriceEntry>>(new Map());
  const [priceInputs, setPriceInputs] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const fetchPrices = async () => {
    if (!tenant?.id) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('products')
        .select('id, name, price')
        .eq('tenant_id', tenant.id)
        .eq('active', true);

      if (error) throw error;

      const entries: PriceEntry[] = (data || []).map((row) => ({
        id: String(row.id),
        name: row.name,
        price: Number(row.price) || 0,
      }));
      const map = buildPriceMap(entries);
      setTenantPrices(map);

      // Pré-preenche os inputs com os preços gravados, já no formato brasileiro (ex.: "21,50").
      const inputs: Record<string, string> = {};
      for (const [name, entry] of map.entries()) {
        inputs[name] = Number(entry.price).toFixed(2).replace('.', ',');
      }
      setPriceInputs(inputs);
    } catch (error) {
      console.error('Erro ao carregar a tabela de preços:', error);
      toast.error('Não foi possível carregar a tabela de preços.');
      setTenantPrices(new Map());
      setPriceInputs({});
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (tenant?.id) {
      fetchPrices();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenant?.id]);

  const handleInputChange = (name: string, value: string) => {
    // Aceita apenas dígitos, vírgula e ponto enquanto digita (sem formatar ainda).
    const cleaned = value.replace(/[^\d.,]/g, '');
    setPriceInputs((prev) => ({ ...prev, [name]: cleaned }));
  };

  // Ao sair do campo, normaliza para o formato brasileiro com 2 casas (ex.: "225" -> "225,00").
  const handleInputBlur = (name: string) => {
    const raw = priceInputs[name];
    if (raw === undefined || String(raw).trim() === '') return;
    const parsed = parsePriceInput(raw);
    if (parsed === null) return; // deixa como está; a validação no salvar avisa
    const formatted = parsed.toFixed(2).replace('.', ',');
    setPriceInputs((prev) => ({ ...prev, [name]: formatted }));
  };

  const handleSave = async () => {
    if (!tenant?.id) return;
    const products = mergeStandardWithPrices(STANDARD_PRODUCTS, Array.from(tenantPrices.values()));

    // Monta a lista de gravações: só itens com valor válido e diferente do gravado.
    const toSave: { name: string; price: number }[] = [];
    for (const product of products) {
      const raw = priceInputs[product.name];
      if (raw === undefined || String(raw).trim() === '') continue;
      const parsed = parsePriceInput(raw);
      if (parsed === null) {
        toast.error(`Preço inválido em "${product.name}". Use um número maior ou igual a zero.`);
        return;
      }
      const existing = tenantPrices.get(product.name);
      if (existing && existing.price === parsed) continue; // sem mudança
      toSave.push({ name: product.name, price: parsed });
    }

    if (toSave.length === 0) {
      toast.info('Nenhuma alteração de preço para salvar.');
      return;
    }

    setIsSaving(true);
    const results: { name: string; ok: boolean; error?: any }[] = [];
    let rlsSuspected = false;

    for (const { name, price } of toSave) {
      const existing = tenantPrices.get(name);
      try {
        if (existing) {
          const { error } = await supabase
            .from('products')
            .update({ price })
            .eq('id', existing.id);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from('products')
            .insert({ tenant_id: tenant.id, name, price });
          if (error) throw error;
        }
        results.push({ name, ok: true });
      } catch (error: any) {
        console.error(`Erro ao salvar preço de "${name}":`, error);
        const msg = `${error?.message || ''} ${error?.code || ''}`.toLowerCase();
        if (
          msg.includes('row-level security') ||
          msg.includes('permission') ||
          msg.includes('policy') ||
          error?.code === '42501'
        ) {
          rlsSuspected = true;
        }
        results.push({ name, ok: false, error });
      }
    }

    const failed = results.filter((r) => !r.ok).length;
    const succeeded = results.length - failed;

    if (failed === 0) {
      toast.success('Preços atualizados!');
    } else if (rlsSuspected) {
      toast.error('Não foi possível salvar os preços. Pode faltar permissão no banco (RLS).');
    } else {
      toast.error(`Não foi possível salvar ${failed} de ${results.length} itens. Tente novamente.`);
      if (succeeded > 0) {
        toast.success(`${succeeded} item(ns) salvo(s).`);
      }
    }

    // Reconciliação: re-busca os preços para refletir o estado real do banco.
    await fetchPrices();
    setIsSaving(false);
  };

  if (authLoading || !tenant?.id || isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const products = mergeStandardWithPrices(STANDARD_PRODUCTS, Array.from(tenantPrices.values()));

  return (
    <div className="container mx-auto max-w-3xl p-4 sm:p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Tag className="h-7 w-7 text-blue-600" />
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Preços de Produtos</h1>
          <p className="text-sm text-muted-foreground">
            Cadastre o preço de cada produto para gerar o orçamento nas solicitações.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tabela de Preços</CardTitle>
          <CardDescription>
            Deixe em branco os produtos que você não vende. Use vírgula ou ponto para os centavos.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            {products.map((product) => {
              const hasPrice = (priceInputs[product.name] ?? '').trim() !== '';
              return (
                <div
                  key={product.name}
                  className={`flex items-center justify-between gap-4 rounded-xl border p-3 transition-colors ${
                    hasPrice
                      ? 'border-blue-200 bg-blue-50/50 dark:border-blue-900/50 dark:bg-blue-900/10'
                      : 'border-muted bg-muted/20'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold truncate">{product.name}</p>
                    <p className="text-xs text-muted-foreground">Unidade: {product.unit}</p>
                  </div>
                  <div className="relative w-32 sm:w-40">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">
                      R$
                    </span>
                    <Input
                      type="text"
                      inputMode="decimal"
                      placeholder="0,00"
                      className="h-11 rounded-xl border-2 pl-9 text-right font-bold tabular-nums focus-visible:ring-blue-500"
                      value={priceInputs[product.name] ?? ''}
                      onChange={(e) => handleInputChange(product.name, e.target.value)}
                      onBlur={() => handleInputBlur(product.name)}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <Separator />

          <div className="flex justify-end">
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Salvar preços
            </Button>
          </div>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground text-center">
        {products.filter((p) => p.price !== null).length} de {products.length} produtos com preço cadastrado
      </p>
    </div>
  );
}
