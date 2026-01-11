-- MIGRAR DADOS DE VISITS.PRODUCTS_TO_REQUEST PARA PRODUCT_REQUESTS
-- Ajuste os nomes dos campos conforme necessário para o seu schema




insert into product_requests (
    tenant_id,
    user_id,
    client_id,
    client_name,
    items,
    status,
    created_at,
    notes
)
select 
    tenant_id,
    user_id,
    client_id,
    client_name,
    to_jsonb(ARRAY[products_to_request]), -- coloca o texto como array jsonb de 1 elemento
    'pending',
    created_at,
    'Migrado automaticamente de visits.products_to_request'
from visits
where products_to_request is not null and trim(products_to_request) <> '';
