'use client';

import { useEffect, useState } from 'react';
import { collection, deleteDoc, doc, onSnapshot, query, updateDoc, where } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { useForm, UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from "sonner";

import { clientFormSchema, ClientFormData } from '@/lib/validators/clientSchema';

export interface UseClientsReturn {
  clients: (ClientFormData & { id: string; })[];
  form: UseFormReturn<ClientFormData>;
  handleFormSubmit: (data: ClientFormData) => Promise<void>;
  handleDelete: () => Promise<void>;
  openFormToEdit: (client: ClientFormData & { id: string; }) => void;
  openFormToCreate: () => void;
  closeForm: () => void;
  openAlert: (clientId: string) => void;
  closeAlert: () => void;
  isSubmitting: boolean;
  isFormOpen: boolean;
  isAlertOpen: boolean;
  editingClient: (ClientFormData & { id: string; }) | null;
  authLoading: boolean;
}

// ✅ CORREÇÃO:
// Mudamos o tipo para Partial<ClientFormData> e removemos os valores numéricos.
// O formulário começará com os campos vazios, e o Zod cuidará da validação
// de que eles são preenchidos corretamente, sem causar erro de tipo.
const defaultFormValues: Partial<ClientFormData> = {
    name: '',
    address: '',
    neighborhood: '',
    phone: '',
    visitFrequency: 'weekly',
    visitDays: [],
    filterSandKg: undefined, // Garante que comece como undefined
    paymentDueDate: 10, // Dia padrão de vencimento
};

export function useClients(): UseClientsReturn {
    const [user, authLoading] = useAuthState(auth);
    const [clients, setClients] = useState<(ClientFormData & { id: string; })[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [editingClient, setEditingClient] = useState<(ClientFormData & { id: string; }) | null>(null);
    const [deletingClientId, setDeletingClientId] = useState<string | null>(null);

    const form = useForm<ClientFormData>({
        resolver: zodResolver(clientFormSchema),
        defaultValues: defaultFormValues,
    });

    useEffect(() => {
        if (isFormOpen) {
            form.reset(editingClient ? editingClient : defaultFormValues);
        }
    }, [isFormOpen, editingClient, form]);
    
    // O resto do arquivo permanece o mesmo...
    useEffect(() => {
        if (user) {
            const q = query(collection(db, 'clients'), where('userId', '==', user.uid));
            const unsubscribe = onSnapshot(q, (querySnapshot) => {
                const clientsData: (ClientFormData & { id: string; })[] = [];
                querySnapshot.forEach((doc) => {
                    clientsData.push({ id: doc.id, ...(doc.data() as ClientFormData) });
                });
                // Ordenar clientes por nome localmente para garantir consistência
                clientsData.sort((a, b) => a.name.localeCompare(b.name));
                setClients(clientsData);
            }, (error) => {
                console.error("Erro ao buscar clientes:", error);
                toast.error("Erro ao carregar lista de clientes. Verifique sua conexão.");
            });
            return () => unsubscribe();
        }
    }, [user]);

    const handleFormSubmit = async (data: ClientFormData) => {
        setIsSubmitting(true);
        try {
            // A edição agora é feita diretamente no dashboard, então aqui só criamos novos clientes
            const currentUser = auth.currentUser;
            if (!currentUser) throw new Error("Usuário não autenticado.");
            const idToken = await currentUser.getIdToken();

            const response = await fetch('/api/clients/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${idToken}` },
                body: JSON.stringify(data),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Falha ao criar cliente.');
            }
            toast.success("Cliente adicionado com sucesso!");
            
            closeForm();
        } catch (error) {
            const errorMessage = (error instanceof Error) ? error.message : "Não foi possível salvar o cliente.";
            toast.error(errorMessage);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!deletingClientId) return;
        try {
            await deleteDoc(doc(db, 'clients', deletingClientId));
            toast.success("Cliente excluído com sucesso!");
        } catch (err) {
            console.error("Erro ao deletar cliente:", err);
            toast.error("Não foi possível excluir o cliente.");
        } finally {
            closeAlert();
        }
    };

    const openFormToEdit = (client: ClientFormData & { id: string; }) => { 
        // Deprecated: Edição agora é via dashboard
        console.warn("openFormToEdit is deprecated. Use dashboard for editing.");
    };
    const openFormToCreate = () => { setEditingClient(null); setIsFormOpen(true); };
    const closeForm = () => { setIsFormOpen(false); setEditingClient(null); form.reset(defaultFormValues); };
    const openAlert = (clientId: string) => { setDeletingClientId(clientId); setIsAlertOpen(true); };
    const closeAlert = () => { setIsAlertOpen(false); setDeletingClientId(null); };

    return {
        clients, form, handleFormSubmit, handleDelete, openFormToEdit,
        openFormToCreate, closeForm, openAlert, closeAlert, isSubmitting,
        isFormOpen, isAlertOpen, editingClient, authLoading,
    };
}