import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Wrench, Calendar, DollarSign, FileText } from 'lucide-react';
import { collection, query, where, orderBy, getDocs } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface RepairService {
  id: string;
  timestamp: any;
  tipoServico: string;
  descricaoServico?: string;
  valor?: number;
  pecasUtilizadas?: { nome: string; valor: number }[];
  equipamento?: string;
}

interface HydraulicRepairHistoryCardProps {
  clientId: string;
}

export function HydraulicRepairHistoryCard({ clientId }: HydraulicRepairHistoryCardProps) {
  const [repairs, setRepairs] = useState<RepairService[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRepairs = async () => {
      if (!clientId || !auth.currentUser) return;

      try {
        const q = query(
          collection(db, 'clientes-avulsos'),
          where('clientId', '==', clientId),
          where('userId', '==', auth.currentUser.uid),
          orderBy('timestamp', 'desc')
        );

        const snapshot = await getDocs(q);
        const services = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as RepairService[];

        // Filtrar apenas serviços técnicos/hidráulicos
        const technicalServices = services.filter(s => 
          s.tipoServico === 'Manutenção hidráulica' || 
          s.tipoServico === 'Troca de areia' ||
          s.tipoServico === 'Instalação de equipamentos' ||
          s.tipoServico === 'Outros'
        );

        setRepairs(technicalServices);
      } catch (error) {
        console.error("Erro ao buscar histórico de reparos:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchRepairs();
  }, [clientId]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Wrench className="h-5 w-5 text-blue-600" />
            Histórico de Reparo
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-500 dark:text-gray-400">Carregando histórico...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Wrench className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          Histórico de Reparo
        </CardTitle>
      </CardHeader>
      <CardContent>
        {repairs.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
            Nenhum registro de reparo encontrado.
          </p>
        ) : (
          <div className="space-y-4">
            {repairs.map((repair) => (
              <div key={repair.id} className="border rounded-lg p-4 bg-gray-50 dark:bg-gray-800/50 dark:border-gray-700">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900 dark:text-gray-100">
                      {repair.tipoServico}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-700 px-2 py-0.5 rounded border dark:border-gray-600">
                      {repair.timestamp ? format(repair.timestamp.toDate(), "dd 'de' MMMM, yyyy", { locale: ptBR }) : 'Data desconhecida'}
                    </span>
                  </div>
                  {repair.valor && (
                    <div className="flex items-center gap-1 text-green-600 dark:text-green-400 font-medium text-sm">
                      <DollarSign className="h-3 w-3" />
                      {repair.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </div>
                  )}
                </div>

                {repair.descricaoServico && (
                  <div className="flex gap-2 text-sm text-gray-600 dark:text-gray-300 mb-2">
                    <FileText className="h-4 w-4 mt-0.5 flex-shrink-0" />
                    <p>{repair.descricaoServico}</p>
                  </div>
                )}

                {repair.equipamento && (
                  <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                    <strong>Equipamento:</strong> {repair.equipamento}
                  </div>
                )}

                {repair.pecasUtilizadas && repair.pecasUtilizadas.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Peças Utilizadas:</p>
                    <ul className="space-y-1">
                      {repair.pecasUtilizadas.map((peca, idx) => (
                        <li key={idx} className="text-xs flex justify-between text-gray-600 dark:text-gray-400">
                          <span>• {peca.nome}</span>
                          <span>{peca.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
