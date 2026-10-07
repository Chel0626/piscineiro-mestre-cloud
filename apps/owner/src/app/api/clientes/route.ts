// app/api/clientes/route.ts
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        
        const supabaseAdmin = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY!
        );

        // 1. MÁGICA DA CRIAÇÃO RÁPIDA: Sem telefone obrigatório
        const telefoneLimpo = body.phone ? body.phone.replace(/\D/g, '') : '';
        
        // Se não tem telefone, gera um número único na hora para o sistema não travar
        const identificadorUnico = telefoneLimpo || `cliente_${Date.now()}`;
        const fakeEmail = `${identificadorUnico}@clientes.piscineiromestre.app`;

        // 2. Cria o usuário no sistema de Auth (gerando a senha padrão)
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
            email: fakeEmail,
            password: '123456',
            email_confirm: true,
        });

        if (authError) {
            console.error('Erro no Auth:', authError);
            return NextResponse.json({ error: 'Erro ao criar credenciais de acesso.' }, { status: 400 });
        }

        // 3. O DE/PARA DA MÁGICA COM TENANT_ID
        const dadosDoCliente = {
            tenant_id: body.tenantId || body.tenant_id, // 👈 VINCULA À SUA EMPRESA!
            worker_id: body.workerId || body.worker_id, // 👈 VINCULA AO TÉCNICO RESPONSÁVEL!
            auth_user_id: authData.user.id,
            name: body.name || 'Cliente sem nome',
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

        // Limpeza inteligente: Remove propriedades vazias para o Supabase usar os padrões do banco
        Object.keys(dadosDoCliente).forEach(key => {
            const value = dadosDoCliente[key as keyof typeof dadosDoCliente];
            if (value === undefined || value === null || value === '') {
                delete dadosDoCliente[key as keyof typeof dadosDoCliente];
            }
        });

        // 4. Salva o cliente na tabela do banco de dados
        const { data: novoCliente, error: dbError } = await supabaseAdmin
            .from('clients') 
            .insert([dadosDoCliente])
            .select()
            .single();

        if (dbError) {
            // Se der erro no banco, apaga o login falso criado para não sujar sua base
            await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
            console.error("🚨 ALERTA DE ERRO NO BANCO DE DADOS 🚨", dbError.message);
            return NextResponse.json({ error: `Erro no banco: ${dbError.message}` }, { status: 400 });
        }

        return NextResponse.json({ success: true, client: novoCliente });

    } catch (error: any) {
        console.error("🔥 ERRO GERAL NO SERVIDOR:", error);
        return NextResponse.json({ error: error.message || 'Erro interno no servidor' }, { status: 500 });
    }
}