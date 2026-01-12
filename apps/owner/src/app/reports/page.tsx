'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Clock, ArrowLeft, Send, Eye, MessageCircle, Filter } from "lucide-react";
import { Header } from "@/components/Header";
import { toast } from 'sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Report {
  id: string;
  client_id: string;
  worker_id: string;
  status: 'pending_review' | 'sent';
  visit_date: string;
  details: {
    ph?: number;
    chlorine?: number;
    alkalinity?: number;
    notes?: string;
    products_used?: string;
    water_condition?: string;
    checklist?: string;
    products_to_request?: string;
    description?: string;
    departure_time?: string;
    photo_url?: string;
  };
  clients: {
    name: string;
    address: string;
    phone: string;
    mobile: string;
  };
  profiles: {
    name: string;
  };
}

export default function ReportsPage() {
  const router = useRouter();
  const { tenant } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>('pending');

  const fetchReports = async () => {
    if (!tenant) return;
    
    try {
      // Buscar dados diretamente da tabela 'visits' com todos os campos necessários
      const { data, error } = await supabase
        .from('visits')
        .select(`
          id,
          date,
          water_condition,
          ph,
          chlorine,
          alkalinity,
          products_used,
          checklist,
          products_to_request,
          description,
          departure_time,
          photo_url,
          client_id,
          client_phone,
          notes,
          clients:client_id (name)
        `)
        .order('date', { ascending: false });

      if (error) throw error;

      // Mapear para o formato da interface
      const formattedReports = data?.map((item: any) => ({
        id: item.id,
        visit_date: item.date,
        status: 'sent' as 'sent',
        details: {
          water_condition: item.water_condition,
          ph: item.ph,
          chlorine: item.chlorine,
          alkalinity: item.alkalinity,
          products_used: item.products_used,
          checklist: item.checklist,
          products_to_request: item.products_to_request,
          description: item.description,
          departure_time: item.departure_time,
          photo_url: item.photo_url,
          notes: item.notes,
        },
        client_id: item.client_id,
        worker_id: '',
        clients: {
          name: item.clients?.name || 'Cliente',
          address: '',
          phone: item.client_phone,
          mobile: item.client_phone,
        },
        profiles: {
          name: '',
        },
      })) || [];

      setReports(formattedReports);
    } catch (error) {
      console.error('Erro ao buscar relatórios:', error);
      toast.error('Erro ao carregar relatórios');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const { error } = await supabase
        .from('visits')
        .update({ status: 'sent', updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;
      toast.success('Relatório aprovado!');
      fetchReports();
    } catch (error) {
      console.error('Erro ao aprovar relatório:', error);
      toast.error('Erro ao aprovar relatório');
    }
  };

  // Função para concluir sem WhatsApp
  const handleComplete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const { error } = await supabase
        .from('visits')
        .update({ status: 'completed', updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;
      toast.success('Relatório concluído!');
      fetchReports();
    } catch (error) {
      console.error('Erro ao concluir relatório:', error);
      toast.error('Erro ao concluir relatório');
    }
  };

  const handleSendWhatsApp = (report: Report, e: React.MouseEvent) => {
    e.stopPropagation();
    
    const phone = report.clients?.mobile || report.clients?.phone;
    if (!phone) {
      toast.error('Cliente não possui telefone cadastrado');
      return;
    }

    const cleanPhone = phone.replace(/\D/g, '');
    const formattedPhone = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;

    let message = `🏊 *Relatório de Manutenção*\n\n`;
    message += `👤 *Cliente:* ${report.clients?.name}\n`;
    message += `📅 *Data:* ${new Date(report.visit_date).toLocaleDateString('pt-BR')}\n\n`;
    message += `📊 *Análise:*\n`;
    if (report.details?.ph) message += `• pH: ${report.details.ph}\n`;
    if (report.details?.chlorine) message += `• Cloro: ${report.details.chlorine}\n`;
    if (report.details?.alkalinity) message += `• Alcalinidade: ${report.details.alkalinity}\n`;
    
    if (report.details?.notes) {
      message += `\n📝 *Obs:* ${report.details.notes}\n`;
    }
    
    message += `\n_Piscineiro App_`;

    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/${formattedPhone}?text=${encodedMessage}`, '_blank');
  };

  const openReportDetail = (id: string) => {
    router.push(`/reports/${id}`);
  };

  useEffect(() => {
    fetchReports();
  }, [tenant]);

  const pendingReports = reports.filter(r => r.status === 'pending_review');
  const sentReports = reports.filter(r => r.status === 'sent');

  const ReportCard = ({ report }: { report: Report }) => (
    <Card 
      className={`border-l-4 cursor-pointer hover:shadow-md transition-shadow ${
        report.status === 'pending_review' ? 'border-l-yellow-500' : 'border-l-green-500'
      }`}
      onClick={() => openReportDetail(report.id)}
    >
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-lg">{report.clients?.name || 'Cliente'}</CardTitle>
            <CardDescription className="text-xs">
              {report.clients?.address}
            </CardDescription>
          </div>
          <Badge 
            variant={report.status === 'pending_review' ? "secondary" : "default"} 
            className={
              report.status === 'pending_review' 
                ? "bg-yellow-100 text-yellow-800 hover:bg-yellow-100" 
                : "bg-green-100 text-green-800 hover:bg-green-100"
            }
          >
            {report.status === 'pending_review' ? (
              <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> Pendente</span>
            ) : (
              <span className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Enviado</span>
            )}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="text-sm space-y-2">
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-blue-50 p-2 rounded text-center">
            <span className="text-xs text-muted-foreground block">pH</span>
            <span className="font-bold text-blue-700">{report.details?.ph || '-'}</span>
          </div>
          <div className="bg-cyan-50 p-2 rounded text-center">
            <span className="text-xs text-muted-foreground block">Cloro</span>
            <span className="font-bold text-cyan-700">{report.details?.chlorine || '-'}</span>
          </div>
          <div className="bg-purple-50 p-2 rounded text-center">
            <span className="text-xs text-muted-foreground block">Alcalinidade</span>
            <span className="font-bold text-purple-700">{report.details?.alkalinity || '-'}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 mt-2">
          <div>
            <span className="text-xs text-muted-foreground block">Condição da água</span>
            <span className="font-medium">{report.details?.water_condition || '-'}</span>
          </div>
          <div>
            <span className="text-xs text-muted-foreground block">Saída</span>
            <span className="font-medium">{report.details?.departure_time || '-'}</span>
          </div>
        </div>
        {report.details?.checklist && (
          <div className="mt-2">
            <span className="text-xs text-muted-foreground block">🔄 Processos Realizados</span>
            <span className="whitespace-pre-line">{report.details.checklist}</span>
          </div>
        )}
        {report.details?.products_used && (
          <div className="mt-2">
            <span className="text-xs text-muted-foreground block">🧪 Produtos Utilizados</span>
            <span className="whitespace-pre-line">{report.details.products_used}</span>
          </div>
        )}
        {report.details?.products_to_request && (
          <div className="mt-2">
            <span className="text-xs text-muted-foreground block">📦 Solicitação de Produtos</span>
            <span className="whitespace-pre-line">{report.details.products_to_request}</span>
          </div>
        )}
        {report.details?.description && (
          <div className="mt-2">
            <span className="text-xs text-muted-foreground block">📝 Observações</span>
            <span className="whitespace-pre-line">{report.details.description}</span>
          </div>
        )}
        <div className="pt-2 border-t flex justify-between items-center mt-2">
          <div>
            <span className="text-xs text-muted-foreground">Técnico: </span>
            <span className="text-xs font-medium">{report.profiles?.name || 'Técnico'}</span>
          </div>
          <span className="text-xs text-muted-foreground">
            {new Date(report.visit_date).toLocaleDateString('pt-BR')}
          </span>
        </div>
      </CardContent>
      <CardFooter className="flex gap-2 pt-0">
        <Button 
          variant="outline" 
          size="sm" 
          className="flex-1"
          onClick={(e) => {
            e.stopPropagation();
            openReportDetail(report.id);
          }}
        >
          <Eye className="mr-1 h-3 w-3" /> Ver Detalhes
        </Button>
        {report.status === 'pending_review' ? (
          <>
            <Button 
              size="sm" 
              className="flex-1 bg-blue-600 hover:bg-blue-700"
              onClick={(e) => handleApprove(report.id, e)}
            >
              <CheckCircle2 className="mr-1 h-3 w-3" /> Aprovar & Enviar WhatsApp
            </Button>
            <Button 
              size="sm" 
              className="flex-1 bg-gray-600 hover:bg-gray-700 text-white"
              onClick={(e) => handleComplete(report.id, e)}
            >
              <CheckCircle2 className="mr-1 h-3 w-3" /> Concluir
            </Button>
          </>
        ) : (
          <Button 
            variant="outline" 
            size="sm" 
            className="flex-1 border-green-600 text-green-600 hover:bg-green-50"
            onClick={(e) => handleSendWhatsApp(report, e)}
          >
            <MessageCircle className="mr-1 h-3 w-3" /> WhatsApp
          </Button>
        )}
      </CardFooter>
    </Card>
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/50">
      <Header />
      <main className="flex-1 p-4 sm:p-6 space-y-6 container mx-auto max-w-7xl">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push('/')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Relatórios de Visitas</h1>
            <p className="text-sm text-muted-foreground">
              {pendingReports.length} pendente(s) • {sentReports.length} enviado(s)
            </p>
          </div>
        </div>

        <Tabs defaultValue="pending" className="w-full" onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="pending" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Pendentes ({pendingReports.length})
            </TabsTrigger>
            <TabsTrigger value="sent" className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Enviados ({sentReports.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {loading ? (
                <p className="col-span-full text-center py-8">Carregando relatórios...</p>
              ) : pendingReports.length === 0 ? (
                <Card className="col-span-full p-8 text-center text-muted-foreground">
                  <CheckCircle2 className="h-12 w-12 mx-auto mb-4 text-green-500" />
                  <p>Nenhum relatório pendente de aprovação!</p>
                </Card>
              ) : (
                pendingReports.map((report) => (
                  <ReportCard key={report.id} report={report} />
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="sent">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {loading ? (
                <p className="col-span-full text-center py-8">Carregando relatórios...</p>
              ) : sentReports.length === 0 ? (
                <Card className="col-span-full p-8 text-center text-muted-foreground">
                  <Clock className="h-12 w-12 mx-auto mb-4 text-yellow-500" />
                  <p>Nenhum relatório enviado ainda.</p>
                </Card>
              ) : (
                sentReports.map((report) => (
                  <ReportCard key={report.id} report={report} />
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
