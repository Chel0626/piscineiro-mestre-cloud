'use client';

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Trash2, Calendar, Wrench, DollarSign, FileText, AlertCircle, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { deleteDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { toast } from 'sonner';
import { useState } from 'react';

interface ServiceData {
  id: string;
  nome: string;
  endereco?: string;
  telefone?: string;
  tipoServico: string;
  valor: number;
  descricaoServico?: string;
  timestamp?: any;
  equipamento?: string;
  cargaUtilizada?: string;
  problemaIdentificado?: string;
  solucaoAplicada?: string;
  pecasUtilizadas?: { nome: string; valor: number }[];
  status?: string;
}

interface ClienteAvulsoHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  clientName: string;
  services: ServiceData[];
  onServiceDeleted: (serviceId: string) => void;
}

export function ClienteAvulsoHistoryModal({ 
  isOpen, 
  onClose, 
  clientName, 
  services,
  onServiceDeleted 
}: ClienteAvulsoHistoryModalProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (serviceId: string) => {
    if (!confirm('Tem certeza que deseja excluir este registro de serviço?')) return;

    setDeletingId(serviceId);
    try {
      await deleteDoc(doc(db, 'clientes-avulsos', serviceId));
      toast.success('Serviço excluído com sucesso!');
      onServiceDeleted(serviceId);
    } catch (error) {
      console.error("Erro ao excluir serviço:", error);
      toast.error('Erro ao excluir serviço.');
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'Data desconhecida';
    
    let date: Date;
    if (timestamp.toDate) {
      date = timestamp.toDate();
    } else if (typeof timestamp === 'string') {
      date = new Date(timestamp);
    } else if (timestamp.seconds) {
      date = new Date(timestamp.seconds * 1000);
    } else {
      return 'Data inválida';
    }

    return format(date, "dd 'de' MMMM 'de' yyyy", { locale: ptBR });
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  // Ordenar serviços do mais recente para o mais antigo
  const sortedServices = [...services].sort((a, b) => {
    const dateA = a.timestamp?.seconds || 0;
    const dateB = b.timestamp?.seconds || 0;
    return dateB - dateA;
  });

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Histórico de Serviços - {clientName}</DialogTitle>
          <DialogDescription>
            Lista de todos os serviços avulsos realizados para este cliente.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          {sortedServices.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              Nenhum serviço encontrado.
            </div>
          ) : (
            sortedServices.map((service) => (
              <Card key={service.id} className="relative overflow-hidden border-l-4 border-l-blue-500">
                <CardHeader className="pb-2 bg-gray-50 dark:bg-gray-800/50">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-base font-bold flex items-center gap-2">
                        <Wrench className="h-4 w-4 text-blue-500" />
                        {service.tipoServico || 'Serviço Avulso'}
                      </CardTitle>
                      <div className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                        <Calendar className="h-3 w-3" />
                        {formatDate(service.timestamp)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-green-600 dark:text-green-400">
                        {formatCurrency(service.valor || 0)}
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 mt-1"
                        onClick={() => handleDelete(service.id)}
                        disabled={deletingId === service.id}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-4 space-y-3 text-sm">
                  {service.descricaoServico && (
                    <div className="flex gap-2">
                      <FileText className="h-4 w-4 text-gray-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold text-gray-700 dark:text-gray-300">Descrição: </span>
                        <span className="text-gray-600 dark:text-gray-400">{service.descricaoServico}</span>
                      </div>
                    </div>
                  )}

                  {(service.problemaIdentificado || service.solucaoAplicada) && (
                    <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-md space-y-2">
                      {service.problemaIdentificado && (
                        <div className="flex gap-2">
                          <AlertCircle className="h-4 w-4 text-orange-500 flex-shrink-0 mt-0.5" />
                          <div>
                            <span className="font-semibold text-gray-700 dark:text-gray-300">Problema: </span>
                            <span className="text-gray-600 dark:text-gray-400">{service.problemaIdentificado}</span>
                          </div>
                        </div>
                      )}
                      {service.solucaoAplicada && (
                        <div className="flex gap-2">
                          <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" />
                          <div>
                            <span className="font-semibold text-gray-700 dark:text-gray-300">Solução: </span>
                            <span className="text-gray-600 dark:text-gray-400">{service.solucaoAplicada}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {service.pecasUtilizadas && service.pecasUtilizadas.length > 0 && (
                    <div className="border-t pt-2 mt-2">
                      <span className="font-semibold text-gray-700 dark:text-gray-300 block mb-1">Peças/Materiais:</span>
                      <ul className="list-disc list-inside text-gray-600 dark:text-gray-400 pl-1">
                        {service.pecasUtilizadas.map((peca, idx) => (
                          <li key={idx} className="flex justify-between text-xs sm:text-sm">
                            <span>{peca.nome}</span>
                            <span>{formatCurrency(peca.valor)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {service.equipamento && (
                    <div className="text-xs text-gray-500 mt-2">
                      <span className="font-medium">Equipamento:</span> {service.equipamento}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
