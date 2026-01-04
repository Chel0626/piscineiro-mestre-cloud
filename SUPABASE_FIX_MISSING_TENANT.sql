-- Função para corrigir usuários que têm Profile mas não têm Tenant
-- Substitua 'SEU_EMAIL_AQUI' pelo email do usuário afetado, ou use o ID se souber.

DO $$
DECLARE
    target_email TEXT := 'SEU_EMAIL_AQUI'; -- <--- COLOQUE O EMAIL DO USUÁRIO AQUI
    target_user_id UUID;
    new_tenant_id UUID;
    user_profile RECORD;
BEGIN
    -- 1. Buscar o ID do usuário pelo email (ou defina target_user_id diretamente se souber)
    -- Se você já sabe o ID (ex: do log), pode descomentar a linha abaixo e comentar a busca por email
    -- target_user_id := '5c2666c2-9bea-4341-b801-cd7e802d8ea3'; 
    
    SELECT id INTO target_user_id FROM auth.users WHERE email = target_email;
    
    -- Fallback se não achar por email mas tivermos o ID do log
    IF target_user_id IS NULL THEN
        target_user_id := '5c2666c2-9bea-4341-b801-cd7e802d8ea3'; -- ID pego do seu log de erro
    END IF;

    IF target_user_id IS NULL THEN
        RAISE NOTICE 'Usuário não encontrado.';
        RETURN;
    END IF;

    -- 2. Verificar se já tem tenant_member
    IF EXISTS (SELECT 1 FROM public.tenant_members WHERE user_id = target_user_id) THEN
        RAISE NOTICE 'Usuário já possui tenant associado.';
        RETURN;
    END IF;

    -- 3. Buscar dados do profile para usar no nome do tenant
    SELECT * INTO user_profile FROM public.profiles WHERE id = target_user_id;

    -- 4. Criar o Tenant
    INSERT INTO public.tenants (name, slug, type)
    VALUES (
        COALESCE(user_profile.company_name, user_profile.name || '''s Company', 'Minha Empresa'),
        'tenant-' || substr(md5(random()::text), 1, 8), -- Slug aleatório para evitar colisão
        'business'
    )
    RETURNING id INTO new_tenant_id;

    -- 5. Criar o vínculo (Tenant Member)
    INSERT INTO public.tenant_members (tenant_id, user_id, role)
    VALUES (new_tenant_id, target_user_id, 'owner');

    RAISE NOTICE 'Tenant criado com sucesso! ID: %, User ID: %', new_tenant_id, target_user_id;
END $$;
