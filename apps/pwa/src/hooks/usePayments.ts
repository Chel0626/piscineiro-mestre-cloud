'use client';

import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { ClientWithPayment } from '@/lib/validators/clientSchema';

export function usePayments() {
  const markAsPaid = async (clientId: string) => {
    try {
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      
      const { error } = await supabase
        .from('clients')
        .update({
          last_payment_date: today,
          payment_status: 'paid'
        })
        .eq('id', clientId);
      
      if (error) throw error;
      
      toast.success('Pagamento marcado como realizado!');
    } catch (error) {
      console.error('Erro ao marcar pagamento:', error);
      toast.error('Erro ao marcar pagamento');
    }
  };

  const markAsOverdue = async (clientId: string) => {
    try {
      const { error } = await supabase
        .from('clients')
        .update({
          payment_status: 'overdue'
        })
        .eq('id', clientId);
      
      if (error) throw error;
      
      toast.success('Cliente marcado como inadimplente');
    } catch (error) {
      console.error('Erro ao marcar como vencido:', error);
      toast.error('Erro ao atualizar status');
    }
  };

  const getPaymentStatus = (client: ClientWithPayment): 'paid' | 'due_today' | 'overdue' | 'pending' => {
    const today = new Date();
    const currentDay = today.getDate();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    // Verifica se o cliente já pagou neste mês/ano corrente
    const paidThisMonth = (() => {
      if (!client.lastPaymentDate) return false;
      const lastPayment = new Date(client.lastPaymentDate + 'T00:00:00');
      return lastPayment.getMonth() === currentMonth && lastPayment.getFullYear() === currentYear;
    })();

    // Se tem status manual definido como pago e o pagamento foi neste mês
    if (client.paymentStatus === 'paid' && paidThisMonth) {
      return 'paid';
    }

    // Se já há pagamento registrado neste mês, considera pago
    if (paidThisMonth) {
      return 'paid';
    }

    // Se está marcado como vencido manualmente
    if (client.paymentStatus === 'overdue') {
      return 'overdue';
    }

    // Verifica vencimento automático pelo dia de vencimento (paymentDueDate, 1-31)
    const dueDay = client.paymentDueDate ?? 10; // Default coerente com mapClientFromDB

    if (currentDay === dueDay) {
      return 'due_today';
    }

    if (currentDay > dueDay) {
      return 'overdue';
    }

    return 'pending';
  };

  return { markAsPaid, markAsOverdue, getPaymentStatus };
}
