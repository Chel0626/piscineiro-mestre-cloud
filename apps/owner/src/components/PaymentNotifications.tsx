'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useClients } from "@/hooks/useClients";
import { usePayments } from "@/hooks/usePayments";
import { AlertCircle, Clock, CheckCircle, MessageCircle, DollarSign, User, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useState } from "react";


export function PaymentNotifications() {
  const { clients, refreshClients } = useClients();
  const { getPaymentStatus, markAsPaid } = usePayments();
  const [isOverdueOpen, setIsOverdueOpen] = useState(false);
  const [isDueTodayOpen, setIsDueTodayOpen] = useState(false);
  const router = useRouter();

  const overdueClients = clients.filter(client => (client as any).active && getPaymentStatus(client) === 'overdue');
  const dueTodayClients = clients.filter(client => (client as any).active && getPaymentStatus(client) === 'due_today');

  if (overdueClients.length === 0 && dueTodayClients.length === 0) {
    return null;
  }

  const handleMarkAsPaid = async (clientId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await markAsPaid(clientId);
      await refreshClients?.();
      toast.success("Pagamento marcado como concluído!");
    } catch (error) {
      toast.error("Erro ao marcar pagamento.");
    }
  };

  const handleSendWhatsApp = (client: any, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (!client.phone) {
      toast.error('Cliente não possui telefone cadastrado.');
      return;
    }

    const message = `Olá, ${client.name}, tudo bem?\nNosso mês venceu. Obrigado!`;
    const whatsappUrl = `https://wa.me/55${client.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
    
    window.open(whatsappUrl, '_blank');
    toast.success('WhatsApp aberto com a mensagem de cobrança!');
  };

  return (
    <div className="space-y-4">
      {/* Pagamentos Vencidos */}
      {overdueClients.length > 0 && (
        <Card className="border-red-200 bg-red-50 dark:bg-red-950/20 dark:border-red-900/50">
          <CardHeader 
            className="pb-2 cursor-pointer hover:bg-red-100/50 dark:hover:bg-red-900/10 transition-colors"
            onClick={() => setIsOverdueOpen(!isOverdueOpen)}
          >
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-red-800 dark:text-red-400 flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                Pagamentos Vencidos ({overdueClients.length})
              </CardTitle>
              {isOverdueOpen ? (
                <ChevronUp className="h-4 w-4 text-red-600" />
              ) : (
                <ChevronDown className="h-4 w-4 text-red-600" />
              )}
            </div>
          </CardHeader>
          {isOverdueOpen && (
            <CardContent>
              <ul className="space-y-3">
                {overdueClients.map(client => (
                  <li 
                    key={client.id} 
                    className="flex flex-col gap-3 p-3 bg-card border border-red-200 dark:border-red-900/50 rounded-lg hover:bg-red-50/50 dark:hover:bg-red-900/10 transition-colors"
                  >
                    <div 
                      className="flex items-center gap-3 cursor-pointer"
                      onClick={() => router.push(`/clients/${client.id}`)}
                    >
                      <User className="h-5 w-5 text-red-500 flex-shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-900 dark:text-slate-100 truncate">{client.name}</p>
                        <p className="text-xs text-red-600 dark:text-red-400 font-semibold italic">
                          Venceu dia {client.paymentDueDate}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 text-red-600 font-black">
                        <DollarSign className="h-4 w-4" />
                        <span>{client.serviceValue?.toFixed(2)}</span>
                      </div>
                    </div>
                    
                    <div className="flex gap-2 w-full">
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-green-600 border-green-600 hover:bg-green-50 flex-1 h-8 z-10"
                        onClick={(e) => handleMarkAsPaid(client.id, e)}
                      >
                        <CheckCircle className="h-3 w-3 mr-1" />
                        <span className="text-xs">Concluir</span>
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        className="text-blue-600 border-blue-600 hover:bg-blue-50 flex-1 h-8 z-10"
                        onClick={(e) => handleSendWhatsApp(client, e)}
                        disabled={!client.phone}
                      >
                        <MessageCircle className="h-3 w-3 mr-1" />
                        <span className="text-xs">Cobrar</span>
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          )}
        </Card>
      )}

      {/* Vencimentos de Hoje */}
      {dueTodayClients.length > 0 && (
        <Card className="border-orange-200 bg-orange-50 dark:bg-orange-950/20 dark:border-orange-900/50">
          <CardHeader 
            className="pb-2 cursor-pointer hover:bg-orange-100/50 dark:hover:bg-orange-900/10 transition-colors"
            onClick={() => setIsDueTodayOpen(!isDueTodayOpen)}
          >
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-orange-800 dark:text-orange-400 flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Vencimentos de Hoje ({dueTodayClients.length})
              </CardTitle>
              {isDueTodayOpen ? (
                <ChevronUp className="h-4 w-4 text-orange-600" />
              ) : (
                <ChevronDown className="h-4 w-4 text-orange-600" />
              )}
            </div>
          </CardHeader>
          {isDueTodayOpen && (
            <CardContent>
              <ul className="space-y-3">
                {dueTodayClients.map(client => (
                  <li 
                    key={client.id} 
                    className="flex flex-col gap-3 p-3 bg-card border border-orange-200 dark:border-orange-900/50 rounded-lg hover:bg-orange-50/50 dark:hover:bg-orange-900/10 transition-colors"
                  >
                    <div 
                      className="flex items-center gap-3 cursor-pointer"
                      onClick={() => router.push(`/clients/${client.id}`)}
                    >
                      <User className="h-5 w-5 text-orange-500 flex-shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-900 dark:text-slate-100 truncate">{client.name}</p>
                        <p className="text-xs text-orange-600 dark:text-orange-400 font-semibold italic">
                          Vence hoje
                        </p>
                      </div>
                      <div className="flex items-center gap-1 text-orange-600 font-black">
                        <DollarSign className="h-4 w-4" />
                        <span>{client.serviceValue?.toFixed(2)}</span>
                      </div>
                    </div>
                    
                    <div className="flex gap-2 w-full">
                      <Button
                        size="sm"
                        variant="outline"
                      className="text-green-600 border-green-600 hover:bg-green-50 flex-1 h-8 z-10"
                      onClick={(e) => handleMarkAsPaid(client.id, e)}
                    >
                      <CheckCircle className="h-3 w-3 mr-1" />
                      <span className="text-xs">Concluir</span>
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      className="text-blue-600 border-blue-600 hover:bg-blue-50 flex-1 h-8"
                      onClick={(e) => handleSendWhatsApp(client, e)}
                      disabled={!client.phone}
                    >
                      <MessageCircle className="h-3 w-3 mr-1" />
                      <span className="text-xs">Cobrar</span>
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
          )}
        </Card>
      )}
    </div>
  );
}
