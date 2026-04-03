'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Clock, MessageSquare, User, ExternalLink } from "lucide-react";
import { toast } from 'sonner';

export default function ReportsPage() {
  const { user, profile, tenant } = useAuth();
  const [loading, setLoading] = useState(true);
  const [clientsReports, setClientsReports] = useState<any[]>([]);

  useEffect(() => {
    async function fetchLatestReports() {
      if (!tenant?.id) return;
      
      try {
        // 1. Buscar todos os clientes do tenant
        const { data: clients, error: clientsError } = await supabase
          .from('clients')
          .select('id, name, phone')
          .eq('tenant_id', tenant.id)
          .order('name');

        if (clientsError) throw clientsError;

        // 2. Para cada cliente, buscar os últimos 4 relatórios
        const allReportsPromise = clients.map(async (client) => {
          const { data: reports, error: reportsError } = await supabase
            .from('visits')
            .select('*')
            .eq('client_id', client.id)
            .order('date', { ascending: false })
            .limit(4);

          if (reportsError) return { client_id: client.id, client_name: client.name, client_phone: client.phone, reports: [] };
          return { client_id: client.id, client_name: client.name, client_phone: client.phone, reports: reports || [] };
        });

        const results = await Promise.all(allReportsPromise);
        setClientsReports(results.filter(c => c.reports.length > 0));
      } catch (error) {
        console.error('Erro ao buscar relatórios:', error);
        toast.error('Erro ao carregar relatórios');
      } finally {
        setLoading(false);
      }
    }

    fetchLatestReports();
  }, [tenant]);

  const handleSendWhatsApp = async (report: any, clientName: string, clientPhone: string) => {
    try {
      let targetPhone = '';
      let isToOwner = false;

      // Se for worker, buscar telefone do tenant (proprietário)
      if (profile?.role === 'worker') {
        const { data: tenantData } = await supabase
          .from('tenants')
          .select('phone')
          .eq('id', tenant.id)
          .single();
        
        targetPhone = tenantData?.phone || '';
        isToOwner = true;
      } else {
        // Se for owner ou solo, o destino é o cliente
        targetPhone = clientPhone || '';
      }

      if (!targetPhone) {
        toast.error(isToOwner ? 'Telefone da empresa não configurado' : 'Telefone do cliente não cadastrado');
        return;
      }

      const cleanPhone = targetPhone.replace(/\D/g, '');
      const formattedPhone = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
      
      const reportDate = new Date(report.date).toLocaleDateString('pt-BR');
      
      let message = `🏊 *Relatório de Visita - ${clientName}*\n`;
      message += `📅 Data: ${reportDate}\n`;
      if (report.departure_time) message += `⏰ Saída: ${report.departure_time}\n`;
      
      message += `\n💧 *Parâmetros:*\n`;
      if (report.ph) message += `• pH: ${report.ph}\n`;
      if (report.chlorine) message += `• Cloro: ${report.chlorine} ppm\n`;
      if (report.alkalinity) message += `• Alcalinidade: ${report.alkalinity} ppm\n`;
      
      if (report.checklist) message += `\n🔄 *Serviços:*\n${report.checklist}\n`;
      if (report.products_used) message += `\n🧪 *Produtos:*\n${report.products_used}\n`;
      if (report.notes) message += `\n📝 *Obs:* ${report.notes}\n`;
      if (report.photo_url) message += `\n📸 *Foto:* ${report.photo_url}\n`;
      
      message += `\n✅ Visita concluída!`;
      
      const whatsappUrl = `https://api.whatsapp.com/send?phone=${formattedPhone}&text=${encodeURIComponent(message)}`;
      window.open(whatsappUrl, '_blank');
    } catch (error) {
      toast.error('Erro ao preparar mensagem');
    }
  };

  return (
    <div className="p-4 pb-20 space-y-6 max-w-lg mx-auto">
      <header>
        <h1 className="text-2xl font-bold">Relatórios Recentes</h1>
        <p className="text-sm text-muted-foreground">Clique na data para enviar via WhatsApp</p>
      </header>

      {loading ? (
        <div className="flex justify-center py-20">
          <Clock className="animate-spin h-8 w-8 text-muted-foreground" />
        </div>
      ) : clientsReports.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground">
          <p>Nenhum relatório encontrado.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {clientsReports.map((client) => (
            <Card key={client.client_id} className="overflow-hidden shadow-sm border-l-4 border-l-blue-500">
              <CardHeader className="p-4 pb-2 bg-muted/20">
                <CardTitle className="text-sm flex items-center gap-2">
                  <User className="h-4 w-4 text-blue-500" />
                  {client.client_name}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-1">
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {client.reports.map((report: any) => (
                    <Button
                      key={report.id}
                      variant="outline"
                      size="sm"
                      className="h-10 text-[11px] justify-between font-medium border-blue-100 bg-blue-50/50 hover:bg-blue-100 hover:text-blue-700 transition-colors"
                      onClick={() => handleSendWhatsApp(report, client.client_name, client.client_phone)}
                    >
                      {new Date(report.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' })}
                      <MessageSquare className="h-3 w-3 text-green-600" />
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
