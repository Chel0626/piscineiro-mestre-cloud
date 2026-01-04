# Tarefas Pendentes

- [ ] **Deploy da Edge Function**: Fazer o deploy da função `auto-send-reports` para o Supabase.
  - Comando: `npx supabase functions deploy auto-send-reports`
- [ ] **Configurar Cron Job**: Configurar o agendamento para rodar a função a cada hora.
  - SQL:
    ```sql
    select cron.schedule(
      'check-pending-reports-hourly',
      '0 * * * *',
      $$ select net.http_post(url:='https://PROJECT_REF.supabase.co/functions/v1/auto-send-reports', headers:='{"Content-Type": "application/json", "Authorization": "Bearer SERVICE_ROLE_KEY"}'::jsonb) $$
    );
    ```
