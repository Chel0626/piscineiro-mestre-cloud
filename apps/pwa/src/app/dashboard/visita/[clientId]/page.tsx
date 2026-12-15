'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { useClientDetails } from '@/hooks/useClientDetails';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { VisitForm, VisitFormData } from '@/components/VisitForm';
import { ArrowLeft, ClipboardList } from 'lucide-react';

export default function RegistrarVisitaPage() {
  const params = useParams();
  const router = useRouter();
  const clientId = params.clientId as string;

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
      // NÃO navegar aqui: o VisitForm mostra o passo 6 (sucesso) com as opções
      // "Enviar Relatório WhatsApp" e "Fechar". A navegação de volta ao dashboard
      // acontece via onFinish (handleBack), acionado por esses botões.
      return photoUrl;
    } catch (error: any) {
      console.error('Erro ao salvar visita:', error);
      toast.error(error.message || 'Não foi possível realizar o check-out.');
      return null;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    router.push('/dashboard');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-4 sm:p-6">
        <div className="max-w-4xl mx-auto">
          <p className="text-sm">Carregando dados do cliente...</p>
        </div>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-4 sm:p-6">
        <div className="max-w-4xl mx-auto space-y-4">
          <Button
            variant="outline"
            onClick={handleBack}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
          <p className="text-sm">Não foi possível carregar os dados do cliente.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-4 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-4">
        <div>
          <Button
            variant="outline"
            onClick={handleBack}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
        </div>

        <Card className="border-blue-200 dark:border-blue-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl font-bold text-blue-700 dark:text-blue-300">
              <ClipboardList className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              Check-out - {client.name}
            </CardTitle>
            <CardDescription className="text-sm text-gray-600 dark:text-gray-400">
              {client.address} • {client.neighborhood}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <VisitForm
              onSubmit={handleVisitSubmit}
              isLoading={isSubmitting}
              clientId={clientId}
              onFinish={handleBack}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
