'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3, Users, DollarSign, Calendar } from "lucide-react";
import { RevenueChart } from "@/components/RevenueChart";
import { TeamList } from "@/components/TeamList";
import { useBilling } from "@/hooks/useBilling";
import { PaymentNotifications } from "@/components/PaymentNotifications";
import { ProductRequestsWidget } from "@/components/ProductRequestsWidget";
import { Header } from "@/components/Header";

export default function DashboardPage() {
  const { 
    totalMensal, 
    totalAnual, 
    clientesAtivos, 
    proximoVencimento,
    recebimentosPendentes,
    recebimentosAvulsos
  } = useBilling();

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 p-6 space-y-6">
        {/* KPI Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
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

        {/* Main Content Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          {/* Left Column: Charts & Team */}
          <div className="col-span-4 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Visão Geral Financeira</CardTitle>
              </CardHeader>
              <CardContent className="pl-2">
                <RevenueChart />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Equipe</CardTitle>
              </CardHeader>
              <CardContent>
                <TeamList />
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Notifications & Actions */}
          <div className="col-span-3 space-y-4">
            <PaymentNotifications />
            <ProductRequestsWidget />
            
            {/* Fallback if no notifications */}
            <Card>
              <CardHeader>
                <CardTitle>Atalhos Rápidos</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-4 bg-slate-100 rounded text-center text-sm font-medium cursor-pointer hover:bg-slate-200">
                    Novo Cliente
                  </div>
                  <div className="p-4 bg-slate-100 rounded text-center text-sm font-medium cursor-pointer hover:bg-slate-200">
                    Novo Serviço
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
