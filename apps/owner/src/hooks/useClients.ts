'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { 
    ClientFormData, 
    clientFormSchema, 
    useClientsData,
    mapClientToDB,
    mapClientFromDB
} from '@piscineiro/shared';

export function useClients() {
    const { user, tenant, authLoading } = useAuth();
    
    const { 
        clients, 
        isLoading: clientsLoading, 
        refetch: refreshClients 
    } = useClientsData(tenant?.id, user?.id);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [editingClient, setEditingClient] = useState<any | null>(null);
    const [clientToDelete, setClientToDelete] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const form = useForm<ClientFormData>({
        resolver: zodResolver(clientFormSchema),
        defaultValues: {
            name: '',
            address: '',
            neighborhood: '',
            phone: '',
            email: '',
            poolVolume: undefined as any,
            serviceValue: 0,
            visitFrequency: 'weekly',
            visitDays: [],
            paymentDueDate: 10,
            filterModel: '',
            filterSandKg: 0,
            lastSandChange: '',
            nextSandChange: '',
            contractStartDate: '',
            type: 'monthly',
            workerId: undefined,
            chlorineType: undefined,
        },
    });

    const openFormToCreate = () => {
        setEditingClient(null);
        form.reset({
            name: '',
            address: '',
            neighborhood: '',
            phone: '',
            email: '',
            poolVolume: undefined as any,
            serviceValue: 0,
            visitFrequency: 'weekly',
            visitDays: [],
            paymentDueDate: 10,
            filterModel: '',
            filterSandKg: 0,
            lastSandChange: '',
            nextSandChange: '',
            contractStartDate: new Date().toISOString().split('T')[0],
            type: 'monthly',
            workerId: undefined,
            chlorineType: undefined,
        });
        setIsFormOpen(true);
    };

    const openFormToEdit = (client: any) => {
        // Se o cliente vem do banco (snake_case), mapeamos para o formato do formulário
        const mappedClient = client.pool_volume !== undefined ? mapClientFromDB(client) : client;
        
        setEditingClient(client);
        // Map client data to form
        form.reset({
            name: mappedClient.name,
            address: mappedClient.address,
            neighborhood: mappedClient.neighborhood,
            phone: mappedClient.phone || '',
            email: mappedClient.email || '',
            poolVolume: mappedClient.poolVolume || 0,
            serviceValue: mappedClient.serviceValue || 0,
            visitFrequency: mappedClient.visitFrequency || 'weekly',
            visitDays: mappedClient.visitDays || [],
            paymentDueDate: mappedClient.paymentDueDate || 10,
            filterModel: mappedClient.filterModel || '',
            filterSandKg: mappedClient.filterSandKg || 0,
            lastSandChange: mappedClient.lastSandChange || '',
            nextSandChange: mappedClient.nextSandChange || '',
            contractStartDate: mappedClient.contractStartDate || '',
            type: mappedClient.type || 'monthly',
            workerId: mappedClient.workerId || undefined,
            chlorineType: mappedClient.chlorineType || undefined,
        });
        setIsFormOpen(true);
    };

    const closeForm = () => {
        setIsFormOpen(false);
        setEditingClient(null);
        form.reset();
    };

    const openAlert = (id: string) => {
        setClientToDelete(id);
        setIsAlertOpen(true);
    };

    const closeAlert = () => {
        setClientToDelete(null);
        setIsAlertOpen(false);
    };

    const handleFormSubmit = async (data: ClientFormData) => {
        if (!tenant?.id || !user?.id) {
            toast.error('Erro de autenticação: Tenant ou usuário não encontrado');
            return;
        }

        setIsSubmitting(true);
        try {
            // Usa o mapeador compartilhado para garantir consistência
            const dbMappedData = mapClientToDB(data, user.id);
            
            // Adiciona o tenant_id
            const dbData = {
                ...dbMappedData,
                tenant_id: tenant.id
            };

            // Remove campos vazios que podem causar erro nas colunas de data/número
            // Clean up undefined values
            const cleanData = Object.fromEntries(
                Object.entries(dbData).map(([key, value]) => {
                    // Strings vazias em campos de data devem ser null
                    if ((key.includes('date') || key.includes('change')) && value === '') {
                        return [key, null];
                    }
                    return [key, value];
                }).filter(([_, v]) => v !== undefined)
            );

            console.log('Dados formatados para o banco:', JSON.stringify(cleanData, null, 2));

            if (editingClient) {
                // Ao atualizar, removemos o tenant_id e o id (que o map não gera mas por segurança)
                const { tenant_id, ...updateData } = cleanData;
                
                const result = await supabase
                    .from('clients')
                    .update(updateData)
                    .eq('id', editingClient.id);

                if (result.error) {
                    console.error('ERRO SUPABASE UPDATE:', JSON.stringify(result.error, null, 2));
                    // Adicionando detalhes do erro na mensagem para facilitar o debug
                    throw new Error(`Supabase Update Error: ${result.error.message} - ${result.error.details || ''} - ${result.error.hint || ''}`);
                }
                toast.success('Cliente atualizado com sucesso!');
            } else {
                // Ao invés de inserir direto, mandamos para nossa API segura
                const response = await fetch('/api/clientes', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(cleanData),
                });

                const result = await response.json();

                if (!response.ok) {
                    console.error('ERRO NA API DE INSERT:', result.error);
                    throw new Error(`Erro ao criar cliente: ${result.error}`);
                }
                
                toast.success('Cliente criado com acesso gerado com sucesso!');
            }

            refreshClients();
            closeForm();
        } catch (error: any) {
            console.error('Erro detalhado ao salvar cliente:', error);
            const errorMessage = error.message || error.details || 'Erro desconhecido';
            toast.error(`Erro ao salvar cliente: ${errorMessage}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!clientToDelete) return;

        try {
            const { error } = await supabase
                .from('clients')
                .delete()
                .eq('id', clientToDelete);

            if (error) {
                console.error('Database error deleting client (raw):', error);
                throw error;
            }

            toast.success('Cliente excluído com sucesso!');
            refreshClients();
            closeAlert();
        } catch (error: any) {
            console.error('Full catch error deleting client (raw):', error);
            
            // Log detalhado para o usuário ver no console
            const errorReport = {
                message: error?.message,
                details: error?.details,
                hint: error?.hint,
                code: error?.code,
                allKeys: Object.keys(error || {})
            };
            console.error('Error report:', errorReport);
            
            const detail = error.details || error.message || 'Erro de integridade no banco de dados (verifique dependências)';
            toast.error(`Erro ao excluir cliente: ${detail}`);
        }
    };

    return {
        clients,
        refreshClients,
        form,
        handleFormSubmit,
        handleDelete,
        openFormToEdit,
        openFormToCreate,
        closeForm,
        openAlert,
        closeAlert,
        isSubmitting,
        isFormOpen,
        isAlertOpen,
        editingClient,
        authLoading,
    };
}
