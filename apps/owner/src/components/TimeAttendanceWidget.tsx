'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { format, startOfDay, endOfDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Clock, MapPin, Loader2, RefreshCw, Navigation } from "lucide-react";
import { toast } from 'sonner';

interface TimeEntry {
  id: string;
  user_id: string;
  type: 'clock_in' | 'clock_out';
  timestamp: string;
  latitude: number | null;
  longitude: number | null;
  profiles: {
    name: string;
  } | null;
}

// Definição do tipo para a equipe
interface WorkerInfo {
  id: string;
  name: string;
}

function ReverseGeocode({ lat, lng }: { lat: number; lng: number }) {
  const [address, setAddress] = useState<string>('Buscando endereço...');

  useEffect(() => {
    const getAddress = async () => {
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
          {
            headers: {
              'Accept-Language': 'pt-BR',
              'User-Agent': 'PiscineiroApp/1.0'
            }
          }
        );
        const data = await response.json();
        if (data && data.display_name) {
          const parts = data.display_name.split(',');
          const simplifiedAddress = parts.slice(0, 4).join(', ');
          setAddress(simplifiedAddress);
        } else {
          setAddress('Localização aproximada');
        }
      } catch (error) {
        setAddress('Localização indisponível');
      }
    };
    getAddress();
  }, [lat, lng]);

  return (
    <div className="flex flex-col items-end">
      <span className="text-[10px] text-muted-foreground max-w-[180px] leading-tight mb-0.5 text-right flex items-center justify-end gap-1" title={address}>
        <Navigation className="h-2.5 w-2.5 flex-shrink-0 text-indigo-400" />
        {address}
      </span>
    </div>
  );
}

export function TimeAttendanceWidget() {
  const { tenant } = useAuth();
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [expectedWorkers, setExpectedWorkers] = useState<WorkerInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Busca os funcionários da empresa
  useEffect(() => {
    const fetchWorkers = async () => {
      if (!tenant?.id) return;
      
      const { data } = await supabase
        .from('tenant_members')
        .select(`
          user_id,
          profiles ( name )
        `)
        .eq('tenant_id', tenant.id)
        .eq('role', 'worker');

      if (data) {
        const workersInfo = data.map((member: any) => ({
          id: member.user_id,
          name: member.profiles?.name || 'Técnico sem nome'
        }));
        setExpectedWorkers(workersInfo);
      }
    };

    fetchWorkers();
  }, [tenant?.id]);

  const fetchEntries = async () => {
    setRefreshing(true);
    try {
      const todayStart = startOfDay(new Date()).toISOString();
      const todayEnd = endOfDay(new Date()).toISOString();

      const { data, error } = await supabase
        .from('time_entries')
        .select(`
          id, 
          user_id, 
          type, 
          timestamp, 
          latitude, 
          longitude,
          profiles:user_id (name)
        `)
        .gte('timestamp', todayStart)
        .lte('timestamp', todayEnd)
        .order('timestamp', { ascending: false });

      if (error) throw error;
      setEntries(data as any[] || []);
    } catch (error) {
      console.error("Erro ao carregar ponto:", error);
      toast.error("Não foi possível carregar a folha de ponto.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchEntries();
    
    const channel = supabase
      .channel('time_entries_changes')
      .on('postgres_changes', { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'time_entries' 
      }, () => {
        fetchEntries();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const openInGoogleMaps = (lat: number, lng: number) => {
    window.open(`https://www.google.com/maps?q=${lat},${lng}`, '_blank');
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-12">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  // Lógica para separar quem já bateu o ponto de quem ainda falta
  // Cria um Set (coleção única) com os IDs de quem já registrou algo hoje
  const workersWithEntries = new Set(entries.map(e => e.user_id));
  
  // Filtra a lista de trabalhadores esperados, sobrando apenas quem NÃO bateu ponto
  const pendingWorkers = expectedWorkers.filter(worker => !workersWithEntries.has(worker.id));

  return (
    <Card className="border-indigo-100 dark:border-indigo-900/30">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <CardTitle className="text-lg font-bold">Registro de Ponto - Hoje</CardTitle>
        </div>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={fetchEntries} 
          disabled={refreshing}
          className="h-8 px-2"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="font-bold">Colaborador</TableHead>
                <TableHead className="font-bold">Evento</TableHead>
                <TableHead className="font-bold text-center">Horário</TableHead>
                <TableHead className="font-bold text-right">Localização</TableHead>
              </TableRow>
            </TableHeader>
            
            <TableBody>
              {entries.length === 0 && pendingWorkers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-muted-foreground italic">
                    Nenhum técnico cadastrado na equipe.
                  </TableCell>
                </TableRow>
              ) : (
                <>
                  {/* 1. MOSTRA QUEM JÁ BATEU O PONTO NO TOPO */}
                  {entries.map((entry) => (
                    <TableRow key={entry.id} className="hover:bg-indigo-50/50 dark:hover:bg-indigo-900/10">
                      <TableCell className="font-medium text-slate-900 dark:text-slate-100">
                        {entry.profiles?.name || '---'}
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant={entry.type === 'clock_in' ? 'default' : 'secondary'}
                          className={entry.type === 'clock_in' ? 'bg-emerald-600' : 'bg-slate-500'}
                        >
                          {entry.type === 'clock_in' ? 'INÍCIO' : 'FIM'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center font-bold text-slate-900 dark:text-slate-100">
                        {format(new Date(entry.timestamp), 'HH:mm:ss', { locale: ptBR })}
                      </TableCell>
                      <TableCell className="text-right">
                        {entry.latitude && entry.longitude ? (
                          <div className="flex flex-col items-end gap-1">
                            <ReverseGeocode lat={entry.latitude} lng={entry.longitude} />
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openInGoogleMaps(entry.latitude!, entry.longitude!)}
                              className="h-6 text-[10px] px-1 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-900/30"
                            >
                              <MapPin className="h-3 w-3 mr-1" />
                              Ver no Maps
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">GPS Inativo</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}

                  {/* 2. MOSTRA QUEM FALTA BATER O PONTO ABAIXO (CORES CORRIGIDAS PARA ALTO CONTRASTE) */}
                  {pendingWorkers.map((worker) => (
                    <TableRow key={`pending-${worker.id}`} className="bg-slate-50/50 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors">
                      
                      {/* Nome bem claro no dark mode */}
                      <TableCell className="font-medium text-slate-700 dark:text-slate-200">
                        {worker.name}
                      </TableCell>
                      
                      {/* Badge com borda e texto visíveis */}
                      <TableCell>
                        <Badge variant="outline" className="text-slate-500 border-slate-300 dark:border-slate-500 dark:text-slate-300 bg-transparent">
                          PENDENTE
                        </Badge>
                      </TableCell>
                      
                      {/* Horário neutro mas legível */}
                      <TableCell className="text-center font-medium text-slate-400 dark:text-slate-400">
                        --:--
                      </TableCell>
                      
                      {/* Status legível */}
                      <TableCell className="text-right text-xs text-slate-500 dark:text-slate-400 italic">
                        Aguardando registo...
                      </TableCell>
                      
                    </TableRow>
                  ))}
                </>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}