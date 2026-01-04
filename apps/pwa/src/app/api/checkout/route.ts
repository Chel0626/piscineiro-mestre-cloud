import { NextResponse } from 'next/server';
import { MercadoPagoConfig, PreApproval } from 'mercadopago';
import { cookies } from 'next/headers';
import { getPlanById } from '@/config/plans';
import { createClient } from '@supabase/supabase-js';

const client = new MercadoPagoConfig({ accessToken: process.env.MERCADO_PAGO_ACCESS_TOKEN! });

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('sb-access-token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Inicializar Supabase Client
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    // Verificar token e pegar User
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const uid = user.id;
    const email = user.email;

    const body = await request.json();
    const { planId } = body;

    if (!planId) {
      return NextResponse.json({ error: 'Plan ID required' }, { status: 400 });
    }

    // Buscar detalhes do plano na configuração estática (Vercel)
    const planData = getPlanById(planId);
    
    if (!planData) {
      return NextResponse.json({ error: 'Plan not found' }, { status: 404 });
    }

    const mpPlanId = planData.mercadoPagoPlanId;

    if (!mpPlanId) {
      return NextResponse.json({ error: 'Mercado Pago Plan ID not configured' }, { status: 500 });
    }

    // Criar assinatura específica para o usuário
    const preApproval = new PreApproval(client);
    
    const response = await preApproval.create({
      body: {
        preapproval_plan_id: mpPlanId,
        payer_email: email,
        external_reference: uid, // VINCULA O USUÁRIO À ASSINATURA
        back_url: 'https://piscineiro-app.vercel.app/dashboard', // Retorno após pagamento
        status: 'pending',
      }
    });

    return NextResponse.json({ initPoint: response.init_point });

  } catch (error: any) {
    console.error('Checkout error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
