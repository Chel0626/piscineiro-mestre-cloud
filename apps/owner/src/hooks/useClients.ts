'use client';

import { useAuth } from '@/context/AuthContext';
import { useClientsData } from '@piscineiro/shared';

export function useClients() {
    const { user, tenant, authLoading } = useAuth();
    const { 
        clients, 
        createClient, 
        updateClient, 
        deleteClient,
        refetch 
    } = useClientsData(tenant?.id, user?.id);

    return {
        clients,
        createClient,
        updateClient,
        deleteClient,
        refetch,
        authLoading
    };
}
