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
    mapClientToDB 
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
            poolVolume: 0,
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
            poolVolume: 0,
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
        });
        setIsFormOpen(true);
    };

    const openFormToEdit = (client: any) => {
        setEditingClient(client);
        // Map client data to form
        form.reset({
            name: client.name,
            address: client.address,
            neighborhood: client.neighborhood,
            phone: client.phone || '',
            email: client.email || '',
            poolVolume: client.poolVolume || 0,
            serviceValue: client.serviceValue || 0,
            visitFrequency: client.visitFrequency || 'weekly',
            visitDays: client.visitDays || [],
            paymentDueDate: client.paymentDueDate || 10,
            filterModel: client.filterModel || '',
            filterSandKg: client.filterSandKg || 0,
            lastSandChange: client.lastSandChange || '',
            nextSandChange: client.nextSandChange || '',
            contractStartDate: client.contractStartDate || '',
            type: client.type || 'monthly',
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
            
            // Adiciona o tenant_id que não faz parte do mapeador genérico
            const dbData = {
                ...dbMappedData,
                tenant_id: tenant.id
            };

            // Remove campos vazios que podem causar erro nas colunas de data/número
            const cleanData = Object.fromEntries(
                Object.entries(dbData).map(([key, value]) => {
                    // Strings vazias em campos de data devem ser null
                    if ((key.includes('date') || key.includes('change')) && value === '') {
                        return [key, null];
                    }
                    return [key, value];
                }).filter(([_, v]) => v !== undefined)
            );

            console.log('Dados limpos para salvar:', cleanData);

            if (editingClient) {
                const { data: result, error } = await supabase
                    .from('clients')
                    .update(cleanData)
                    .eq('id', editingClient.id)
                    .select();

                if (error) {
                    console.error('Erro Supabase (Update):', {
                        message: error.message,
                        details: error.details,
                        hint: error.hint,
                        code: error.code
                    });
                    throw error;
                }
                toast.success('Cliente atualizado com sucesso!');
            } else {
                const { data: result, error } = await supabase
                    .from('clients')
                    .insert([cleanData])
                    .select();

                if (error) {
                    console.error('Erro Supabase (Insert):', {
                        message: error.message,
                        details: error.details,
                        hint: error.hint,
                        code: error.code
                    });
                    throw error;
                }
                toast.success('Cliente criado com sucesso!');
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

            if (error) throw error;

            toast.success('Cliente excluído com sucesso!');
            refreshClients();
            closeAlert();
        } catch (error: any) {
            console.error('Error deleting client:', error);
            toast.error(`Erro ao excluir cliente: ${error.message}`);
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
