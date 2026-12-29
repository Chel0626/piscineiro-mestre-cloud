'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { FileText, Loader2, Plus, CheckCircle, Calendar, Wrench } from 'lucide-react';
import { formatCurrency } from '@/lib/currency';
import { ClienteAvulsoModal } from '@/components/ClienteAvulsoModal';

interface AdHocRow {
  id: string;
  name: string;
  service_type: string;
  service_value: number;
  service_date: string;
  client_id: string | null;
  service_description?: string;
  status?: string;
  details?: {
    status?: string;
    [key: string]: any;
  };
  [key: string]: any;
}

export default function OrcamentosPage() {
  const { tenant, authLoading } = useAuth();
  const [rows, setRows] = useState<AdHocRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [modalState, setModalState] = useState<{ open: boolean; orcamento: AdHocRow | null }>({
    open: false,
    orcamento: null,
  });

  const fetchOrcamentos = async () => {
    if (!tenant?.id) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('ad_hoc_clients')
        .select('*')
        .eq('tenant_id', tenant.id)
        .order('service_date', { ascending: false });

      if (error) throw error;
      setRows((data || []) as AdHocRow[]);
    } catch (error) {
      console.error('Erro ao carregar orçamentos:', error);
      toast.error('Não foi possível carregar os orçamentos.');
      setRows([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (tenant?.id) {
      fetchOrcamentos();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenant?.id]);

  const handleCloseModal = () => {
    setModalState({ open: false, orcamento: null });
    fetchOrcamentos();
  };

  const orcamentos = rows.filter((r) => r.details?.status === 'orcamento');
  const realizados = rows.filter((r) => r.details?.status === 'completed');

  const formatDate = (value: string) => {
    if (!value) return '';
    const date = new Date(value);
    return isNaN(date.getTime()) ? '' : date.toLocaleDateString('pt-BR');
  };

  const renderCard = (row: AdHocRow, variant: 'orcamento' | 'realizado') => (
    <Card key={row.id}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <p className="font-semibold truncate">{row.name}</p>
              {variant === 'orcamento' ? (
                <Badge className="border-transparent bg-amber-100 text-amber-800 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-300">
                  Orçamento
                </Badge>
              ) : (
                <Badge className="border-transparent bg-green-100 text-green-800 hover:bg-green-100 dark:bg-green-900/30 dark:text-green-300">
                  Realizado
                </Badge>
              )}
            </div>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Wrench className="h-3.5 w-3.5" />
              {row.service_type}
            </p>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />
              {formatDate(row.service_date)}
            </p>
          </div>
          <div className="text-right">
            <p className="font-bold text-green-700 dark:text-green-400">
              {formatCurrency(Number(row.service_value) || 0)}
            </p>
          </div>
        </div>

        {variant === 'orcamento' && (
          <div className="mt-3 flex justify-end">
            <Button
              size="sm"
              className="bg-green-600 hover:bg-green-700 text-white"
              onClick={() => setModalState({ open: true, orcamento: row })}
            >
              <CheckCircle className="mr-2 h-4 w-4" />
              Marcar como Realizado
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );

  if (authLoading || !tenant?.id || isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-3xl p-4 sm:p-6 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <FileText className="h-7 w-7 text-blue-600" />
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Orçamentos / Avulsos</h1>
            <p className="text-sm text-muted-foreground">
              Acompanhe seus orçamentos e serviços avulsos realizados.
            </p>
          </div>
        </div>
        <Button
          className="bg-blue-600 hover:bg-blue-700 text-white shrink-0"
          onClick={() => setModalState({ open: true, orcamento: null })}
        >
          <Plus className="mr-2 h-4 w-4" />
          Novo
        </Button>
      </div>

      <Tabs defaultValue="orcamentos" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="orcamentos">Orçamentos</TabsTrigger>
          <TabsTrigger value="realizados">Serviços realizados</TabsTrigger>
        </TabsList>

        <TabsContent value="orcamentos" className="space-y-3 pt-2">
          {orcamentos.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              Nenhum orçamento ainda
            </p>
          ) : (
            orcamentos.map((row) => renderCard(row, 'orcamento'))
          )}
        </TabsContent>

        <TabsContent value="realizados" className="space-y-3 pt-2">
          {realizados.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              Nenhum serviço realizado ainda
            </p>
          ) : (
            realizados.map((row) => renderCard(row, 'realizado'))
          )}
        </TabsContent>
      </Tabs>

      <ClienteAvulsoModal
        isOpen={modalState.open}
        onClose={handleCloseModal}
        orcamentoParaConverter={modalState.orcamento ?? undefined}
      />
    </div>
  );
}
