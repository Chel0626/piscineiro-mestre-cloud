import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useProductRequests } from "@/hooks/useProductRequests";
import { useVisitProductRequests } from "@/hooks/useVisitProductRequests";
import { useState, useEffect } from "react";
import { Package, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ProductRequestsWidget() {
  const { requests, updateStatus, isLoading } = useProductRequests();
  const { requests: visitRequests, isLoading: isLoadingVisits } = useVisitProductRequests();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && requests.length === 0) {
      setError('Nenhuma solicitação estruturada encontrada. Isso pode indicar um problema de permissão (RLS) ou que não há dados na tabela product_requests para este tenant.');
    } else {
      setError(null);
    }
  }, [isLoading, requests]);

  const pendingRequests = requests.filter(r => r.status === 'pending');
  const visitProductRequests = visitRequests.filter(r => r.productsToRequest && r.productsToRequest.trim().length > 0);

  if (pendingRequests.length === 0 && visitProductRequests.length === 0 && !error) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2 m-0 p-0">
          <Package className="h-4 w-4" />
          Solicitações de Produtos ({pendingRequests.length + visitProductRequests.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded border border-red-300">
            {error}
          </div>
        )}
        <div className="space-y-4">
          {pendingRequests.map(request => (
            <div key={request.id} className="flex flex-col gap-2 border-b pb-3 last:border-0 last:pb-0">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium">{request.clientName}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(request.requestDate).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button 
                    size="icon" 
                    variant="outline" 
                    className="h-6 w-6 text-green-600 hover:text-green-700 hover:bg-green-50"
                    onClick={() => updateStatus(request.id, 'approved')}
                    disabled={isLoading}
                  >
                    <Check className="h-3 w-3" />
                  </Button>
                  <Button 
                    size="icon" 
                    variant="outline" 
                    className="h-6 w-6 text-red-600 hover:text-red-700 hover:bg-red-50"
                    onClick={() => updateStatus(request.id, 'rejected')}
                    disabled={isLoading}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              </div>
              <div className="text-xs bg-slate-100 p-2 rounded">
                {Array.isArray(request.products) 
                  ? request.products.map((p: any) => typeof p === 'object' ? `${p.name} (${p.quantity})` : p).join(', ') 
                  : ''}
              </div>
            </div>
          ))}
          {visitProductRequests.map(request => (
            <div key={request.id} className="flex flex-col gap-2 border-b pb-3 last:border-0 last:pb-0">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium">{request.clientName}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(request.requestDate).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="text-xs bg-yellow-50 p-2 rounded">
                {request.productsToRequest}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
