'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ShoppingCart, ChevronDown, ChevronUp, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

interface RequestItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
}

interface ProductRequest {
  id: string;
  clientId: string;
  clientName: string;
  clientAddress: string;
  items: RequestItem[];
  status: 'pending' | 'completed';
  createdAt: any;
}

export function RequestedProductsWidget() {
  const { user, tenant } = useAuth();
  const [requests, setRequests] = useState<ProductRequest[]>([]);
  const [isOpen, setIsOpen] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !tenant) return;

    const fetchRequests = async () => {
        const { data, error } = await supabase
            .from('product_requests')
            .select('*')
            .eq('tenant_id', tenant.id)
            .eq('status', 'pending')
            .order('created_at', { ascending: false });
        
        if (data) {
            setRequests(data.map(d => ({
                id: d.id,
                clientId: d.client_id,
                clientName: d.client_name,
                clientAddress: d.client_address,
                items: d.items,
                status: d.status,
                createdAt: d.created_at
            })));
        }
        setLoading(false);
    };

    fetchRequests();

    const subscription = supabase
        .channel('product_requests_widget')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'product_requests', filter: `tenant_id=eq.${tenant.id}` }, () => {
            fetchRequests();
        })
        .subscribe();

    return () => {
        subscription.unsubscribe();
    };
  }, [user, tenant]);

  const handleMarkAsDone = async (requestId: string) => {
    try {
      await supabase
        .from('product_requests')
        .update({ status: 'completed' })
        .eq('id', requestId);
        
      toast.success('Solicitação marcada como concluída!');
    } catch (error) {
      console.error('Erro ao concluir solicitação:', error);
      toast.error('Erro ao atualizar solicitação.');
    }
  };

  if (loading) return null;
  if (requests.length === 0) return null;

  return (
    <Card className="mb-6 border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-900/10">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between cursor-pointer" onClick={() => setIsOpen(!isOpen)}>
          <CardTitle className="text-lg flex items-center gap-2 text-orange-700 dark:text-orange-300">
            <ShoppingCart className="h-5 w-5" />
            Produtos Solicitados ({requests.length})
          </CardTitle>
          <Button variant="ghost" size="sm">
            {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
        </div>
      </CardHeader>
      {isOpen && (
        <CardContent className="space-y-4">
          {requests.map(request => (
            <div key={request.id} className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-orange-100 dark:border-orange-900/50">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-gray-100">{request.clientName}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{request.clientAddress}</p>
                </div>
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="text-green-600 hover:text-green-700 hover:bg-green-50 border-green-200"
                  onClick={() => handleMarkAsDone(request.id)}
                >
                  <CheckCircle className="h-4 w-4 mr-1" /> Concluir
                </Button>
              </div>
              <div className="space-y-1">
                {request.items.map((item, idx) => (
                  <div key={idx} className="text-sm flex justify-between border-b border-dashed border-gray-100 last:border-0 py-1">
                    <span>{item.name}</span>
                    <span className="font-mono font-bold text-orange-600">{item.quantity} unidade{item.quantity > 1 ? 's' : ''}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      )}
    </Card>
  );
}