import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import webpush from 'https://esm.sh/web-push@3.6.4'

// Configura o Web Push com as novas chaves exclusivas do Painel ADM
webpush.setVapidDetails(
  'mailto:seu-email@dominio.com', // Substitua pelo seu e-mail de suporte/contato
  Deno.env.get('ADMIN_VAPID_PUBLIC_KEY') ?? '',
  Deno.env.get('ADMIN_VAPID_PRIVATE_KEY') ?? ''
);

serve(async (req) => {
  try {
    // 1. Recebe os dados da notificação (Vindo do gatilho do banco de dados)
    const payload = await req.json();
    const notification = payload.record; // O registro inserido na tabela admin_notifications

    if (!notification || !notification.tenant_id) {
      return new Response("Payload inválido", { status: 400 });
    }

    // 2. Conecta no Supabase contornando a segurança de linha (RLS) para buscar as inscrições
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // 3. Busca todos os celulares/PCs dos ADMs registrados para este Tenant
    const { data: subscriptions, error } = await supabaseAdmin
      .from('admin_push_subscriptions')
      .select('endpoint, auth, p256dh')
      .eq('tenant_id', notification.tenant_id);

    if (error || !subscriptions || subscriptions.length === 0) {
      return new Response("Nenhum administrador inscrito para receber push", { status: 200 });
    }

    // 4. Monta o pacote visual que vai aparecer na tela do celular
    const pushMessage = JSON.stringify({
      title: notification.title,
      body: notification.message,
      url: notification.link_url || '/'
    });

    // 5. Dispara o Push para cada aparelho cadastrado
    const sendPromises = subscriptions.map((sub) => {
      const pushSubscription = {
        endpoint: sub.endpoint,
        keys: {
          auth: sub.auth,
          p256dh: sub.p256dh
        }
      };
      
      return webpush.sendNotification(pushSubscription, pushMessage).catch((err) => {
        console.error('Falha ao enviar para o endpoint:', sub.endpoint, err);
        // Opcional: Se der erro de "Gone" (410), o usuário desinstalou o PWA, você pode deletar a inscrição do banco aqui
      });
    });

    await Promise.all(sendPromises);

    return new Response(JSON.stringify({ success: true, sent: subscriptions.length }), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    });

  } catch (error) {
    console.error(error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { "Content-Type": "application/json" },
      status: 500,
    });
  }
})