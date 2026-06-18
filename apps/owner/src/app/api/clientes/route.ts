// app/api/clientes/route.ts
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        
        // Inicializa o cliente do Supabase com poderes de ADMIN
        const supabaseAdmin = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY!
        );

        // 1. Pega o telefone limpo para gerar o email fictício
        const telefoneLimpo = body.phone ? body.phone.replace(/\D/g, '') : '';
        if (!telefoneLimpo) {
            return NextResponse.json({ error: 'Telefone é obrigatório para gerar o acesso.' }, { status: 400 });
        }
        
        const fakeEmail = `${telefoneLimpo}@clientes.piscineiromestre.app`;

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

        // 3. Adiciona o ID de autenticação aos dados do cliente
        const dadosDoCliente = {
            ...body,
            auth_user_id: authData.user.id
        };

        // 4. Salva o cliente na tabela do banco de dados
        const { data: novoCliente, error: dbError } = await supabaseAdmin
            .from('clients') // ou 'clientes', verifique o nome exato da sua tabela
            .insert([dadosDoCliente])
            .select()
            .single();

        if (dbError) {
            // Se falhar ao salvar no banco, deletamos o usuário criado no Auth para manter a consistência
            await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
            console.error('Erro no DB:', dbError);
            return NextResponse.json({ error: 'Erro ao salvar cliente no banco.' }, { status: 400 });
        }

        return NextResponse.json({ success: true, client: novoCliente });

    } catch (error: any) {
        return NextResponse.json({ error: error.message || 'Erro interno no servidor' }, { status: 500 });
    }
}