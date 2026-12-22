'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ShoppingCart, Search } from 'lucide-react';
import { useClients } from '@/hooks/useClients';

interface SolicitarProdutosClienteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate?: () => void;
}

export function SolicitarProdutosClienteModal({ isOpen, onClose, onNavigate }: SolicitarProdutosClienteModalProps) {
  const router = useRouter();
  const { clients } = useClients();
  const [search, setSearch] = useState('');

  const filteredClients = clients.filter((client) =>
    client.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  const handleSelectClient = (clientId: string) => {
    router.push('/dashboard/solicitar-produtos/' + clientId);
    onNavigate?.();
    onClose();
    setSearch('');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            Solicitar Produtos
          </DialogTitle>
          <DialogDescription>
            Selecione um cliente da sua carteira para iniciar a solicitação de produtos.
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente pelo nome"
            className="pl-9"
            autoFocus
          />
        </div>

        <div className="flex-1 overflow-y-auto space-y-1 py-1">
          {filteredClients.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              Nenhum cliente encontrado.
            </p>
          ) : (
            filteredClients.map((client) => (
              <button
                key={client.id}
                type="button"
                onClick={() => handleSelectClient(client.id)}
                className="w-full text-left px-3 py-2 rounded-md hover:bg-accent hover:text-accent-foreground transition-colors"
              >
                {client.name}
              </button>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
