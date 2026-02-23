# 🗺️ Mapa Técnico e Funcional: Aplicativo PWA (Piscineiro App)

Este documento fornece um mapeamento completo de todas as funcionalidades, componentes, botões e fluxos de dados do aplicativo PWA do Piscineiro.

---

## 1. 📂 Estrutura de Navegação (Rotas e Páginas)

As páginas principais estão localizadas em `apps/pwa/src/app/dashboard/`:

- **`/dashboard` (Página Principal)**: Visão geral do dia para o piscineiro em campo.
  - Widget de roteiro diário.
  - Registro de ponto eletrônico.
  - Alerta de solicitações pendentes de produtos.
- **`/dashboard/clientes`**: Listagem completa de todos os clientes vinculados ao tenant (empresa).
  - Possui filtros de busca por nome ou bairro.
  - Permite acessar o `ClientDashboard` individual.
- **`/dashboard/roteiros`**: Onde a agenda é organizada.
  - Define quais clientes são atendidos em quais dias (Seg-Sáb).
  - Permite arrastar e soltar (`dnd-kit`) para organizar a sequência de visitas.
- **`/dashboard/produtos-do-dia`**: Histórico de produtos usados e solicitações feitas.
- **`/dashboard/perfil`**: Dados do usuário e da empresa, incluindo logout e troca de tema.

---

## 2. ⚙️ Os Motores (Contextos e Hooks)

O app funciona através de uma camada de lógica compartilhada em `apps/pwa/src/context/` e `hooks/`:

### **Contextos Globais**
- **`AuthContext`**: Gerencia login, permissões (`role`) e o `tenant_id` (ID da empresa). Essencial para isolar dados entre empresas diferentes.
- **`PWAProvider`**: Auxilia na instalação do PWA e notificações.

### **Hooks Customizados**
- **`useClients`**: Carrega e gerencia todos os clientes vinculados ao piscineiro/empresa.
- **`useClientDetails`**: Busca dados específicos de um cliente (Perfil, Equipamentos, Financeiro).
- **`useAppTemporaryReschedule`**: Lida com "clientes temporários" na rota, permitindo que uma visita movida de outro dia apareça na lista de hoje.
- **`useProductRequests`**: Gerencia a lógica de solicitação de reposição de itens.

---

## 3. 🎯 Widget de Roteiro Diário (`DailyRouteWidget.tsx`)

O coração operacional do app. Localizado no dashboard.

### **Funções e Ações principais**
- **`handleClockToggle` (Botão "Bater Ponto")**:
  - **Ação**: Captura geolocalização (Lat/Lng) e cria uma entrada na tabela `time_entries`.
  - **Interconexão**: Muda o estado `isClockedIn` e atualiza a badge visual no widget.
- **`handleCheckout` (Abrir Visita)**:
  - **Ação**: Seleciona o `clientId` e abre o `CheckoutModal`.
- **`handleFinalize` (Conclusão Rápida)**:
  - **Ação**: Cria um registro de visita minimalista com status liberado.
  - **Impacto**: Move o cliente da seção "Pendentes" para "Concluídos".
- **`handleRefresh` (Sincronizar)**:
  - **Ação**: Força o recarregamento dos dados do Supabase ignorando o cache local.

### **Botões e UX**
- **Checkbox "Selecionar Todos"**: Permite realizar ações em massa.
- **Botão "Adicionar Cliente Temporário"**: Abre busca para incluir um cliente que não estava na rota original de hoje.
- **Chevron (Seta)**: Expande/Recolhe os detalhes de um cliente no roteiro.

---

## 4. 📝 Fluxo de Atendimento (`CheckoutModal.tsx` & `VisitForm.tsx`)

O processo técnico de limpeza da piscina.

- **`VisitForm.tsx` (Formulário Multistep)**:
  - **Passo 1: Parâmetros Químicos**: Inputs para pH, Cloro e Alcalinidade.
  - **Passo 2: Diagnóstico**: Fotos da piscina e estado da água (Zod Validation).
  - **Passo 3: Ações Técnicas**: Checklist de tarefas (Aspirar, Lavar filtro, etc).
  - **Passo 4: Produtos**: Seleção de quais gramas/litros foram usados (Calculadora integrada).
  - **Passo 5: Logística**: Solicitação de produtos para reposição.

- **`handleVisitSubmit` (Função Final)**:
  - **Ação 1**: Upload de fotos para o Supabase Storage.
  - **Ação 2**: Insere registro na tabela `visits`.
  - **Ação 3**: Atualiza a tabela `clients` com o `chlorine_type` e data da última visita.
  - **Ação 4**: Se houver reposição, insere em `product_requests`.

---

## 5. 🏠 Dashboard do Cliente (`ClientDashboard.tsx`)

Central de informações sobre o local. Dividido em Cards especializados:

- **`FinancialCard.tsx`**:
  - **Botões**: "Editar Contrato" e "Reajustar Valor".
  - **Ação**: Atualiza mensalidade e dia de vencimento no banco.
- **`EquipmentCard.tsx`**:
  - **Função**: Registra trocas de areia, crepinas e manutenção de filtros.
- **`VisitHistoryCard.tsx`**:
  - **Função**: Exibe a lista cronológica de atendimentos anteriores com fotos.

---

## 💾 Banco de Dados e Persistência (Supabase)

Onde cada ação do PWA é gravada:

| Tabela | Função no PWA |
| :--- | :--- |
| `clients` | Cadastro mestre (volume da piscina, endereço, tipo de tratamento). |
| `visits` | Logs técnicos de cada atendimento (pH, Cloro, Fotos). |
| `time_entries` | Registros de ponto com coordenadas GPS. |
| `product_requests` | Pedidos de compra de produtos para os clientes. |
| `tenant_members` | Define quais funcionários podem ver quais dados. |

---

## 🔗 Resumo de Interligações

1.  **Visita Direcionada**: Ao selecionar "Roteiro", o sistema filtra clientes pela coluna `visit_days` no DB.
2.  **Sincronização de Tratamento**: Se o piscineiro altera de "Cloro Multiação" para "Peróxido" no checkout, na próxima visita o formulário já trará "Peróxido" como padrão.
3.  **Controle de Estoque**: Produtos marcados no `CheckoutModal` como "usados" abatem do estoque local do piscineiro (em desenvolvimento) e os marcados como "solicitar" alertam o dono no painel Admin.
4.  **Geolocalização**: O ponto batido no PWA gera um link de mapa visualizável imediatamente pelo Proprietário no painel web.
