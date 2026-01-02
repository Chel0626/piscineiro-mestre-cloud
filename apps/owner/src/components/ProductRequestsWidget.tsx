'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useProductRequests } from "@/hooks/useProductRequests";
import { Package, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ProductRequestsWidget() {
  const { requests, updateStatus, isLoading } = useProductRequests();

  const pendingRequests = requests.filter(r => r.status === 'pending');

  if (pendingRequests.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Package className="h-4 w-4" />
          Solicitações de Produtos ({pendingRequests.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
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
                {request.products.join(', ')}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
