'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Clock, ArrowLeft, Send } from "lucide-react";
import { Header } from "@/components/Header";

interface Report {
  id: string;
  client_id: string;
  worker_id: string;
  status: 'pending_review' | 'sent';
  visit_date: string;
  details: {
    ph?: number;
    chlorine?: number;
    notes?: string;
  };
  clients: {
    name: string;
    address: string;
  };
  profiles: {
    name: string;
  };
}

export default function ReportsPage() {
  const router = useRouter();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchReports = async () => {
    try {
      // In a real scenario, we would join with clients and profiles
      // For now, we'll simulate the data structure or fetch what we can
      const { data, error } = await supabase
        .from('service_visits')
        .select(`
          *,
          clients (name, address),
          profiles:worker_id (name)
        `)
        .order('visit_date', { ascending: false });

      if (error) throw error;
      setReports(data as any || []);
    } catch (error) {
      console.error('Erro ao buscar relatórios:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      const { error } = await supabase
        .from('service_visits')
        .update({ status: 'sent', updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;
      
      // Refresh list
      fetchReports();
    } catch (error) {
      console.error('Erro ao aprovar relatório:', error);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/50">
      <Header />
      <main className="flex-1 p-6 space-y-6 container mx-auto max-w-7xl">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push('/')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">Relatórios do Dia</h1>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            <p>Carregando relatórios...</p>
          ) : reports.length === 0 ? (
            <Card className="col-span-full p-8 text-center text-muted-foreground">
              Nenhum relatório encontrado para hoje.
            </Card>
          ) : (
            reports.map((report) => (
              <Card 
                key={report.id} 
                className={`border-l-4 ${
                  report.status === 'pending_review' ? 'border-l-yellow-500' : 'border-l-green-500'
                }`}
              >
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{report.clients?.name || 'Cliente Desconhecido'}</CardTitle>
                      <CardDescription>{report.clients?.address}</CardDescription>
                    </div>
                    <Badge variant={report.status === 'pending_review' ? "secondary" : "default"} className={
                      report.status === 'pending_review' ? "bg-yellow-100 text-yellow-800 hover:bg-yellow-100" : "bg-green-100 text-green-800 hover:bg-green-100"
                    }>
                      {report.status === 'pending_review' ? (
                        <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> Pendente</span>
                      ) : (
                        <span className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Enviado</span>
                      )}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="text-sm space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-slate-100 p-2 rounded">
                      <span className="text-xs text-muted-foreground block">pH</span>
                      <span className="font-medium">{report.details?.ph || '-'}</span>
                    </div>
                    <div className="bg-slate-100 p-2 rounded">
                      <span className="text-xs text-muted-foreground block">Cloro</span>
                      <span className="font-medium">{report.details?.chlorine || '-'}</span>
                    </div>
                  </div>
                  <div className="pt-2 border-t">
                    <span className="text-xs text-muted-foreground block">Técnico</span>
                    <span className="font-medium">{report.profiles?.name || 'Técnico'}</span>
                  </div>
                  {report.details?.notes && (
                    <div className="pt-2">
                      <span className="text-xs text-muted-foreground block">Observações</span>
                      <p className="text-muted-foreground italic">"{report.details.notes}"</p>
                    </div>
                  )}
                </CardContent>
                {report.status === 'pending_review' && (
                  <CardFooter>
                    <Button className="w-full" onClick={() => handleApprove(report.id)}>
                      <Send className="mr-2 h-4 w-4" /> Aprovar e Enviar
                    </Button>
                  </CardFooter>
                )}
              </Card>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
