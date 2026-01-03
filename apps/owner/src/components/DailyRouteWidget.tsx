'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Clock, MapPin, User } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Worker {
  id: string;
  name: string;
  avatarUrl?: string;
}

interface Client {
  id: string;
  name: string;
  address: string;
  neighborhood: string;
  worker_id: string | null;
}

interface Visit {
  client_id: string;
  status: 'completed'; // We assume existence means completed for now
}

interface WorkerRoute {
  worker: Worker;
  clients: {
    client: Client;
    status: 'pending' | 'completed';
  }[];
}

export function DailyRouteWidget() {
  const { user, tenant } = useAuth();
  const [routes, setRoutes] = useState<WorkerRoute[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!tenant) return;
      setLoading(true);

      try {
        // 1. Get today's day of week
        const daysOfWeek = [
          'Domingo',
          'Segunda-feira',
          'Terça-feira',
          'Quarta-feira',
          'Quinta-feira',
          'Sexta-feira',
          'Sábado'
        ];
        const today = new Date();
        const dayName = daysOfWeek[today.getDay()];
        const todayDateStr = today.toISOString().split('T')[0]; // YYYY-MM-DD

        // 2. Fetch workers
        const { data: members } = await supabase
          .from('tenant_members')
          .select('user_id, role')
          .eq('tenant_id', tenant.id)
          .eq('role', 'worker');

        const workerIds = members?.map(m => m.user_id) || [];
        
        // Fetch worker profiles
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, name, avatar_url') // Assuming avatar_url exists, if not we handle it
          .in('id', workerIds);

        const workersMap = new Map<string, Worker>();
        profiles?.forEach(p => {
          workersMap.set(p.id, {
            id: p.id,
            name: p.name || 'Sem Nome',
            avatarUrl: p.avatar_url
          });
        });

        // 3. Fetch clients for today
        // We fetch all clients and filter in JS to handle both visit_days array and legacy visit_day string
        const { data: clients } = await supabase
          .from('clients')
          .select('id, name, address, neighborhood, worker_id, visit_days, visit_day')
          .eq('tenant_id', tenant.id);

        const todaysClients = clients?.filter(client => {
          const hasDayInArray = Array.isArray(client.visit_days) && client.visit_days.includes(dayName);
          const hasDayInString = client.visit_day === dayName;
          return hasDayInArray || hasDayInString;
        }) || [];

        // 4. Fetch visits for today
        // We check the 'visits' table (created in SUPABASE_FIX_VISITS_TABLE.sql)
        // We need to filter by date range for today
        const startOfDay = new Date(today.setHours(0, 0, 0, 0)).toISOString();
        const endOfDay = new Date(today.setHours(23, 59, 59, 999)).toISOString();

        const { data: visits } = await supabase
          .from('visits')
          .select('client_id')
          .eq('tenant_id', tenant.id)
          .gte('date', startOfDay)
          .lte('date', endOfDay);

        const completedClientIds = new Set(visits?.map(v => v.client_id));

        // 5. Group by worker
        const routesMap = new Map<string, WorkerRoute>();

        // Initialize routes for all workers (even if empty)
        workersMap.forEach(worker => {
          routesMap.set(worker.id, {
            worker,
            clients: []
          });
        });

        // Add "Unassigned" group if needed, but user asked for "Cada funcionario deve receber um card"
        // We can add unassigned clients to a special group or ignore them based on requirements.
        // Let's add them to a "Sem Técnico" group if there are any.
        const unassignedWorker: Worker = { id: 'unassigned', name: 'Sem Técnico' };
        
        todaysClients.forEach(client => {
          const workerId = client.worker_id || 'unassigned';
          
          if (workerId === 'unassigned' && !routesMap.has('unassigned')) {
             routesMap.set('unassigned', { worker: unassignedWorker, clients: [] });
          }

          const route = routesMap.get(workerId);
          if (route) {
            route.clients.push({
              client,
              status: completedClientIds.has(client.id) ? 'completed' : 'pending'
            });
          }
        });

        // Convert map to array and sort
        const routesArray = Array.from(routesMap.values()).filter(r => r.clients.length > 0 || r.worker.id !== 'unassigned');
        setRoutes(routesArray);

      } catch (error) {
        console.error("Error fetching daily routes:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [tenant]);

  if (loading) {
    return <div className="animate-pulse h-40 bg-slate-100 rounded-lg"></div>;
  }

  if (routes.length === 0) {
    return (
      <Card className="bg-slate-50">
        <CardContent className="p-6 text-center text-muted-foreground">
          Nenhum roteiro encontrado para hoje.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-slate-900">Roteiros do Dia</h3>
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {routes.map((route) => (
          <Card key={route.worker.id} className="overflow-hidden border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10 border-2 border-white shadow-sm">
                  <AvatarImage src={route.worker.avatarUrl} />
                  <AvatarFallback className="bg-blue-100 text-blue-700">
                    {route.worker.name.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <CardTitle className="text-base font-bold text-slate-800">
                    {route.worker.name}
                  </CardTitle>
                  <p className="text-xs text-slate-500 font-medium">
                    {route.clients.length} visitas agendadas
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100">
                {route.clients.length === 0 ? (
                  <div className="p-4 text-sm text-slate-500 text-center">
                    Sem visitas para hoje.
                  </div>
                ) : (
                  route.clients.map(({ client, status }) => (
                    <div key={client.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                      <div className="flex items-start gap-3 overflow-hidden">
                        <div className={`mt-1 h-2 w-2 rounded-full flex-shrink-0 ${status === 'completed' ? 'bg-green-500' : 'bg-slate-300'}`} />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">
                            {client.name}
                          </p>
                          <div className="flex items-center gap-1 text-xs text-slate-500 truncate">
                            <MapPin className="h-3 w-3" />
                            {client.neighborhood || 'Sem bairro'}
                          </div>
                        </div>
                      </div>
                      
                      <Badge 
                        variant={status === 'completed' ? 'default' : 'outline'}
                        className={status === 'completed' 
                          ? 'bg-green-100 text-green-700 hover:bg-green-100 border-green-200 shadow-none' 
                          : 'text-slate-500 border-slate-200 bg-white'
                        }
                      >
                        {status === 'completed' ? (
                          <div className="flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Concluído</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span>Pendente</span>
                          </div>
                        )}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
