'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useClients } from "@/hooks/useClients";
import { usePayments } from "@/hooks/usePayments";
import { AlertCircle, Clock } from "lucide-react";

export function PaymentNotifications() {
  const { clients } = useClients();
  const { getPaymentStatus } = usePayments();

  const overdueClients = clients.filter(client => (client as any).active && getPaymentStatus(client) === 'overdue');
  const pendingClients = clients.filter(client => (client as any).active && getPaymentStatus(client) === 'pending');

  if (overdueClients.length === 0 && pendingClients.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      {overdueClients.length > 0 && (
        <Card className="border-red-200 bg-red-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-red-800 flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              Pagamentos Vencidos ({overdueClients.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {overdueClients.slice(0, 5).map(client => (
                <li key={client.id} className="text-sm text-red-700 flex justify-between">
                  <span>{client.name}</span>
                  <span className="font-semibold">Dia {client.paymentDueDate}</span>
                </li>
              ))}
              {overdueClients.length > 5 && (
                <li className="text-xs text-red-600 pt-1">
                  + {overdueClients.length - 5} outros
                </li>
              )}
            </ul>
          </CardContent>
        </Card>
      )}

      {pendingClients.length > 0 && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-yellow-800 flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Pagamentos Pendentes ({pendingClients.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {pendingClients.slice(0, 5).map(client => (
                <li key={client.id} className="text-sm text-yellow-700 flex justify-between">
                  <span>{client.name}</span>
                  <span className="font-semibold">Dia {client.paymentDueDate}</span>
                </li>
              ))}
              {pendingClients.length > 5 && (
                <li className="text-xs text-yellow-600 pt-1">
                  + {pendingClients.length - 5} outros
                </li>
              )}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
