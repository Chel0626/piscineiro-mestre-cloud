'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useClientDetails } from '@/hooks/useClientDetails';
import { useProductRequests, ProductItem } from '@/hooks/useProductRequests';
import { STANDARD_PRODUCTS } from '@/lib/products';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, ShoppingCart, Plus, Minus, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function SolicitarProdutosPage() {
  const params = useParams();
  const router = useRouter();
  const clientId = params.clientId as string;

  const { client, isLoading } = useClientDetails(clientId);
  const { getActiveRequestForClient, createRequest, updateRequestProducts } = useProductRequests();

  const [selectedProductsToRequest, setSelectedProductsToRequest] = useState<Record<string, number>>({});
  const [initialProductRequestIds, setInitialProductRequestIds] = useState<Set<string>>(new Set());
  const [activeProductRequestId, setActiveProductRequestId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Carregar solicitação em aberto para o cliente (preserva a lógica de não pedir duas vezes a mesma coisa)
  useEffect(() => {
    const checkActiveRequest = async () => {
      if (!clientId) return;

      const activeRequest = await getActiveRequestForClient(clientId);
      if (!activeRequest) return;

      setActiveProductRequestId(activeRequest.id);

      const productsList = (activeRequest.products || (activeRequest as any).items || []) as any[];
      const productsMap: Record<string, number> = {};
      const initialIds = new Set<string>();

      productsList.forEach(item => {
        if (typeof item !== 'object' || item === null) return;
        const itemId: string | null = item.id || null;
        const qty: number = item.quantity || 1;

        const product = itemId
          ? STANDARD_PRODUCTS.find(p => p.id === itemId)
          : STANDARD_PRODUCTS.find(p => p.name.toLowerCase() === String(item.name || '').trim().toLowerCase());

        if (product) {
          productsMap[product.id] = (productsMap[product.id] || 0) + qty;
          initialIds.add(product.id);
        }
      });

      if (Object.keys(productsMap).length > 0) {
        setSelectedProductsToRequest(productsMap);
        setInitialProductRequestIds(initialIds);
      }
      if (activeRequest.notes) setNotes(activeRequest.notes);
    };

    checkActiveRequest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);

  const updateProductQuantity = (productId: string, quantity: number) => {
    setSelectedProductsToRequest(prev => {
      const updated = { ...prev };
      if (quantity <= 0) delete updated[productId];
      else updated[productId] = quantity;
      return updated;
    });
  };

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return STANDARD_PRODUCTS;
    return STANDARD_PRODUCTS.filter(p => p.name.toLowerCase().includes(query));
  }, [searchQuery]);

  const selectedProducts: ProductItem[] = useMemo(() => {
    return Object.entries(selectedProductsToRequest)
      .filter(([, quantity]) => quantity > 0)
      .map(([id, quantity]) => {
        const product = STANDARD_PRODUCTS.find(p => p.id === id);
        return { id, name: product?.name ?? id, quantity };
      });
  }, [selectedProductsToRequest]);

  const handleBack = () => {
    router.push('/dashboard');
  };

  const handleSubmit = async () => {
    if (!client) return;
    if (selectedProducts.length === 0) {
      toast.error('Selecione ao menos um produto.');
      return;
    }

    setIsSaving(true);
    try {
      let ok = true;
      if (activeProductRequestId) {
        ok = await updateRequestProducts(activeProductRequestId, selectedProducts, notes || undefined);
      } else {
        await createRequest({
          clientId,
          clientName: client.name,
          clientPhone: client.phone ?? '',
          products: selectedProducts,
          notes: notes || undefined,
        });
      }

      if (ok) {
        router.push('/dashboard');
      }
    } catch (error) {
      console.error('Erro ao enviar solicitação:', error);
      toast.error('Erro ao enviar solicitação');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-4 sm:p-6">
        <div className="max-w-4xl mx-auto">
          <p className="text-sm">Carregando dados do cliente...</p>
        </div>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-4 sm:p-6">
        <div className="max-w-4xl mx-auto space-y-4">
          <Button
            variant="outline"
            onClick={handleBack}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
          <p className="text-sm">Não foi possível carregar os dados do cliente.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-4 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-4">
        <div>
          <Button
            variant="outline"
            onClick={handleBack}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
        </div>

        <Card className="border-blue-200 dark:border-blue-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl font-bold text-blue-700 dark:text-blue-300">
              <ShoppingCart className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              Solicitar Produtos — {client.name}
            </CardTitle>
            <CardDescription className="text-sm text-gray-600 dark:text-gray-400">
              {client.phone || 'Telefone não informado'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {activeProductRequestId && (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Já existe uma solicitação em aberto para este cliente. Os itens marcados como
                {' '}<span className="font-medium">&quot;já no pedido&quot;</span> serão atualizados.
              </p>
            )}

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Buscar produto..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <ul className="divide-y divide-gray-100 dark:divide-gray-800 rounded-lg border border-gray-200 dark:border-gray-800">
              {filteredProducts.map((product) => {
                const quantity = selectedProductsToRequest[product.id] || 0;
                const hasQuantity = quantity > 0;
                const isInitial = initialProductRequestIds.has(product.id);

                return (
                  <li
                    key={product.id}
                    className={cn(
                      'flex items-center justify-between gap-3 px-3 py-2.5',
                      hasQuantity && 'bg-blue-50 dark:bg-blue-900/20'
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                          {product.name}
                        </span>
                        {isInitial && (
                          <Badge variant="secondary" className="text-[10px]">
                            já no pedido
                          </Badge>
                        )}
                      </div>
                      <span className="text-xs text-gray-500 dark:text-gray-400">{product.unit}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-10 w-10 rounded-full"
                        onClick={() => updateProductQuantity(product.id, Math.max(0, quantity - 1))}
                        disabled={!hasQuantity}
                      >
                        <Minus className="h-5 w-5" />
                      </Button>
                      <span className="w-8 text-center text-base font-bold tabular-nums">
                        {quantity}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-10 w-10 rounded-full"
                        onClick={() => updateProductQuantity(product.id, quantity + 1)}
                      >
                        <Plus className="h-5 w-5" />
                      </Button>
                    </div>
                  </li>
                );
              })}
              {filteredProducts.length === 0 && (
                <li className="px-3 py-4 text-center text-sm text-gray-500 dark:text-gray-400">
                  Nenhum produto encontrado.
                </li>
              )}
            </ul>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Observações (opcional)
              </label>
              <Textarea
                placeholder="Alguma observação sobre a solicitação?"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </div>

            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isSaving || selectedProducts.length === 0}
              className="w-full h-12 text-sm font-bold"
            >
              <ShoppingCart className="mr-2 h-5 w-5" />
              {isSaving ? 'Enviando...' : 'Enviar Solicitação'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
