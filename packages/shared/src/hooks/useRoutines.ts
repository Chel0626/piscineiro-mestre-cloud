'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../../supabase';
import { ClientFormData } from '../validators/clientSchema';
import { mapClientFromDB } from '../utils/mappers';

interface Client extends ClientFormData {
  id: string;
}

interface GroupedClients {
  [day: string]: Client[];
}

export function useRoutines(tenantId?: string, workerId?: string) {
  const [groupedClients, setGroupedClients] = useState<GroupedClients>({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!tenantId) {
      setIsLoading(false);
      return;
    }

    const fetchClients = async () => {
        let query = supabase
            .from('clients')
            .select('*')
            .eq('tenant_id', tenantId);
        
        if (workerId) {
            query = query.eq('worker_id', workerId);
        }

        const { data, error } = await query;
        
        if (error) {
            console.error("Erro ao buscar clientes para roteiros:", error);
            setIsLoading(false);
            return;
        }

        if (data) {
            const clientsData = data.map(mapClientFromDB);
            
            const grouped = clientsData.reduce((acc, client) => {
                client.visitDays.forEach(day => {
                    if (!acc[day]) {
                        acc[day] = [];
                    }
                    acc[day].push(client);
                });
                return acc;
            }, {} as GroupedClients);

            setGroupedClients(grouped);
        }
        setIsLoading(false);
    };

    fetchClients();
  }, [tenantId, workerId]);

  return { groupedClients, isLoading };
}
