'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, Clock, Route, ChevronRight, Users } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";

interface RouteStats {
  totalClients: number;
  completedClients: number;
  pendingClients: number;
  workersWithClients: number;
}

export function DailyRouteWidget() {
  const router = useRouter();
  const { tenant } = useAuth();
  const [stats, setStats] = useState<RouteStats>({ totalClients: 0, completedClients: 0, pendingClients: 0, workersWithClients: 0 });
  const [loading, setLoading] = useState(true);
  const [todayName, setTodayName] = useState('');

  useEffect(() => {
    const fetchStats = async () => {
      if (!tenant) return;
      
      try {
        const today = new Date();
        const dayIndex = today.getDay();
        
        const daysOfWeekPT = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
        const daysOfWeekEN = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const daysOfWeekShortPT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
        const daysOfWeekShortEN = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
        
        const dayNamePT = daysOfWeekPT[dayIndex];
        setTodayName(dayNamePT);
        
        const todayVariants = [
          dayNamePT, daysOfWeekEN[dayIndex], daysOfWeekShortPT[dayIndex], daysOfWeekShortEN[dayIndex],
          dayNamePT.toLowerCase(), daysOfWeekEN[dayIndex].charAt(0).toUpperCase() + daysOfWeekEN[dayIndex].slice(1),
        ];
        
        const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0);
        const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);

        // Buscar workers
        const { data: members } = await supabase
          .from('tenant_members')
          .select('user_id')
          .eq('tenant_id', tenant.id)
          .eq('role', 'worker');

        const workerIds = members?.map(m => m.user_id) || [];

        // Buscar clientes
        const { data: clients } = await supabase
          .from('clients')
          .select('id, worker_id, visit_days, visit_day')
          .eq('tenant_id', tenant.id);

        const isDayToday = (day: string | null | undefined): boolean => {
          if (!day) return false;
          return todayVariants.some(v => day.toLowerCase().trim() === v.toLowerCase());
        };

        const todaysClients = clients?.filter(client => {
          if (Array.isArray(client.visit_days) && client.visit_days.length > 0) {
            return client.visit_days.some(isDayToday);
          }
          return client.visit_day ? isDayToday(client.visit_day) : false;
        }) || [];

        // Buscar visitas de hoje
        const { data: visits } = await supabase
          .from('visits')
          .select('client_id')
          .eq('tenant_id', tenant.id)
          .gte('date', startOfDay.toISOString())
          .lte('date', endOfDay.toISOString());

        const completedClientIds = new Set(visits?.map(v => v.client_id));
        const completedCount = todaysClients.filter(c => completedClientIds.has(c.id)).length;

        // Contar workers com clientes hoje
        const workersWithClientsSet = new Set(
          todaysClients
            .filter(c => c.worker_id && workerIds.includes(c.worker_id))
            .map(c => c.worker_id)
        );

        setStats({
          totalClients: todaysClients.length,
          completedClients: completedCount,
          pendingClients: todaysClients.length - completedCount,
          workersWithClients: workersWithClientsSet.size
        });

      } catch (error) {
        console.error("Error fetching route stats:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [tenant]);

  const progress = stats.totalClients > 0 ? (stats.completedClients / stats.totalClients) * 100 : 0;

  if (loading) {
    return <div className="animate-pulse h-32 bg-muted rounded-lg"></div>;
  }

  return (
    <Card 
      className="cursor-pointer hover:shadow-md transition-all border-border hover:border-blue-300"
      onClick={() => router.push('/routes')}
    >
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
              <Route className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Roteiros do Dia</h3>
              <p className="text-xs text-muted-foreground">{todayName}</p>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-muted-foreground" />
        </div>

        {stats.totalClients === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma visita agendada para hoje.</p>
        ) : (
          <>
            {/* Progress Bar */}
            <div className="h-2 bg-muted rounded-full overflow-hidden mb-3">
              <div 
                className="h-full bg-green-500 transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 text-lg font-bold text-foreground">
                  <Users className="h-4 w-4 text-blue-500" />
                  {stats.totalClients}
                </div>
                <p className="text-xs text-muted-foreground">Total</p>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 text-lg font-bold text-green-600 dark:text-green-400">
                  <CheckCircle2 className="h-4 w-4" />
                  {stats.completedClients}
                </div>
                <p className="text-xs text-muted-foreground">Concluídas</p>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 text-lg font-bold text-orange-600 dark:text-orange-400">
                  <Clock className="h-4 w-4" />
                  {stats.pendingClients}
                </div>
                <p className="text-xs text-muted-foreground">Pendentes</p>
              </div>
            </div>

            {stats.workersWithClients > 0 && (
              <p className="text-xs text-muted-foreground mt-3 text-center">
                {stats.workersWithClients} técnico{stats.workersWithClients > 1 ? 's' : ''} em rota hoje
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
