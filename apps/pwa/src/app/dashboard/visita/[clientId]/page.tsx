'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { useClientDetails } from '@/hooks/useClientDetails';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { VisitForm, VisitFormData } from '@/components/VisitForm';
import { ArrowLeft } from 'lucide-react';

export default function RegistrarVisitaPage() {
  const params = useParams();
  const clientId = params.clientId as string;
  const router = useRouter();

  const { client, isLoading } = useClientDetails(clientId);
  const { tenant, role } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleVisitSubmit = async (data: VisitFormData, structuredProducts?: any[], structuredRequestedProducts?: any[], photoBlob?: Blob | null, existingProductRequestId?: string | null) => {
    if (!clientId || !client) return;
    setIsSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Usuário não autenticado.");
        return;
      }

      // Upload da foto se existir
      let photoUrl: string | null = null;
      if (photoBlob) {
        const fileName = `pool-photos/${(client as any).tenant_id}/${clientId}/${Date.now()}.jpg`;
        const { error: uploadError } = await supabase.storage
          .from('diagnostics')
          .upload(fileName, photoBlob, {
            cacheControl: '3600',
            contentType: 'image/jpeg',
            upsert: false
          });
        if (uploadError) {
          console.error('Erro no upload da foto:', uploadError);
          toast.error('Erro ao salvar foto, mas a visita será registrada.');
        } else {
          const { data: { publicUrl } } = supabase.storage
            .from('diagnostics')
            .getPublicUrl(fileName);
          photoUrl = publicUrl;
        }
      }

      // 1. Create Visit
      const { data: visit, error: visitError } = await supabase
        .from('visits')
        .insert({
          client_id: clientId,
          tenant_id: (client as any)?.tenant_id || tenant?.id,
          user_id: user.id,
          date: new Date().toISOString(),
          status: 'pending_review',
          water_condition: data.waterCondition,
          ph: data.ph,
          chlorine: data.cloro,
          alkalinity: data.alcalinidade,
          chlorine_type: data.chlorineType,
          days_until_next: data.daysUntilNext,
          products_used: data.productsUsed,
          checklist: data.checklist,
          products_to_request: data.productsToRequest,
          description: data.notes,
          departure_time: data.departureTime,
          photo_url: photoUrl
        })
        .select()
        .single();

      if (visitError) throw visitError;

      // 2. Create or Update Product Request
      const prepareProductRequest = (products: any[]) => ({
        tenant_id: (client as any)?.tenant_id || tenant?.id,
        client_id: clientId,
        user_id: user.id,
        client_name: client.name,
        products: products,
        status: (role === 'solo' || role === 'owner') ? 'approved' : 'pending',
        request_date: new Date().toISOString(),
        visit_id: visit.id
      });

      const productsToSave: any[] = [];
      if (structuredRequestedProducts && structuredRequestedProducts.length > 0) {
        const mappedProducts = structuredRequestedProducts.map((p: any) => ({
          id: p.id,
          name: p.name,
          quantity: p.quantity
        }));
        productsToSave.push(...mappedProducts);
      }

      if (productsToSave.length > 0) {
        const payload = prepareProductRequest(productsToSave);

        if (existingProductRequestId) {
          const { error: requestError } = await supabase
            .from('product_requests')
            .update(payload)
            .eq('id', existingProductRequestId);

          if (requestError) {
            console.error("Error updating product request:", requestError);
            toast.error("Erro ao atualizar solicitação de produtos.");
          } else {
            toast.success('Solicitação de produtos atualizada!');
          }
        } else {
          const { error: requestError } = await supabase
            .from('product_requests')
            .insert(payload);

          if (requestError) {
            console.error("Error creating product request:", requestError);
            toast.error("Erro ao criar solicitação de produtos.");
          } else {
            toast.success('Solicitação de produtos salva!');
          }
        }
      }

      // 3. Update Client
      const today = new Date().toISOString().split('T')[0];
      const clientUpdate: any = {
        last_visit_date: today,
        visit_status: 'completed',
        chlorine_type: data.chlorineType
      };

      if (data.chlorineType === 'peroxido') {
        const currentStartDate = (client as any).peroxideStartDate;
        if (!currentStartDate) {
          clientUpdate.peroxide_start_date = today;
        } else {
          const startDate = new Date(currentStartDate);
          const diffTime = new Date().getTime() - startDate.getTime();
          const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

          if (diffDays > 21) {
            clientUpdate.peroxide_start_date = today;
          }
        }
      } else {
        clientUpdate.peroxide_start_date = null;
      }

      await supabase
        .from('clients')
        .update(clientUpdate)
        .eq('id', clientId);

      // ====================================================================
      // 4. DISPARO DA NOTIFICAÇÃO PUSH
      // ====================================================================
      try {
        console.log('Disparando notificação push para o cliente...');
        const { error: pushError } = await supabase.functions.invoke('notificar-cliente', {
          body: {
            clientId: clientId,
            titulo: '💦 Manutenção Concluída!',
            mensagem: 'O piscineiro acabou de finalizar a visita. Clique aqui para ver o relatório completo e as fotos!',
            description: data.notes,
            url: '/'
          }
        });

        if (pushError) {
          console.error('A Edge Function retornou um erro:', pushError);
        } else {
          console.log('Sinal de Push enviado com sucesso para a nuvem!');
        }
      } catch (pushException) {
        console.error('Falha na comunicação com a Edge Function:', pushException);
      }

      toast.success('Check-out realizado com sucesso!');
      router.push('/dashboard');
      return photoUrl;
    } catch (error: any) {
      console.error('Erro ao salvar visita:', error);
      toast.error(error.message || 'Não foi possível realizar o check-out.');
      return null;
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <div className="text-center p-6 text-sm sm:text-base">Carregando dados do cliente...</div>;
  }

  if (!client) {
    return <div className="text-center p-6 text-sm sm:text-base">Cliente não encontrado.</div>;
  }

  return (
    <div className="p-2 sm:p-4 space-y-4">
      <div className="flex items-start gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.push('/dashboard')}
          className="shrink-0"
          aria-label="Voltar"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-blue-700 dark:text-blue-300">
            Check-out - {client.name}
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {client.address} • {client.neighborhood}
          </p>
        </div>
      </div>

      <VisitForm
        onSubmit={handleVisitSubmit}
        isLoading={isSubmitting}
        clientId={clientId}
        onFinish={() => router.push('/dashboard')}
      />
    </div>
  );
}
