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
      // 1. Buscar todos os funcionários (profiles)
      // Removendo filtro tenant_id que está causando erro 'column profiles.tenant_id does not exist'
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, name, role');

      if (profilesError) {
        console.error('Erro ao buscar perfis:', profilesError);
        throw profilesError;
      }

      // Filtrar apenas os funcionários (workers)
      const workerProfiles = (profiles || []).filter(p => p.role === 'worker');

      // 2. Buscar todos os clientes do tenant (esta tabela tem tenant_id)
      const { data: clients, error: clientsError } = await supabase
        .from('clients')
        .select('*')
        .eq('tenant_id', tenant.id);

      if (clientsError) {
        console.error('Erro ao buscar clientes:', clientsError);
        throw clientsError;
      }

      const formattedClients = (clients || []).map(c => {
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

      // Organizar por funcionário (baseado nos IDs que aparecem nos clientes do tenant)
      const revenueByWorker: WorkerRevenue[] = workerProfiles.map(worker => {
        const workerClients = formattedClients.filter(c => c.worker_id === worker.id);
        const workerTotal = workerClients.reduce((acc, c) => acc + c.service_value, 0);
        
        return {
          id: worker.id,
          name: worker.name || 'Sem Nome',
          total_revenue: workerTotal,
          clients: workerClients
        };
      }).filter(w => w.clients.length > 0 || w.total_revenue > 0);

      // Adicionar categoria para "Sem funcionário atribuído"
      const unassignedClients = formattedClients.filter(c => !c.worker_id);
      if (unassignedClients.length > 0) {
        revenueByWorker.push({
          id: 'unassigned',
          name: 'Sem Atribuição',
          total_revenue: unassignedClients.reduce((acc, c) => acc + c.service_value, 0),
          clients: unassignedClients
        });
      }

      setWorkersData(revenueByWorker.sort((a, b) => b.total_revenue - a.total_revenue));
    } catch (error) {
      console.error('Erro na busca financeira:', error);
      toast.error('Erro ao carregar dados. Verifique o console.');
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
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-blue-600" />
              Análise de Receita Desejável
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3 items-end">
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="minFee">Mensalidade Mínima (R$)</Label>
                <Input 
                  id="minFee" 
                  type="number" 
                  value={minDesiredFee || ''}
                  onChange={(e) => setMinDesiredFee(Number(e.target.value))}
                />
              </div>
              <Button onClick={checkUnderpaidClients} className="bg-blue-600 hover:bg-blue-700">
                <Search className="h-4 w-4 mr-2" />
                Analisar
              </Button>
            </div>

            {showUnderpaid && underpaidClients.length > 0 && (
              <div className="mt-4 p-4 bg-white rounded-lg border border-yellow-200 space-y-3">
                <h3 className="text-sm font-bold text-yellow-800 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  Valores Defasados:
                </h3>
                <div className="grid gap-2">
                  {underpaidClients.map(client => (
                    <div key={client.id} className="flex justify-between items-center text-sm p-2 bg-yellow-50 rounded border border-yellow-100">
                      <span>{client.name}</span>
                      <div className="flex items-center gap-3">
                        <span className="line-through text-muted-foreground">{formatCurrency(client.service_value)}</span>
                        <span className="font-bold text-green-700">{formatCurrency(minDesiredFee)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-primary text-primary-foreground">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium opacity-80">Receita Total Estimada</p>
                <h2 className="text-3xl font-bold">{formatCurrency(totalRevenue)}</h2>
              </div>
              <DollarSign className="h-10 w-10 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Users className="h-5 w-5 text-blue-600" />
            Por Funcionário
          </h2>

          {loading ? (
            <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin" /></div>
          ) : (
            <Accordion type="single" collapsible className="w-full space-y-3">
              {workersData.map((worker) => (
                <AccordionItem key={worker.id} value={worker.id} className="border rounded-xl bg-card overflow-hidden shadow-sm px-0">
                  <div className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-3 flex-1">
                      <div className="h-10 w-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                        {worker.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold">{worker.name}</p>
                        <p className="text-xs text-muted-foreground">{worker.clients.length} clientes</p>
                      </div>
                    </div>
                    <div className="text-right mr-4">
                      <p className="text-sm font-bold text-green-700">{formatCurrency(worker.total_revenue)}</p>
                    </div>
                    <AccordionTrigger className="py-4" />
                  </div>
                  <AccordionContent className="border-t bg-slate-50/50 p-4">
                    <div className="grid gap-2">
                      {worker.clients.map((client) => (
                        <div key={client.id} className="flex justify-between items-center py-2 px-3 bg-white rounded border text-sm shadow-sm">
                          <span>{client.name}</span>
                          <span className="font-bold text-blue-600">{formatCurrency(client.service_value)}</span>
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
