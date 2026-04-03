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
  User as UserIcon,
  ChevronDown,
  AlertTriangle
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
      // 1. Buscar todos os funcionários (profiles com role worker)
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .eq('tenant_id', tenant.id)
        .eq('role', 'worker');

      if (profilesError) {
        console.error('Erro detalhado Supabase (profiles):', profilesError);
        throw profilesError;
      }
      
      console.log('Profiles encontrados:', profiles);

      // 2. Buscar todos os clientes do tenant
      const { data: clients, error: clientsError } = await supabase
        .from('clients')
        .select('*')
        .eq('tenant_id', tenant.id);

      if (clientsError) {
        console.error('Erro detalhado Supabase (clientes):', clientsError);
        throw clientsError;
      }
      
      console.log('Clientes brutos do banco:', clients);

      const formattedClients = (clients || []).map(c => {
        // Tenta pegar de service_value ou monthly_fee caso o nome varie
        const value = c.service_value ?? c.monthly_fee ?? 0;
        const workerId = c.worker_id ?? c.assigned_worker_id ?? null;
        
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

      // Organizar por funcionário
      const revenueByWorker: WorkerRevenue[] = (profiles || []).map(worker => {
        const workerClients = formattedClients.filter(c => c.worker_id === worker.id);
        const workerTotal = workerClients.reduce((acc, c) => acc + c.service_value, 0);
        
        return {
          id: worker.id,
          name: worker.name,
          total_revenue: workerTotal,
          clients: workerClients
        };
      });

      // Adicionar categoria para "Sem funcionário atribuído" se houver clientes órfãos
      const unassignedClients = formattedClients.filter(c => !c.worker_id);
      if (unassignedClients.length > 0) {
        revenueByWorker.push({
          id: 'unassigned',
          name: 'Sem Atribuição',
          total_revenue: unassignedClients.reduce((acc, c) => acc + c.service_value, 0),
          clients: unassignedClients
        });
      }
        revenueByWorker.push({
          id: 'unassigned',
          name: 'Sem Atribuição',
          total_revenue: unassignedClients.reduce((acc, c) => acc + c.monthly_fee, 0),
          clients: unassignedClients
        });
      }

      setWorkersData(revenueByWorker.sort((a, b) => b.total_revenue - a.total_revenue));
    } catch (error) {
      console.error('Erro ao buscar dados financeiros:', error);
      toast.error('Erro ao carregar dados de receita');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, [tenant]);

  const checkUnderpaidClients = () => {
    if (minDesiredFee <= 0) {
      toast.info('Insira um valor mínimo desejado');
      return;
    }

    const allClients = workersData.flatMap(w => w.clients);
    const underpaid = allClients.filter(c => c.monthly_fee < minDesiredFee);
    setUnderpaidClients(underpaid);
    setShowUnderpaid(true);
    
    if (underpaid.length === 0) {
      toast.success('Nenhum cliente com valor abaixo do desejado!');
    } else {
      toast.warning(`Encontrados ${underpaid.length} clientes com valor defasado.`);
    }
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

        {/* Topo: Receita Desejada */}
        <Card className="border-blue-200 bg-blue-50/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-blue-600" />
              Análise de Receita Desejável
            </CardTitle>
            <CardDescription>Defina um valor mínimo de mensalidade para identificar defasagens</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3 items-end">
              <div className="flex-1 max-w-[200px] space-y-1.5">
                <Label htmlFor="minFee">Mensalidade Mínima (R$)</Label>
                <Input 
                  id="minFee" 
                  type="number" 
                  placeholder="Ex: 300"
                  value={minDesiredFee || ''}
                  onChange={(e) => setMinDesiredFee(Number(e.target.value))}
                  className="bg-background"
                />
              </div>
              <Button onClick={checkUnderpaidClients} className="bg-blue-600 hover:bg-blue-700">
                <Search className="h-4 w-4 mr-2" />
                Analisar
              </Button>
              {showUnderpaid && (
                <Button variant="outline" onClick={() => setShowUnderpaid(false)}>Limpar</Button>
              )}
            </div>

            {showUnderpaid && underpaidClients.length > 0 && (
              <div className="mt-4 p-4 bg-white rounded-lg border border-yellow-200 space-y-3">
                <h3 className="text-sm font-bold text-yellow-800 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  Clientes com Valor Defasado:
                </h3>
                <div className="grid gap-2">
                  {underpaidClients.map(client => (
                    <div key={client.id} className="flex justify-between items-center text-sm p-2 bg-yellow-50 rounded border border-yellow-100">
                      <span className="font-medium text-yellow-900">{client.name}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-muted-foreground line-through decoration-red-400">{formatCurrency(client.service_value)}</span>
                        <span className="font-bold text-green-700">{formatCurrency(minDesiredFee)} (Alvo)</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Resumo Geral */}
        <Card className="bg-primary text-primary-foreground">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium opacity-80">Receita Total Mensal</p>
                <h2 className="text-3xl font-bold">{formatCurrency(totalRevenue)}</h2>
              </div>
              <div className="bg-white/20 p-3 rounded-full">
                <DollarSign className="h-8 w-8 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Receita por Funcionário */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Users className="h-5 w-5 text-muted-foreground" />
            Receita por Funcionário
          </h2>

          {loading ? (
            <div className="text-center py-10 text-muted-foreground">Carregando dados financeiros...</div>
          ) : (
            <div className="space-y-3">
              <Accordion type="single" collapsible className="w-full space-y-3">
                {workersData.map((worker) => (
                  <AccordionItem 
                    key={worker.id} 
                    value={worker.id}
                    className="border rounded-xl bg-card overflow-hidden px-0"
                  >
                    <div className="flex items-center justify-between px-4 py-2 hover:bg-muted/30 transition-colors">
                      <div className="flex items-center gap-3 flex-1">
                        <div className="h-10 w-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                          {worker.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold">{worker.name}</p>
                          <p className="text-xs text-muted-foreground">{worker.clients.length} clientes ativos</p>
                        </div>
                      </div>
                      <div className="text-right mr-4">
                        <p className="text-sm font-bold text-green-600">{formatCurrency(worker.total_revenue)}</p>
                        <p className="text-[10px] text-muted-foreground">Total Mensal</p>
                      </div>
                      <AccordionTrigger className="hover:no-underline py-4" />
                    </div>
                    
                    <AccordionContent className="border-t">
                      <div className="p-4 space-y-2 bg-muted/20">
                        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">Carteira de Clientes</p>
                        <div className="grid gap-2">
                          {worker.clients.map((client) => (
                            <div 
                              key={client.id} 
                              className="flex justify-between items-center py-2 px-3 bg-background rounded-lg border shadow-sm"
                            >
                              <span className="text-sm font-medium">{client.name}</span>
                              <span className="text-sm font-bold text-blue-600">{formatCurrency(client.service_value)}</span>
                            </div>
                          ))}
                        </div>
                        {worker.clients.length === 0 && (
                          <p className="text-center py-4 text-xs text-muted-foreground italic">Nenhum cliente atribuído.</p>
                        )}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
