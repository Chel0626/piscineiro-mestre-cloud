-- Substitua 'seu-email@exemplo.com' pelo e-mail do usuário que você quer confirmar
UPDATE auth.users
SET email_confirmed_at = now()
WHERE email = 'seu-email@exemplo.com';
