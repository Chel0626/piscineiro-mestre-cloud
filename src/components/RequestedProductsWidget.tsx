'use client';

import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, orderBy, doc, updateDoc } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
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
  const [user] = useAuthState(auth);
  const [requests, setRequests] = useState<ProductRequest[]>([]);
  const [isOpen, setIsOpen] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'product_requests'),
      where('userId', '==', user.uid),
      where('status', '==', 'pending')
      // Removido orderBy para evitar erro de índice composto/permissão
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ProductRequest[];
      
      // Ordenação no cliente
      data.sort((a, b) => {
        const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(0);
        const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(0);
        return dateB.getTime() - dateA.getTime();
      });

      setRequests(data);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleMarkAsDone = async (requestId: string) => {
    try {
      await updateDoc(doc(db, 'product_requests', requestId), {
        status: 'completed'
      });
      toast.success('Solicitação marcada como concluída!');
    } catch (error) {
      console.error('Erro ao concluir solicitação:', error);
      toast.error('Erro ao atualizar solicitação.');
    }
  };

  if (loading) return null; // Don't show anything while loading to avoid flicker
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