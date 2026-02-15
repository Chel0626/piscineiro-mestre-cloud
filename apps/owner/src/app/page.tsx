'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart3, Users, DollarSign, Calendar, Loader2, ClipboardList, Package } from "lucide-react";
import { TeamList } from "@/components/TeamList";
import { useBilling } from "@/hooks/useBilling";
import { useProductRequests } from "@/hooks/useProductRequests";
import { useVisitProductRequests } from "@/hooks/useVisitProductRequests";
import { PaymentNotifications } from "@/components/PaymentNotifications";
import { DailyRouteWidget } from "@/components/DailyRouteWidget";
import { Header } from "@/components/Header";

export default function DashboardPage() {
  const { user, authLoading, role } = useAuth();
  const router = useRouter();
  
  const { 
    totalMensal, 
    totalAnual, 
    clientesAtivos, 
    proximoVencimento,
    recebimentosPendentes,
    recebimentosAvulsos
  } = useBilling();


  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push('/login');
      } else if (role === 'solo') {
        // Redireciona usuários Solo para o PWA
        const pwaUrl = process.env.NEXT_PUBLIC_PWA_URL || 'http://localhost:3001';
        window.location.href = pwaUrl;
      }
    }
  }, [user, authLoading, role, router]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || role === 'solo') {
    return null;
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="flex-1 p-3 sm:p-6 space-y-6 container mx-auto max-w-7xl">
        {/* KPI Cards */}
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <Card 
            className="cursor-pointer hover:bg-muted/50 transition-colors"
            onClick={() => router.push('/clients')}
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total de Clientes
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{clientesAtivos}</div>
              <p className="text-xs text-muted-foreground">
                Ativos na base
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Receita Mensal (Recorrente)
              </CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(totalMensal)}</div>
              <p className="text-xs text-muted-foreground">
                Previsão mensal
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Receita Avulsa (Mês)
              </CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(recebimentosAvulsos)}</div>
              <p className="text-xs text-muted-foreground">
                Serviços extras
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Próximo Vencimento
              </CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{proximoVencimento}</div>
              <p className="text-xs text-muted-foreground">
                Data de corte
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Reports Access Card */}
        <Card className="bg-blue-50 border-blue-200 dark:bg-blue-950/20 dark:border-blue-900/50">
          <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-lg sm:text-xl font-semibold text-blue-900 dark:text-blue-400 flex items-center gap-2">
                <ClipboardList className="h-5 w-5 sm:h-6 sm:w-6 text-blue-700 dark:text-blue-300" />
                Relatórios do Dia
              </h3>
              <p className="text-sm sm:text-base text-blue-700 dark:text-blue-400/80">
                Acompanhe e aprove os relatórios de visita enviados pelos técnicos.
              </p>
            </div>
            <Button onClick={() => router.push('/reports')} className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white border-none">
              Acessar Relatórios
            </Button>
          </CardContent>
        </Card>

        {/* Product Requests Access Card */}
        <Card className="bg-orange-50 border-orange-200 dark:bg-orange-950/20 dark:border-orange-900/50">
          <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-lg sm:text-xl font-semibold text-orange-900 dark:text-orange-400 flex items-center gap-2">
                <Package className="h-5 w-5 sm:h-6 sm:w-6 text-orange-700 dark:text-orange-300" />
                Solicitações de Produtos
              </h3>
              <p className="text-sm sm:text-base text-orange-700 dark:text-orange-400/80">
                Gerencie as solicitações de produtos feitas pelos técnicos durante as visitas.
              </p>
            </div>
            <Button onClick={() => router.push('/product-requests')} className="w-full sm:w-auto bg-orange-600 hover:bg-orange-700 text-white border-none">
              Ver Solicitações
            </Button>
          </CardContent>
        </Card>

        {/* Daily Routes Widget */}
        <DailyRouteWidget />

        {/* Main Content Grid */}
        <div className="grid gap-4 grid-cols-1 lg:grid-cols-7">
          {/* Left Column: Charts & Team */}
          <div className="col-span-1 lg:col-span-4 space-y-4">
            <TeamList />
          </div>

          {/* Right Column: Notifications & Requests */}
          <div className="col-span-1 lg:col-span-3 space-y-4">
            <PaymentNotifications />
          </div>
        </div>
      </main>
    </div>
  );
}
