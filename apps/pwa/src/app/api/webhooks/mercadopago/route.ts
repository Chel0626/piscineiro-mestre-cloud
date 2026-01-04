import { NextResponse } from 'next/server';
import { MercadoPagoConfig, PreApproval } from 'mercadopago';
import { createClient } from '@supabase/supabase-js';

const client = new MercadoPagoConfig({ accessToken: process.env.MERCADO_PAGO_ACCESS_TOKEN! });

export async function POST(request: Request) {
  try {
    const url = new URL(request.url);
    const topic = url.searchParams.get('topic') || url.searchParams.get('type');
    const id = url.searchParams.get('id') || url.searchParams.get('data.id');

    console.log(`Webhook received: topic=${topic}, id=${id}`);
    
    let notificationId = id;
    let notificationType = topic;

    if (!notificationId) {
        const body = await request.json();
        console.log('Webhook body:', body);
        notificationId = body?.data?.id || body?.id;
        notificationType = body?.type || body?.topic;
    }

    if (notificationType === 'subscription_preapproval' || notificationType === 'preapproval') {
      if (!notificationId) {
          return NextResponse.json({ error: 'No ID found' }, { status: 400 });
      }

      const preApproval = new PreApproval(client);
      const subscription = await preApproval.get({ id: notificationId });

      console.log('Subscription details:', {
        id: subscription.id,
        status: subscription.status,
        external_reference: subscription.external_reference,
        payer_email: subscription.payer_email
      });

      const uid = subscription.external_reference;
      const status = subscription.status; 

      if (uid) {
        // Initialize Supabase Admin
        // Note: SUPABASE_SERVICE_ROLE_KEY must be set in environment variables
        const supabaseAdmin = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.SUPABASE_SERVICE_ROLE_KEY!
        );

        // @ts-ignore
        const planId = subscription.preapproval_plan_id || 'unknown';
        
        const { error } = await supabaseAdmin
          .from('subscriptions')
          .upsert({
            user_id: uid,
            status: status,
            mercadopago_subscription_id: subscription.id,
            plan_id: planId,
            payer_email: subscription.payer_email,
            updated_at: new Date().toISOString(),
            last_event: notificationType
          });

        if (error) {
            console.error('Error updating subscription in Supabase:', error);
            throw error;
        }

        console.log(`Subscription updated for user ${uid}: ${status}`);
      } else {
          console.warn('No external_reference (UID) found in subscription');
      }
    }

    return NextResponse.json({ received: true });

  } catch (error: any) {
    console.error('Webhook error:', error);
    return NextResponse.json({ received: true, error: error.message }, { status: 200 });
  }
}
