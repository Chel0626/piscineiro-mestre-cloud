# Guia de Deploy do PWA (App do Piscineiro) na Vercel

## 1. Criar o Projeto
1. Acesse o [Dashboard da Vercel](https://vercel.com/dashboard).
2. Clique em **"Add New..."** > **"Project"**.
3. Importe o repositório **`piscineiro-app`**.

## 2. Configurações do Projeto
Na tela de configuração ("Configure Project"):

*   **Project Name:** `piscineiro-pwa` (ou o nome que preferir).
*   **Framework Preset:** Next.js (deve ser automático).
*   **Root Directory:** Clique em **Edit** e selecione a pasta `apps/pwa`.

## 3. Variáveis de Ambiente (Environment Variables)
Abra a seção **Environment Variables** e adicione as chaves abaixo.
*Dica: Você pode copiar todo o bloco abaixo e colar na Vercel (modo "Raw" ou um por um).*

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://pafbfgkncrfkrcjengot.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBhZmJmZ2tuY3Jma3JjamVuZ290Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNDExMDcsImV4cCI6MjA4MjkxNzEwN30.s9LYYPj4jyrJj-AX-on9_dsupewcey2-Z54aUH-HyAg
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBhZmJmZ2tuY3Jma3JjamVuZ290Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NzM0MTEwNywiZXhwIjoyMDgyOTE3MTA3fQ.EL19WBAQq5xu6ixPOCs17yHdMParAi8B9idCYg6H68I

FIREBASE_PROJECT_ID=piscineiro-app
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-fbsvc@piscineiro-app.iam.gserviceaccount.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=piscineiro-app
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyDGKHR3euT4E3nbujQ3DWeFskYz-_uPDVo
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=piscineiro-app.firebaseapp.com
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=piscineiro-app.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=848192279894
NEXT_PUBLIC_FIREBASE_APP_ID=1:848192279894:web:bc544e22456fe278d9b2f7

GEMINI_API_KEY=AIzaSyA1P_fJ3BUPE-36nD6oOgpwEiSJKrvUGeg
OPENWEATHER_API_KEY=965136d3423de1aa3d82f4ee1005300b
NEXT_PUBLIC_SENTRY_DSN=https://2f54fbe53a1ed1ddabaed09318035eb1@o4510268451717120.ingest.us.sentry.io/4510528947879936

MP_PLAN_ID_PRO_MONTHLY=e53dc6b55667400683c7e2780b40ef44
MP_PLAN_ID_PRO_YEARLY=c48a6977a061452982348c4ba20fe7db
```

**Atenção:** A chave `FIREBASE_PRIVATE_KEY` deve ser adicionada separadamente por conter quebras de linha.

**Chave:** `FIREBASE_PRIVATE_KEY`
**Valor:**
```text
-----BEGIN PRIVATE KEY-----
MIIEvwIBADANBgkqhkiG9w0BAQEFAASCBKkwggSlAgEAAoIBAQCZwZHM9enj7RkP
EXX3wLDu9M/T1tjh7ylUW2/6oYbz25jVPdMjkfOKM5gUzaxlFXndh+woQ6WeVp9H
2hMAM6lw3B5g+LIRw8DB5gEfYwvEHSydLHWvdm/kk4gYMW87orARLPzTWkWo4WLV
D78VQ8TdWcBxdauu0o4mtikCcQsuY1NtPVozKn19AwC1O8seQq1M68Dx0Xnv0hjC
jJ4GWObzOUgtrAB6WUlycNMKVwqn0qZxlgkCEmb2BdHqryuv8I/LpYotTiyozZS0
sr1JPwtlTGj9napsag8EQA0xkVCQ4kAry6nt2lG+nh+VMrAk8UKmzmcIaSVkCXcb
frmtj0NRAgMBAAECggEAFb13cp4QyKAFK4rB/dp6igcGfcMCnouU8e8N2cfOD5vs
s7YOrRhdcZyS89oS9qX/ObIW06ig+c7wrZWpmx0y55jQGNEBSJ6/mgr9/KSiDMQ9
Qyn+p+UctBqiIx2WRz3dHEiapP2+HL9lnI+h6o1PACdJHSHQuSLfY5zdFpHKTXAY
weBaYZWo3FR5Dlf9aMxhvj2MOMYc7JeomCsqgfuqMSPpaYVugLqHlvVmHERHEFLl
7auQnKrvqoptnEH7XCa/+QXK94Ei+bBsneTFnkMsQafQwZkEzBpvJEGnYB8Ia6sm
XfkRXx4LnpmqHkpVSSNMQxT/thLA+BImYQgmyeVIWQKBgQDMbxE8fi4mbme+qJ9g
lkXcww/lgy6tO6RGFvdrssfdytmnazrcHMVFl/YxR3qQZet141YnfpcfypfRYXS7
MQCdfvar6mJBriiHdxmqoLl+1ZIEcjhlY7JodDEtKiTXQKLE/zuC/YwJFZmg2RWo
MwGhBXXgCt4Uhn5S5UTdId2x9QKBgQDAihVKHj27ttB7wIbRsarxUFiwJYNwLWa9
8QAwUcQctXHjN3jAoTv9EkxpOBxavymHCcf5fKSHX8BhPLNbXy1+olTVhfRC+VXT
F5LCinE6tYvw/9/rgeFfoG6xkU9B//a2VSXnwIOxY0tkZPCM6WWuhXMjIf9J+Vig
wqn5cQvGbQKBgQDJLiv6Kfpkm5XAzNQ7Cucpf1Rveo8+r0jUKNnHxKJno65Z0W6V
GkMQX6FJkZwN6h6zXst0BmHWSVrqFEv5wxll5IH/YKLdG/SKiyxY+95P8QDHG1hg
fqIdpOqYFbc3lUYZM0tvdvCOKBGNdtSXN8rMmUEM/+TYshoynakNLLys2QKBgQCy
cYdnqP1n8vfoKbgJslMO0XtQzYOyvLFDCpA1OCK8xMEnZ6rnRMd3NbVRsyo8RH01
ZTBMHmPR/0EqHXrRDTX57nMXbc3DIJiVSny/BlYIpmdrVYnvF/GLkgHlWhoNvi+m
LuYxkq+7AJ7IDfEPd+TASXg7MHAM3CZy39dukoHqRQKBgQCwF/t5Yddw71Q7OZqs
lGar6IhKcC1OffALXXE43OsAd0rOf7j4Rg6+cgwJc0MdDaMakubpjBxw+8NXcgrT
cpk0RNhHygwPnib6tRK+ch+lzoL6QIJ6UKqDdQQncO2xoAT/SBpZ/Nf+396yxpQB
DzkHoecnkcUTKz4IeFceWW+ZZw==
-----END PRIVATE KEY-----
```

## 4. Finalizar
Clique em **Deploy**.
