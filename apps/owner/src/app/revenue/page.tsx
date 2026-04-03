'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/Header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Accordion, 
  AccordionContent, 
  AccordionItem, 
  AccordionTrigger 
} from "@/components/ui/accordion";
import { 
  DollarSign, 
  Users, 
  TrendingDown, 
  ArrowLeft, 
  Search,
  AlertTriangle,
  Loader2
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';

interface Client {
  id: string;
  name: string;
  service_value: number;
  worker_id: string;
}

interface WorkerRevenue {
  id: string;
  name: string;
  total_revenue: number;
  clients: Client[];
}

export default function RevenuePage() {
  const router = useRouter();
  const { tenant } = useAuth();
  const [loading, setLoading] = useState(true);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [workersData, setWorkersData] = useState<WorkerRevenue[]>([]);
  const [minDesiredFee, setMinDesiredFee] = useState<number>(0);
  const [underpaidClients, setUnderpaidClients] = useState<Client[]>([]);
  const [showUnderpaid, setShowUnderpaid] = useState(false);

  async function fetchData() {
    if (!tenant?.id) return;
    
    setLoading(true);
    try {
      // BUSCA 1: BUSCAR TODOS OS FUNCIONÁRIOS (PROFILES) SEM FILTRAR POR TENANT_ID
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, name, role'); // Removendo select(*) para ser mais seguro

      if (profilesError) {
        console.error('Erro ao buscar perfis:', profilesError);
        // Não lançaremos erro aqui para tentar carregar os clientes pelo menos
      }

      const allWorkers = (profiles || []).filter(p => p.role === 'worker');

      // BUSCA 2: BUSCAR TODOS OS CLIENTES DO TENANT
      const { data: clients, error: clientsError } = await supabase
        .from('clients')
        .select('*')
        .eq('tenant_id', tenant.id);

      if (clientsError) {
        console.error('Erro ao buscar clientes:', clientsError);
        throw clientsError;
      }

      console.log('Clientes encontrados para receita:', clients?.length);

      const formattedClients = (clients || []).map(c => {
        // Fallbacks para nomes de colunas
        const value = c.service_value ?? c.monthly_fee ?? c.serviceValue ?? 0;
        const workerId = c.worker_id ?? c.assigned_worker_id ?? c.workerId ?? null;
        
        return {
          id: c.id,
          name: c.name,
          service_value: Number(value) || 0,
          worker_id: workerId
        };
      });

      // Calcular receita total
      const total = formattedClients.reduce((acc, client) => acc + client.service_value, 0);
      setTotalRevenue(total);

      // Mapear Receita por Funcionário (Apenas funcionários que têm clientes nesta empresa)
      const revenueByWorker: WorkerRevenue[] = [];

      // Criar um mapa de faturamento por worker_id a partir dos clientes da empresa
      const faturamentoPorWorker: Record<string, { total: number, clients: any[] }> = {};
      
      formattedClients.forEach(client => {
        const wid = client.worker_id || 'unassigned';
        if (!faturamentoPorWorker[wid]) {
          faturamentoPorWorker[wid] = { total: 0, clients: [] };
        }
        faturamentoPorWorker[wid].total += client.service_value;
        faturamentoPorWorker[wid].clients.push(client);
      });

      // Transformar o mapa no formato para a UI
      Object.keys(faturamentoPorWorker).forEach(wid => {
        if (wid === 'unassigned') return; // Tratamos depois

        const profile = allWorkers.find(p => p.id === wid);
        revenueByWorker.push({
          id: wid,
          name: profile?.name || 'Funcionário Desconhecido',
          total_revenue: faturamentoPorWorker[wid].total,
          clients: faturamentoPorWorker[wid].clients
        });
      });

      // Adicionar categoria para "Sem funcionário atribuído"
      if (faturamentoPorWorker['unassigned']) {
        revenueByWorker.push({
          id: 'unassigned',
          name: 'Sem Atribuição',
          total_revenue: faturamentoPorWorker['unassigned'].total,
          clients: faturamentoPorWorker['unassigned'].clients
        });
      }

      setWorkersData(revenueByWorker.sort((a, b) => b.total_revenue - a.total_revenue));
    } catch (error) {
      console.error('Erro crítico na busca financeira:', error);
      toast.error('Não foi possível carregar os dados financeiros.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (tenant?.id) fetchData();
  }, [tenant?.id]);

  const checkUnderpaidClients = () => {
    if (minDesiredFee <= 0) return;
    const allClients = workersData.flatMap(w => w.clients);
    const underpaid = allClients.filter(c => c.service_value < minDesiredFee);
    setUnderpaidClients(underpaid);
    setShowUnderpaid(true);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="flex-1 p-4 sm:p-6 space-y-6 container mx-auto max-w-4xl">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push('/')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-2xl font-bold tracking-tight">Receita Mensal Detalhada</h1>
        </div>

        <Card className="border-blue-200 bg-blue-50/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-blue-600" />
              Análise de Mensalidades Defasadas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2 items-end">
              <div className="flex-1 space-y-1">
                <Label htmlFor="minFee" className="text-xs">Valor Alvo (R$)</Label>
                <Input 
                  id="minFee" 
                  type="number" 
                  placeholder="300"
                  value={minDesiredFee || ''}
                  onChange={(e) => setMinDesiredFee(Number(e.target.value))}
                />
              </div>
              <Button onClick={checkUnderpaidClients} className="bg-blue-600">
                <Search className="h-4 w-4 mr-2" /> Analisar
              </Button>
            </div>

            {showUnderpaid && underpaidClients.length > 0 && (
              <div className="mt-3 p-3 bg-white rounded border border-yellow-200 space-y-2 max-h-48 overflow-y-auto">
                {underpaidClients.map(client => (
                  <div key={client.id} className="flex justify-between items-center text-xs p-2 bg-yellow-50 rounded">
                    <span className="font-medium">{client.name}</span>
                    <div className="flex gap-2">
                      <span className="line-through opacity-50">{formatCurrency(client.service_value)}</span>
                      <span className="font-bold text-green-700">{formatCurrency(minDesiredFee)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-slate-900 text-white">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium opacity-70 uppercase tracking-wider">Faturamento Mensal Estimado</p>
                <h2 className="text-3xl font-bold mt-1 text-blue-400">{formatCurrency(totalRevenue)}</h2>
              </div>
              <div className="bg-blue-500/20 p-3 rounded-xl border border-blue-500/20">
                <DollarSign className="h-8 w-8 text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2 text-slate-800">
            <Users className="h-5 w-5 text-blue-600" />
            Divisão por Profissional
          </h2>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
              <Loader2 className="h-8 w-8 animate-spin mb-2" />
              <p className="text-sm">Cruzando dados de clientes...</p>
            </div>
          ) : workersData.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-xl border-2 border-dashed">
               <p className="text-slate-400">Nenhum cliente com valor de serviço cadastrado.</p>
            </div>
          ) : (
            <Accordion type="single" collapsible className="w-full space-y-2">
              {workersData.map((worker) => (
                <AccordionItem key={worker.id} value={worker.id} className="border rounded-xl bg-card shadow-sm px-0 border-slate-200">
                  <div className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold border border-blue-100">
                        {worker.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{worker.name}</p>
                        <p className="text-[10px] text-slate-400 uppercase font-bold">{worker.clients.length} clientes ativos</p>
                      </div>
                    </div>
                    <div className="text-right mr-4">
                      <p className="font-bold text-green-600">{formatCurrency(worker.total_revenue)}</p>
                    </div>
                    <AccordionTrigger className="hover:no-underline" />
                  </div>
                  <AccordionContent className="border-t bg-slate-50/30 p-4">
                    <div className="grid gap-2">
                      {worker.clients.map((client) => (
                        <div key={client.id} className="flex justify-between items-center py-2 px-3 bg-white rounded-lg border border-slate-100 text-sm">
                          <span className="text-slate-600">{client.name}</span>
                          <span className="font-bold text-slate-900">{formatCurrency(client.service_value)}</span>
                        </div>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </div>
      </main>
    </div>
  );
}
