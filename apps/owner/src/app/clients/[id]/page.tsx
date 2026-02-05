'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Header } from '@/components/Header';
import { ArrowLeft, Edit, MapPin, Phone, User, Calendar, FileText, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ClientForm } from '@/components/ClientForm';
import { useClients } from '@/hooks/useClients';
import { ClientFormData } from '@piscineiro/shared';
import { EquipmentCard, EquipmentData, MaintenanceEvent } from '@/components/EquipmentCard';
import { toast } from 'sonner';

interface Visit {
    id: string;
    date: string;
    notes: string;
}

export default function ClientDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const clientId = params.id as string;
    
    const [client, setClient] = useState<any>(null);
    const [visits, setVisits] = useState<Visit[]>([]);
    const [loading, setLoading] = useState(true);

    // Reuse hook for editing logic
    const {
        form,
        handleFormSubmit,
        openFormToEdit,
        closeForm,
        isFormOpen,
        isSubmitting,
        editingClient
    } = useClients();

    useEffect(() => {
        async function fetchClientDetails() {
            setLoading(true);
            
            // Fetch Client
            const { data: clientData, error: clientError } = await supabase
                .from('clients')
                .select('*')
                .eq('id', clientId)
                .single();

            if (clientError) {
                console.error('Error fetching client:', clientError);
                setLoading(false);
                return;
            }

            console.log('Cliente carregado no Owner dashboard:', JSON.stringify(clientData, null, 2));
            setClient(clientData);

            // Fetch Visits
            const { data: visitsData, error: visitsError } = await supabase
                .from('client_visits')
                .select('id, date, notes')
                .eq('client_id', clientId)
                .order('date', { ascending: false })
                .limit(5);

            if (visitsData) {
                setVisits(visitsData);
            }

            setLoading(false);
        }

        if (clientId) {
            fetchClientDetails();
        }
    }, [clientId, supabase]);

    // Update local state after successful edit
    const onEditSuccess = async (data: ClientFormData) => {
        await handleFormSubmit(data);
        // Refresh client data
        const { data: updatedClient } = await supabase
            .from('clients')
            .select('*')
            .eq('id', clientId)
            .single();
        if (updatedClient) {
            setClient(updatedClient);
        }
    };

    const handleSaveEquipment = async (updatedEquipment: EquipmentData) => {
        if (!client) return;
        
        try {
            const { error } = await supabase
                .from('clients')
                .update({
                    filter_model: updatedEquipment.filter_model,
                    filter_sand_kg: updatedEquipment.filter_sand_kg,
                    pool_volume: updatedEquipment.pool_volume,
                    last_sand_change: updatedEquipment.last_sand_change,
                    next_sand_change: updatedEquipment.next_sand_change
                })
                .eq('id', client.id);

            if (error) throw error;

            setClient({ ...client, ...updatedEquipment });
            toast.success('Equipamento atualizado com sucesso!');
        } catch (error) {
            console.error("Error updating equipment:", error);
            toast.error('Erro ao atualizar equipamento.');
        }
    };

    const handleRegisterMaintenance = async (event: MaintenanceEvent) => {
        if (!client) return;

        try {
            const currentHistory = client.maintenance_history || [];
            const newHistory = [event, ...currentHistory];

            const updates: any = {
                maintenance_history: newHistory
            };

            let nextChangeDate = client.next_sand_change;
            let lastChangeDate = client.last_sand_change;

            if (event.type === 'sand_change') {
                lastChangeDate = event.date;
                
                // Calculate next change (18 months later)
                const date = new Date(event.date);
                date.setMonth(date.getMonth() + 18);
                nextChangeDate = date.toISOString().split('T')[0];

                updates.last_sand_change = lastChangeDate;
                updates.next_sand_change = nextChangeDate;
            }

            const { error } = await supabase
                .from('clients')
                .update(updates)
                .eq('id', client.id);

            if (error) throw error;

            setClient({
                ...client,
                maintenance_history: newHistory,
                last_sand_change: lastChangeDate,
                next_sand_change: nextChangeDate
            });
            toast.success('Manutenção registrada com sucesso!');
        } catch (error) {
             console.error("Error registering maintenance:", error);
             toast.error('Erro ao registrar manutenção.');
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!client) {
        return (
            <div className="flex min-h-screen flex-col bg-slate-50/50">
                <Header />
                <main className="flex-1 p-6 container mx-auto max-w-7xl">
                    <div className="text-center">
                        <h2 className="text-2xl font-bold">Cliente não encontrado</h2>
                        <Button onClick={() => router.push('/clients')} className="mt-4">
                            Voltar para a lista
                        </Button>
                    </div>
                </main>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen flex-col bg-slate-50/50">
            <Header />
            <main className="flex-1 p-6 space-y-6 container mx-auto max-w-7xl">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => router.push('/clients')}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <h1 className="text-3xl font-bold tracking-tight">{client.name}</h1>
                    <Button variant="outline" size="icon" onClick={() => openFormToEdit(client)}>
                        <Edit className="h-4 w-4" />
                    </Button>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Informações Pessoais</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center gap-3">
                                <User className="h-5 w-5 text-muted-foreground" />
                                <div>
                                    <p className="text-sm font-medium leading-none">Nome</p>
                                    <p className="text-sm text-muted-foreground">{client.name}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <Phone className="h-5 w-5 text-muted-foreground" />
                                <div>
                                    <p className="text-sm font-medium leading-none">Telefone</p>
                                    <p className="text-sm text-muted-foreground">{client.phone}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <MapPin className="h-5 w-5 text-muted-foreground" />
                                <div>
                                    <p className="text-sm font-medium leading-none">Endereço</p>
                                    <p className="text-sm text-muted-foreground">{client.address}</p>
                                    <p className="text-sm text-muted-foreground">{client.neighborhood} - {client.city}/{client.state}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <EquipmentCard 
                        equipment={client} 
                        onSave={handleSaveEquipment} 
                        onRegisterMaintenance={handleRegisterMaintenance} 
                    />

                    <Card>
                        <CardHeader>
                            <CardTitle>Últimas Visitas</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {visits.length === 0 ? (
                                <p className="text-sm text-muted-foreground">Nenhuma visita registrada.</p>
                            ) : (
                                <div className="space-y-4">
                                    {visits.map((visit) => (
                                        <div key={visit.id} className="flex items-start gap-3 border-b pb-3 last:border-0 last:pb-0">
                                            <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
                                            <div>
                                                <p className="text-sm font-medium">
                                                    {new Date(visit.date).toLocaleDateString('pt-BR')}
                                                </p>
                                                <div className="flex items-start gap-2 mt-1">
                                                    <FileText className="h-3 w-3 text-muted-foreground mt-0.5" />
                                                    <p className="text-sm text-muted-foreground">{visit.notes || 'Sem observações'}</p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Modal de Edição */}
                <Dialog open={isFormOpen} onOpenChange={(open) => !open && closeForm()}>
                    <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>Editar Cliente</DialogTitle>
                            <DialogDescription>
                                Atualize os dados do cliente abaixo.
                            </DialogDescription>
                        </DialogHeader>
                        <ClientForm form={form} onSubmit={onEditSuccess} />
                        <DialogFooter className="gap-2 sm:gap-0">
                            <Button variant="outline" onClick={closeForm} type="button">
                                Cancelar
                            </Button>
                            <Button type="submit" form="client-form" disabled={isSubmitting}>
                                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Salvar
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </main>
        </div>
    );
}
