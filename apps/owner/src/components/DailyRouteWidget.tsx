'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Clock, MapPin, User, RefreshCw } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";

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
  user_id?: string;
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
  const [refreshing, setRefreshing] = useState(false);
  const [debug, setDebug] = useState<string>('');

  const fetchData = async () => {
    if (!tenant) return;
    
    try {
      // 1. Get today's day of week - support both Portuguese and English formats
      const today = new Date();
      const dayIndex = today.getDay();
      
      // Portuguese names
      const daysOfWeekPT = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
      // English names (lowercase)
      const daysOfWeekEN = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      // Short Portuguese
      const daysOfWeekShortPT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
      // English short
      const daysOfWeekShortEN = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
      
      const dayNamePT = daysOfWeekPT[dayIndex];
      const dayNameEN = daysOfWeekEN[dayIndex];
      const dayNameShortPT = daysOfWeekShortPT[dayIndex];
      const dayNameShortEN = daysOfWeekShortEN[dayIndex];
      
      // All possible formats for today
      const todayVariants = [
        dayNamePT, // "Segunda-feira"
        dayNameEN, // "monday"
        dayNameShortPT, // "seg"
        dayNameShortEN, // "mon"
        dayNamePT.toLowerCase(), // "segunda-feira"
        dayNameEN.charAt(0).toUpperCase() + dayNameEN.slice(1), // "Monday"
      ];
      
      // Date range for today (in local timezone)
      const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0);
      const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);

      console.log('[DailyRouteWidget] Today variants:', todayVariants, 'Tenant:', tenant.id);
      console.log('[DailyRouteWidget] Date range:', startOfDay.toISOString(), '-', endOfDay.toISOString());

      // 2. Fetch ALL workers from tenant (including owner who may have workers assigned)
      const { data: members, error: membersError } = await supabase
        .from('tenant_members')
        .select('user_id, role')
        .eq('tenant_id', tenant.id)
        .in('role', ['worker', 'owner', 'solo']); // Include all roles that might have clients

      if (membersError) {
        console.error('[DailyRouteWidget] Error fetching members:', membersError);
      }

      console.log('[DailyRouteWidget] Members found:', members?.length, members);

      const allMemberIds = members?.map(m => m.user_id) || [];
      const workerMembers = members?.filter(m => m.role === 'worker') || [];
      const workerIds = workerMembers.map(m => m.user_id);
      
      // Fetch worker profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, name, avatar_url')
        .in('id', allMemberIds.length > 0 ? allMemberIds : ['00000000-0000-0000-0000-000000000000']);

      if (profilesError) {
        console.error('[DailyRouteWidget] Error fetching profiles:', profilesError);
      }

      console.log('[DailyRouteWidget] Profiles found:', profiles?.length, profiles);

      const workersMap = new Map<string, Worker>();
      profiles?.forEach(p => {
        // Only add workers (not owners/solos) to the worker map
        if (workerIds.includes(p.id)) {
          workersMap.set(p.id, {
            id: p.id,
            name: p.name || 'Sem Nome',
            avatarUrl: p.avatar_url
          });
        }
      });

      // 3. Fetch clients for today
      const { data: clients, error: clientsError } = await supabase
        .from('clients')
        .select('id, name, address, neighborhood, worker_id, visit_days, visit_day')
        .eq('tenant_id', tenant.id);

      if (clientsError) {
        console.error('[DailyRouteWidget] Error fetching clients:', clientsError);
      }

      console.log('[DailyRouteWidget] All clients:', clients?.length);

      // Helper function to check if a day matches any of today's variants
      const isDayToday = (day: string | null | undefined): boolean => {
        if (!day) return false;
        const dayLower = day.toLowerCase().trim();
        return todayVariants.some(variant => dayLower === variant.toLowerCase());
      };

      const todaysClients = clients?.filter(client => {
        // Check if visit_days array contains today
        if (Array.isArray(client.visit_days) && client.visit_days.length > 0) {
          return client.visit_days.some(isDayToday);
        }
        // Check legacy visit_day string
        if (client.visit_day) {
          return isDayToday(client.visit_day);
        }
        return false;
      }) || [];

      console.log('[DailyRouteWidget] Clients for today:', todaysClients.length, todaysClients.map(c => ({ 
        name: c.name, 
        worker_id: c.worker_id,
        visit_days: c.visit_days,
        visit_day: c.visit_day
      })));

      // 4. Fetch visits completed today
      const { data: visits, error: visitsError } = await supabase
        .from('visits')
        .select('client_id, user_id')
        .eq('tenant_id', tenant.id)
        .gte('date', startOfDay.toISOString())
        .lte('date', endOfDay.toISOString());

      if (visitsError) {
        console.error('[DailyRouteWidget] Error fetching visits:', visitsError);
      }

      console.log('[DailyRouteWidget] Completed visits today:', visits?.length, visits);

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

      // Add "Unassigned" group for clients without worker
      const unassignedWorker: Worker = { id: 'unassigned', name: 'Sem Técnico Atribuído' };
      
      todaysClients.forEach(client => {
        const workerId = client.worker_id || 'unassigned';
        
        if (workerId === 'unassigned' && !routesMap.has('unassigned')) {
          routesMap.set('unassigned', { worker: unassignedWorker, clients: [] });
        }

        // If worker exists in map, add client
        // If not (e.g., client assigned to owner/solo), create unassigned group
        const route = routesMap.get(workerId);
        if (route) {
          route.clients.push({
            client,
            status: completedClientIds.has(client.id) ? 'completed' : 'pending'
          });
        } else {
          // Client assigned to someone not in workers list (maybe owner)
          if (!routesMap.has('unassigned')) {
            routesMap.set('unassigned', { worker: unassignedWorker, clients: [] });
          }
          routesMap.get('unassigned')!.clients.push({
            client,
            status: completedClientIds.has(client.id) ? 'completed' : 'pending'
          });
        }
      });

      // Convert map to array - include workers with clients OR all workers even without clients
      const routesArray = Array.from(routesMap.values())
        .filter(r => r.clients.length > 0) // Only show workers/groups with clients today
        .sort((a, b) => {
          // Put unassigned at the end
          if (a.worker.id === 'unassigned') return 1;
          if (b.worker.id === 'unassigned') return -1;
          return a.worker.name.localeCompare(b.worker.name);
        });

      console.log('[DailyRouteWidget] Final routes:', routesArray.length, routesArray.map(r => ({
        worker: r.worker.name,
        clients: r.clients.length
      })));

      setRoutes(routesArray);
      setDebug(`Workers: ${workersMap.size}, Clientes hoje: ${todaysClients.length}, Visitas: ${visits?.length || 0}`);

    } catch (error) {
      console.error("[DailyRouteWidget] Error fetching daily routes:", error);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await fetchData();
      setLoading(false);
    };
    loadData();
  }, [tenant]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  if (loading) {
    return <div className="animate-pulse h-40 bg-slate-100 rounded-lg"></div>;
  }

  if (routes.length === 0) {
    return (
      <Card className="bg-slate-50">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg font-semibold">Roteiros do Dia</CardTitle>
          <Button variant="ghost" size="sm" onClick={handleRefresh} disabled={refreshing}>
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          </Button>
        </CardHeader>
        <CardContent className="p-6 text-center text-muted-foreground">
          <p>Nenhum roteiro encontrado para hoje.</p>
          <p className="text-xs mt-2 text-slate-400">{debug}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-900">Roteiros do Dia</h3>
        <Button variant="ghost" size="sm" onClick={handleRefresh} disabled={refreshing}>
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
        </Button>
      </div>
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
