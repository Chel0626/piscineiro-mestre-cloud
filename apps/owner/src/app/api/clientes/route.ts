// app/api/clientes/route.ts
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        
        // 📍 RASTREADOR 1: O que chegou do formulário?
        console.log("========================================");
        console.log("📦 DADOS RECEBIDOS DO FRONTEND:");
        console.log(body);
        console.log("========================================");
        
        const supabaseAdmin = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY!
        );

        const telefoneLimpo = body.phone ? body.phone.replace(/\D/g, '') : '';
        if (!telefoneLimpo) {
            return NextResponse.json({ error: 'Telefone é obrigatório para gerar o acesso.' }, { status: 400 });
        }
        
        const fakeEmail = `${telefoneLimpo}@clientes.piscineiromestre.app`;

        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
            email: fakeEmail,
            password: '123456',
            email_confirm: true,
        });

        if (authError) {
            console.error('Erro no Auth:', authError);
            return NextResponse.json({ error: 'Erro ao criar credenciais de acesso.' }, { status: 400 });
        }

        const dadosDoCliente = {
            auth_user_id: authData.user.id,
            name: body.name,
            address: body.address,
            neighborhood: body.neighborhood,
            phone: body.phone,
            pool_volume: body.poolVolume,
            visit_days: body.visitDays,
            visit_frequency: body.visitFrequency,
            service_value: body.serviceValue,
            payment_due_date: body.paymentDueDate,
            plan_type: body.planType,
            contract_start_date: body.contractStartDate,
            next_renewal_date: body.nextRenewalDate,
            active: true
        };

        Object.keys(dadosDoCliente).forEach(key => 
            dadosDoCliente[key as keyof typeof dadosDoCliente] === undefined && delete dadosDoCliente[key as keyof typeof dadosDoCliente]
        );

        const { data: novoCliente, error: dbError } = await supabaseAdmin
            .from('clients') 
            .insert([dadosDoCliente])
            .select()
            .single();

        if (dbError) {
            await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
            
            // 📍 RASTREADOR 2: Qual foi o erro exato do Supabase?
            console.error("========================================");
            console.error("🚨 ALERTA DE ERRO NO BANCO DE DADOS 🚨");
            console.error("Mensagem:", dbError.message);
            console.error("Detalhes completos:", dbError);
            console.error("========================================");
            
            return NextResponse.json({ error: `Erro no banco: ${dbError.message}` }, { status: 400 });
        }

        return NextResponse.json({ success: true, client: novoCliente });

    } catch (error: any) {
        console.error("🔥 ERRO GERAL NO SERVIDOR:", error);
        return NextResponse.json({ error: error.message || 'Erro interno no servidor' }, { status: 500 });
    }
}