'use client';

import { useClients } from '@/hooks/useClients';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ListChecks, CheckCircle, UserPlus, ChevronDown, ChevronUp, RefreshCw, Search, Plus, Wrench, MapPin as MapPinIcon, Clock } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { ClientFormData } from '@/lib/validators/clientSchema';
import { CheckoutModal } from '@/components/CheckoutModal';
import { ClienteAvulsoModal } from '@/components/ClienteAvulsoModal';
import { DayReschedule } from '@/components/DayReschedule';
import { useAppTemporaryReschedule } from '@/hooks/useAppTemporaryReschedule';
import { format, startOfDay, endOfDay } from 'date-fns';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const getCurrentDayName = () => {
  const days = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
  return days[new Date().getDay()];
};

type DailyClient = ClientFormData & { 
  id: string;
  isRescheduled?: boolean;
  originalDay?: string;
  isTemporary?: boolean;
  isServiceAvulso?: boolean;
  serviceType?: string;
};

// Componente interno para item arrastável
function SortableClientCard({ 
  client, 
  isCompleted,
  isExpanded,
  onToggleExpand,
  onCheckout,
  onFinalize,
  isLoading,
  isDragEnabled,
  canReschedule
}: { 
  client: DailyClient;
  isCompleted: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onCheckout: () => void;
  onFinalize: () => void;
  isLoading: boolean;
  isDragEnabled: boolean;
  canReschedule: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: client.id, disabled: !isDragEnabled });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const today = getCurrentDayName();

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`flex flex-col rounded-lg transition-all overflow-hidden border ${
        isCompleted
          ? 'bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-700'
          : client.isServiceAvulso
          ? 'bg-orange-50 dark:bg-orange-900/20 border-orange-300 dark:border-orange-700'
          : client.isTemporary
          ? 'bg-purple-50 dark:bg-purple-900/20 border-purple-300 dark:border-purple-700'
          : client.isRescheduled
          ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-300 dark:border-blue-700'
          : 'bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700'
      }`}
    >
      {/* Cabeçalho clicável - toda área é clicável para abrir o checkout, exceto o chevron */}
      <div
        onClick={onCheckout}
        className="flex items-center justify-between gap-3 p-4 cursor-pointer hover:bg-white/50 dark:hover:bg-gray-700/30 active:bg-white/80 dark:active:bg-gray-700/50 transition-colors"
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {/* Indicador visual circular com seta - clique aqui para expandir */}
          <div 
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand();
            }}
            className="flex items-center justify-center w-10 h-10 rounded-full bg-white dark:bg-gray-700 shadow-sm shrink-0 hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
          >
            {isExpanded ? (
              <ChevronUp className="h-6 w-6 text-gray-600 dark:text-gray-300" />
            ) : (
              <ChevronDown className="h-6 w-6 text-gray-600 dark:text-gray-300" />
            )}
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <p className="font-semibold text-base text-gray-900 dark:text-gray-100">
                {client.name || `Cliente ${client.id}`}
              </p>
              {client.isServiceAvulso && (
                <div className="flex items-center gap-1 px-2 py-1 bg-orange-100 dark:bg-orange-900/50 rounded-full shrink-0">
                  <Wrench className="h-3 w-3 text-orange-600 dark:text-orange-400" />
                  <span className="text-xs text-orange-600 dark:text-orange-400 font-medium">
                    {client.serviceType || 'Serviço Avulso'}
                  </span>
                </div>
              )}
              {client.isTemporary && (
                <div className="flex items-center gap-1 px-2 py-1 bg-purple-100 dark:bg-purple-900/50 rounded-full shrink-0">
                  <Plus className="h-3 w-3 text-purple-600 dark:text-purple-400" />
                  <span className="text-xs text-purple-600 dark:text-purple-400 font-medium">
                    Temporário
                  </span>
                </div>
              )}
              {client.isRescheduled && (
                <div className="flex items-center gap-1 px-2 py-1 bg-blue-100 dark:bg-blue-900/50 rounded-full shrink-0">
                  <UserPlus className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                  <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                    Reagendado
                  </span>
                </div>
              )}
              {isCompleted && (
                <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400 shrink-0" />
              )}
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {client.neighborhood}
              {client.isTemporary && (
                <span className="ml-2 text-purple-600 dark:text-purple-400">
                  (roteiro temporário)
                </span>
              )}
              {client.isRescheduled && client.originalDay && (
                <span className="ml-2 text-blue-600 dark:text-blue-400">
                  (movido de {client.originalDay})
                </span>
              )}
            </p>
          </div>
        </div>
        
        {/* Indicador de arrastar (apenas visual) */}
        <div 
          {...attributes}
          {...listeners}
          className="flex flex-col gap-1 p-2 cursor-move hover:bg-gray-200 dark:hover:bg-gray-600/50 rounded shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-1 h-1 bg-gray-400 dark:bg-gray-500 rounded-full"></div>
          <div className="w-1 h-1 bg-gray-400 dark:bg-gray-500 rounded-full"></div>
          <div className="w-1 h-1 bg-gray-400 dark:bg-gray-500 rounded-full"></div>
        </div>
      </div>

      {/* Conteúdo expandido */}
      {isExpanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-gray-200 dark:border-gray-700 pt-3">
          <div className="p-3 rounded bg-white dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 text-sm space-y-1">
            <div className="text-gray-700 dark:text-gray-300"><strong>Telefone:</strong> {client.phone || 'Não informado'}</div>
            <div className="text-gray-700 dark:text-gray-300"><strong>Endereço:</strong> {client.address || 'Não informado'}</div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button 
              variant="outline" 
              onClick={(e) => {
                e.stopPropagation();
                onCheckout();
              }}
              disabled={isLoading}
              className="flex-1 min-w-[140px] h-12 text-sm font-bold"
            >
              <ListChecks className="mr-2 h-5 w-5" />
              REGISTRAR VISITA
            </Button>

            {!client.isRescheduled && canReschedule && (
              <DayReschedule
                clientId={client.id}
                clientName={client.name}
                originalDay={today}
              />
            )}

            {!isCompleted && (
              <Button
                variant="default"
                onClick={(e) => {
                  e.stopPropagation();
                  onFinalize();
                }}
                disabled={isLoading}
                className="flex-1 min-w-[140px] h-12 text-sm font-bold bg-green-600 hover:bg-green-700"
              >
                <CheckCircle className="mr-2 h-5 w-5" />
                CONCLUIR
              </Button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

export function DailyRouteWidget() {
  const { clients, authLoading } = useClients();
  const { user, tenant, role } = useAuth();
  const { getClientsForDay, isClientMovedAway } = useAppTemporaryReschedule();

  // Permitir acesso para owner, solo e worker
  const canReschedule = role === 'owner' || role === 'solo' || role === 'worker';
  
  // Estados
  const [visitedToday, setVisitedToday] = useState<Set<string>>(new Set());
  const [showAllPending, setShowAllPending] = useState(false);
  const [showAllCompleted, setShowAllCompleted] = useState(false);
  const [loadingClientId, setLoadingClientId] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(true);
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [items, setItems] = useState<string[]>([]);
  const isFirstLoad = useRef(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const lastLoadTimeRef = useRef<number>(0); // Cache timestamp usando ref
  const lastLoadDateRef = useRef<string>(''); // Data da última carga
  
  // Modal de checkout
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  
  // Modal de serviço avulso
  const [avulsoModalOpen, setAvulsoModalOpen] = useState(false);
  const [selectedAvulsoService, setSelectedAvulsoService] = useState<DailyClient | null>(null);
  
  // Estados para Roteiro Temporário
  const [showSearchDialog, setShowSearchDialog] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [temporaryClients, setTemporaryClients] = useState<Set<string>>(new Set());
  const [scheduledServices, setScheduledServices] = useState<DailyClient[]>([]);
  
  // Point Tracking state
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [lastEntry, setLastEntry] = useState<any>(null);
  const [isClocking, setIsClocking] = useState(false);

  // Carregar status do ponto
  useEffect(() => {
    const checkClockStatus = async () => {
      if (!user) return;
      
      try {
        const { data, error } = await supabase
          .from('time_entries')
          .select('*')
          .eq('user_id', user.id)
          .order('timestamp', { ascending: false })
          .limit(1);

        if (data && data.length > 0) {
          const last = data[0];
          setLastEntry(last);
          setIsClockedIn(last.type === 'clock_in');
        }
      } catch (err) {
        console.error("Erro ao carregar status do ponto:", err);
      }
    };
    checkClockStatus();
  }, [user]);

  const handleClockToggle = async () => {
    if (isClocking) return;
    setIsClocking(true);
    
    if (!navigator.geolocation) {
      toast.error("Geolocalização não suportada.");
      setIsClocking(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude, accuracy } = position.coords;
          const newType = isClockedIn ? 'clock_out' : 'clock_in';
          
          const { data, error } = await supabase
            .from('time_entries')
            .insert({
              user_id: user.id,
              tenant_id: tenant?.id,
              type: newType,
              latitude,
              longitude,
              accuracy,
              timestamp: new Date().toISOString()
            })
            .select()
            .single();

          if (error) throw error;

          setIsClockedIn(newType === 'clock_in');
          setLastEntry(data);
          toast.success(newType === 'clock_in' ? "Ponto batido! Bom trabalho." : "Ponto encerrado. Até logo!");
        } catch (error) {
          console.error(error);
          toast.error("Erro ao registrar ponto.");
        } finally {
          setIsClocking(false);
        }
      },
      (error) => {
        let msg = "Erro ao obter localização.";
        if (error.code === 1) msg = "Permissão de localização negada. Por favor, habilite o GPS.";
        toast.error(msg);
        setIsClocking(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  // Drag & drop
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const today = getCurrentDayName();

  // Carregar visitas do dia com cache inteligente
  useEffect(() => {
    const loadVisitedToday = async (forceReload = false) => {
      if (!user || !tenant || clients.length === 0) return;

      const now = Date.now();
      const currentDate = format(new Date(), 'yyyy-MM-dd');
      const CACHE_DURATION = 5 * 60 * 1000; // 5 minutos
      
      const dayChanged = lastLoadDateRef.current !== currentDate;
      
      if (!forceReload && !dayChanged && (now - lastLoadTimeRef.current < CACHE_DURATION)) {
        return; 
      }

      const todayStart = startOfDay(new Date()).toISOString();
      const todayEnd = endOfDay(new Date()).toISOString();

      const visitedIds = new Set<string>();

      try {
        const { data: visits, error } = await supabase
          .from('visits')
          .select('client_id')
          .eq('tenant_id', tenant.id)
          .eq('user_id', user.id)
          .gte('date', todayStart)
          .lte('date', todayEnd);

        if (error) {
          console.error('Erro ao buscar visitas:', error);
        } else if (visits) {
          visits.forEach(v => visitedIds.add(v.client_id));
        }

        setVisitedToday(visitedIds);
        lastLoadTimeRef.current = now;
        lastLoadDateRef.current = currentDate;
      } catch (err) {
        console.error('Erro ao carregar visitas:', err);
      }
    };

    if (!authLoading && clients.length > 0) {
      loadVisitedToday();
    }
  }, [authLoading, clients, user, tenant]);

  // Carregar serviços avulsos agendados para hoje
  useEffect(() => {
    if (!user || !tenant) return;
    
    const todayStart = startOfDay(new Date()).toISOString();
    const todayEnd = endOfDay(new Date()).toISOString();
    
    const fetchServices = async () => {
      const { data, error } = await supabase
        .from('ad_hoc_clients')
        .select('*')
        .eq('tenant_id', tenant.id)
        .gte('service_date', todayStart)
        .lte('service_date', todayEnd);

      if (error) {
        console.error("Erro ao buscar serviços avulsos:", error);
        return;
      }

      if (data) {
        const services = data.map(item => ({
          id: item.id,
          ...item,
          name: item.name || 'Cliente sem nome',
          address: item.address || '',
          phone: item.phone || '',
          neighborhood: '',
          isServiceAvulso: true,
          status: item.details?.status || 'scheduled',
          serviceType: item.service_type === 'technical' ? 'Técnico' : (item.service_type === 'cleaning' ? 'Limpeza' : 'Serviço Avulso')
        })) as unknown as DailyClient[];
        setScheduledServices(services);
        
        // Também atualizar o status de visitados para os avulsos concluídos
        const completedAvulsoIds = data
          .filter(item => item.details?.status === 'completed')
          .map(item => item.id);
          
        if (completedAvulsoIds.length > 0) {
          setVisitedToday(prev => {
            const next = new Set(prev);
            completedAvulsoIds.forEach(id => next.add(id));
            return next;
          });
        }
      }
    };

    fetchServices();

    const subscription = supabase
      .channel('ad_hoc_clients_daily')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ad_hoc_clients', filter: `tenant_id=eq.${tenant.id}` }, () => {
        fetchServices();
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [user, tenant]);

  // Função para forçar atualização manual
  const handleRefresh = async () => {
    setIsRefreshing(true);
    lastLoadTimeRef.current = 0; // Invalida cache
    
    // Recarregar dados
    if (user && tenant && clients.length > 0) {
      const visitedIds = new Set<string>();
      const todayStart = startOfDay(new Date()).toISOString();
      const todayEnd = endOfDay(new Date()).toISOString();

      try {
        // Usar tabela 'visits' em vez da view 'client_visits' (que não tem user_id)
        const { data: visits, error } = await supabase
          .from('visits')
          .select('client_id')
          .eq('tenant_id', tenant.id)
          .eq('user_id', user.id)
          .gte('date', todayStart)
          .lte('date', todayEnd);

        if (error) {
          console.error('Erro ao buscar visitas:', error);
        } else if (visits) {
          visits.forEach(v => visitedIds.add(v.client_id));
        }

        // Também buscar avulsos concluídos
        const { data: avulsos } = await supabase
          .from('ad_hoc_clients')
          .select('id')
          .eq('tenant_id', tenant.id)
          .eq('user_id', user.id)
          .eq('details->>status', 'completed')
          .gte('service_date', todayStart)
          .lte('service_date', todayEnd);
          
        if (avulsos) {
          avulsos.forEach(a => visitedIds.add(a.id));
        }

        setVisitedToday(visitedIds);
        lastLoadTimeRef.current = Date.now();
        lastLoadDateRef.current = format(new Date(), 'yyyy-MM-dd');
      } catch (err) {
        console.error('Erro ao carregar visitas:', err);
      }
    }
    
    setIsRefreshing(false);
  };

  // Carregar ordem salva
  useEffect(() => {
    const loadOrder = async () => {
      if (!user) return;

      // Calcular clientes que deveriam estar no roteiro de hoje
      const originalClients = clients.filter(client => {
        // Se houver um workerId definido, o cliente só aparece para esse worker específico
        // Se não houver workerId, o cliente aparece para o dono/solo (fluxo atual)
        if (role === 'worker' && client.workerId !== user.id) {
          return false;
        }

        if (client.visitDays) {
          return client.visitDays.includes(getCurrentDayName());
        }
        const legacyClient = client as ClientFormData & { visitDay?: string };
        return legacyClient.visitDay === getCurrentDayName();
      }).filter(client => !isClientMovedAway(client.id, getCurrentDayName()));

      const rescheduledForToday = getClientsForDay(getCurrentDayName());
      const currentDayClientIds = [
        ...originalClients.map(c => c.id),
        ...rescheduledForToday.map(r => r.clientId),
        ...scheduledServices.map(s => s.id)
      ];

      const today = format(new Date(), 'yyyy-MM-dd');
      
      const { data, error } = await supabase
        .from('daily_route_orders')
        .select('client_order, temporary_clients')
        .eq('user_id', user.id)
        .eq('date', today)
        .maybeSingle();

      if (data) {
        isFirstLoad.current = true;
        const savedOrder = (data.client_order as string[]) || [];
        const savedTemporary = (data.temporary_clients as string[]) || [];
        
        // Restaurar temporários
        if (savedTemporary.length > 0) {
           setTemporaryClients(new Set(savedTemporary));
        }
        
        // Mesclar ordem salva com clientes atuais
        // 1. Manter a ordem salva, mas remover IDs que não deveriam mais estar aqui (ex: movidos para outro dia depois de salvar)
        // NOTA: Para temporários, eles não estão em currentDayClientIds, então precisamos garantir que eles não sejam removidos se estiverem em savedTemporary
        const validSavedOrder = savedOrder.filter(id => currentDayClientIds.includes(id) || savedTemporary.includes(id));
        
        // 2. Adicionar novos clientes que apareceram depois (ex: temporários adicionados agora)
        const newClients = currentDayClientIds.filter(id => !savedOrder.includes(id));
        
        setItems([...validSavedOrder, ...newClients]);
      } else {
        isFirstLoad.current = false;
        setItems(currentDayClientIds);
      }
    };

    if (!authLoading && clients.length > 0) {
      loadOrder();
    }
  }, [authLoading, clients, getClientsForDay, isClientMovedAway, scheduledServices, user]);

  // Salvar ordem quando mudar
  useEffect(() => {
    const saveOrder = async () => {
      if (isFirstLoad.current) {
        isFirstLoad.current = false;
        return;
      }

      if (!user || items.length === 0) return;

      const today = format(new Date(), 'yyyy-MM-dd');
      
      const { error } = await supabase
        .from('daily_route_orders')
        .upsert({
          user_id: user.id,
          tenant_id: tenant?.id,
          date: today,
          client_order: items,
          temporary_clients: Array.from(temporaryClients),
          updated_at: new Date().toISOString()
        }, { onConflict: 'user_id, date' });
        
      if (error) {
        console.error('Erro ao salvar ordem:', error);
      }
    };

    if (items.length > 0) {
      saveOrder();
    }
  }, [items, temporaryClients, user]);

  // Obter clientes do dia
  const allDailyClients: DailyClient[] = (() => {
    const originalClients = clients.filter(client => {
      // Se houver um workerId definido, o cliente só aparece para esse worker específico no PWA
      if (role === 'worker' && client.workerId !== user?.id) {
        return false;
      }

      if (client.visitDays) {
        return client.visitDays.includes(today);
      }
      const legacyClient = client as ClientFormData & { visitDay?: string };
      return legacyClient.visitDay === today;
    }).filter(client => !isClientMovedAway(client.id, today));

    const rescheduledForToday = getClientsForDay(today);
    const rescheduledClients: DailyClient[] = [];
    
    rescheduledForToday.forEach(reschedule => {
      const client = clients.find(c => c.id === reschedule.clientId);
      if (client) {
        rescheduledClients.push({ 
          ...client, 
          isRescheduled: true as const, 
          originalDay: reschedule.originalDay 
        });
      }
    });

    // Adicionar clientes temporários
    const temporaryClientsList: DailyClient[] = clients
      .filter(c => temporaryClients.has(c.id))
      .map(c => ({ ...c, isTemporary: true as const }));

    return [...originalClients, ...rescheduledClients, ...temporaryClientsList, ...scheduledServices];
  })();

  // Função para adicionar cliente temporário ao roteiro
  const handleAddTemporaryClient = (clientId: string) => {
    setTemporaryClients(prev => new Set([...prev, clientId]));
    setItems(prev => [...prev, clientId]); // Adiciona ao final da lista ordenada
    setSearchQuery('');
    setShowSearchDialog(false);
    toast.success('Cliente adicionado ao roteiro temporário');
  };

  // Filtrar clientes disponíveis para busca (todos exceto os que já estão no roteiro)
  const availableClientsForSearch = clients.filter(client => {
    if (!client || !client.id) return false;
    const isInDailyRoute = allDailyClients.some(c => c && c.id === client.id);
    const isTemporary = temporaryClients.has(client.id);
    return !isInDailyRoute && !isTemporary;
  });

  // Filtrar clientes pela busca
  const filteredClients = searchQuery.trim()
    ? availableClientsForSearch.filter(client =>
        client && (
          (client.name && client.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (client.address && client.address.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (client.neighborhood && client.neighborhood.toLowerCase().includes(searchQuery.toLowerCase()))
        )
      )
    : [];

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    setItems((items) => {
      const oldIndex = items.indexOf(active.id as string);
      const newIndex = items.indexOf(over.id as string);
      return arrayMove(items, oldIndex, newIndex);
    });
  };

  const handleCheckout = (clientId: string) => {
    const client = allDailyClients.find(c => c.id === clientId);
    if (client?.isServiceAvulso) {
      setSelectedAvulsoService(client);
      setAvulsoModalOpen(true);
    } else {
      setSelectedClientId(clientId);
      setCheckoutModalOpen(true);
    }
  };

  const handleFinalize = async (clientId: string) => {
    console.log('🔥 Finalizando visita para cliente:', clientId);
    setLoadingClientId(clientId); // Mostrar loading
    try {
      // Verifica se é um serviço avulso
      const isAvulso = scheduledServices.some(s => s.id === clientId);
      
      if (isAvulso) {
        // Atualiza o status do serviço avulso
        const { data: currentService } = await supabase
            .from('ad_hoc_clients')
            .select('details')
            .eq('id', clientId)
            .single();
            
        const currentDetails = (currentService?.details as any) || {};
        
        await supabase.from('ad_hoc_clients').update({
            details: { ...currentDetails, status: 'completed' }
        }).eq('id', clientId);
      } else {
        // Adiciona visita simples sem dados detalhados para clientes normais
        await supabase.from('visits').insert({
            client_id: clientId,
            user_id: user?.id,
            tenant_id: tenant?.id,
            date: new Date().toISOString(),
            description: 'Finalização rápida'
        });
      }

      // Adicionar cliente à lista de visitados
      setVisitedToday(prev => new Set(prev).add(clientId));
      lastLoadTimeRef.current = 0; // Invalida cache
      
      toast.success('Visita finalizada com sucesso!');
    } catch (error) {
      console.error('Erro ao finalizar visita:', error);
      toast.error('Erro ao finalizar visita');
    } finally {
      setLoadingClientId(null); // Remover loading
    }
  };

  const toggleClientExpansion = (clientId: string) => {
    setExpandedClients(prev => {
      const newSet = new Set(prev);
      if (newSet.has(clientId)) {
        newSet.delete(clientId);
      } else {
        newSet.add(clientId);
      }
      return newSet;
    });
  };

  if (authLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base sm:text-lg">Roteiro do Dia</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm">Carregando clientes...</p>
        </CardContent>
      </Card>
    );
  }

  // Ordenar clientes conforme ordem salva
  const orderedClients = items
    .map(id => allDailyClients.find(c => c && c.id === id))
    .filter((c): c is DailyClient => !!c);

  const pendingClients = orderedClients.filter(c => c && !visitedToday.has(c.id));
  const completedClients = orderedClients.filter(c => c && visitedToday.has(c.id));

  const displayedPendingClients = showAllPending ? pendingClients : pendingClients.slice(0, 3);
  const displayedCompletedClients = showAllCompleted ? completedClients : completedClients.slice(0, 3);

  return (
    <>
      <Card>
        <CardHeader className="pb-3 sm:pb-6">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <CardTitle className="text-base sm:text-lg">Roteiro de Hoje ({today})</CardTitle>
              <CardDescription className="text-sm">
                {pendingClients.length > 0
                  ? `${pendingClients.length} pendente(s) • ${completedClients.length} concluído(s)`
                  : allDailyClients.length > 0 
                    ? 'Todas as visitas concluídas! 🎉'
                    : 'Sem visitas agendadas'}
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRefresh}
                disabled={isRefreshing}
              >
                <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsExpanded(!isExpanded)}
              >
                {isExpanded ? 'Ocultar' : 'Expandir'}
              </Button>
            </div>
          </div>
        </CardHeader>

        {isExpanded && (
          <CardContent>
            {/* Registro de Ponto */}
            <div className="mb-6 p-4 bg-blue-50 dark:bg-indigo-900/10 rounded-xl border border-blue-200 dark:border-indigo-800/40 flex items-center justify-between gap-3">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-blue-800/70 dark:text-indigo-400 uppercase tracking-widest mb-1">
                  Ponto Mobile
                </span>
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${isClockedIn ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-pulse' : 'bg-slate-400'}`} />
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {isClockedIn ? 'TRABALHANDO' : 'FORA DE SERVIÇO'}
                  </span>
                </div>
                {lastEntry && (
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
                    {lastEntry.type === 'clock_in' ? 'Início' : 'Fim'}: {new Date(lastEntry.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
              </div>
              
              <Button
                variant={isClockedIn ? "destructive" : "default"}
                size="sm"
                onClick={handleClockToggle}
                disabled={isClocking}
                className={cn(
                  "h-10 px-5 shadow-md font-bold transition-all active:scale-95",
                  !isClockedIn && "bg-indigo-600 hover:bg-indigo-700 text-white border-b-4 border-indigo-800"
                )}
              >
                {isClocking ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : isClockedIn ? (
                  <>
                    <Clock className="mr-2 h-4 w-4" />
                    ENCERRAR
                  </>
                ) : (
                  <>
                    <MapPinIcon className="mr-2 h-4 w-4" />
                    BATER PONTO
                  </>
                )}
              </Button>
            </div>

            {/* Botão Roteiro Temporário - apenas para Owner e Solo */}
            {canReschedule && (
              <div className="mb-6">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowSearchDialog(true)}
                  className="w-full flex items-center justify-center gap-2 border-purple-300 dark:border-purple-700 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/30"
                >
                  <Plus className="h-4 w-4" />
                  Adicionar Cliente Temporário
                </Button>
              </div>
            )}

            {/* Clientes pendentes */}
            {pendingClients.length > 0 && (
              <div className="space-y-3 mb-6">
                <h4 className="text-sm font-medium text-gray-600 dark:text-gray-300">Pendentes</h4>
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext
                    items={displayedPendingClients.map(c => c.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <ul className="space-y-3">
                      {displayedPendingClients.map(client => (
                        <SortableClientCard
                          key={client.id}
                          client={client}
                          isCompleted={false}
                          isExpanded={expandedClients.has(client.id)}
                          onToggleExpand={() => toggleClientExpansion(client.id)}
                          onCheckout={() => handleCheckout(client.id)}
                          onFinalize={() => handleFinalize(client.id)}
                          isLoading={loadingClientId === client.id}
                          isDragEnabled={canReschedule}
                          canReschedule={canReschedule}
                        />
                      ))}
                    </ul>
                  </SortableContext>
                </DndContext>
                {!showAllPending && pendingClients.length > 3 && (
                  <Button
                    variant="link"
                    size="sm"
                    onClick={() => setShowAllPending(true)}
                    className="w-full"
                  >
                    Mostrar todos ({pendingClients.length - 3} restantes)
                  </Button>
                )}
              </div>
            )}

            {/* Clientes concluídos */}
            {completedClients.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-medium text-gray-600 dark:text-gray-300">Concluídos</h4>
                <ul className="space-y-3">
                  {displayedCompletedClients.map(client => (
                    <SortableClientCard
                      key={client.id}
                      client={client}
                      isCompleted={true}
                      isExpanded={expandedClients.has(client.id)}
                      onToggleExpand={() => toggleClientExpansion(client.id)}
                      onCheckout={() => handleCheckout(client.id)}
                      onFinalize={() => handleFinalize(client.id)}
                      isLoading={loadingClientId === client.id}
                      isDragEnabled={false}
                      canReschedule={false}
                    />
                  ))}
                </ul>
                {!showAllCompleted && completedClients.length > 3 && (
                  <Button
                    variant="link"
                    size="sm"
                    onClick={() => setShowAllCompleted(true)}
                    className="w-full"
                  >
                    Mostrar todos ({completedClients.length - 3} restantes)
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        )}
      </Card>

      {/* Modal de checkout */}
      <CheckoutModal
        isOpen={checkoutModalOpen}
        onClose={() => setCheckoutModalOpen(false)}
        clientId={selectedClientId}
        onSuccess={(photoUrl) => {
          // Adicionar cliente à lista de visitados quando finalizar com sucesso
          if (selectedClientId) {
            console.log('✅ Checkout concluído com sucesso para:', selectedClientId);
            setVisitedToday(prev => {
              const next = new Set(prev);
              next.add(selectedClientId);
              return next;
            });
            lastLoadTimeRef.current = 0; // Invalida cache para próxima carga automática
            
            // NÃO chamamos handleRefresh aqui para evitar race condition que sobrescreve
            // o estado local setVisitedToday com dados do banco que podem ainda estar indexando.
            // O estado local já garante que o cliente suma de "Pendentes" e vá para "Concluídos".
          }
        }}
      />

      {/* Modal de Serviço Avulso (Edição/Finalização) */}
      <ClienteAvulsoModal
        isOpen={avulsoModalOpen}
        onClose={() => {
          setAvulsoModalOpen(false);
          setSelectedAvulsoService(null);
        }}
        existingService={selectedAvulsoService}
      />

      {/* Dialog de Busca de Clientes Temporários */}
      <Dialog open={showSearchDialog} onOpenChange={setShowSearchDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Adicionar Cliente ao Roteiro Temporário</DialogTitle>
            <DialogDescription>
              Busque por um cliente para adicionar ao roteiro de hoje.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Digite o nome do cliente..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                autoFocus
              />
            </div>

            {searchQuery.trim() && (
              <div className="max-h-[300px] overflow-y-auto space-y-2">
                {filteredClients.length > 0 ? (
                  filteredClients.map(client => (
                    <button
                      key={client.id}
                      onClick={() => handleAddTemporaryClient(client.id)}
                      className="w-full p-3 text-left rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-purple-50 dark:hover:bg-purple-900/30 hover:border-purple-300 dark:hover:border-purple-700 transition-colors"
                    >
                      <p className="font-medium text-sm">{client.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {client.address} • {client.neighborhood}
                      </p>
                    </button>
                  ))
                ) : (
                  <p className="text-sm text-center text-gray-500 dark:text-gray-400 py-4">
                    Nenhum cliente encontrado
                  </p>
                )}
              </div>
            )}

            {!searchQuery.trim() && (
              <p className="text-sm text-center text-gray-500 dark:text-gray-400 py-4">
                Digite para buscar clientes
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
