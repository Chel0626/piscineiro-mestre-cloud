'use client';

import { useState } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { IMaskInput } from 'react-imask';
import { User, Wrench, DollarSign, FileText, CheckCircle, MessageCircle, Calendar } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface ClienteAvulsoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ClienteAvulsoData {
  nome: string;
  endereco: string;
  telefone: string;
  tipoServico: string;
  valor: number;
  descricaoServico?: string;
}

const tiposServico = [
  'Limpeza de piscina',
  'Troca de areia',
  'Manutenção hidráulica',
  'Outros'
];

export function ClienteAvulsoModal({ isOpen, onClose }: ClienteAvulsoModalProps) {
  const { user } = useAuth();
  const [serviceMode, setServiceMode] = useState<'execute' | 'schedule'>('execute');
  const [scheduledDate, setScheduledDate] = useState('');
  
  const [clienteData, setClienteData] = useState<ClienteAvulsoData>({
    nome: '',
    endereco: '',
    telefone: '',
    tipoServico: '',
    valor: 0
  });
  
  const [relatorioData, setRelatorioData] = useState({
    descricaoServico: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [servicoConcluido, setServicoConcluido] = useState(false);

  const handleInputChange = (field: keyof ClienteAvulsoData, value: string | number) => {
    setClienteData(prev => ({ ...prev, [field]: value }));
  };

  const handleRelatorioChange = (field: string, value: string | number) => {
    setRelatorioData(prev => ({ ...prev, [field]: value }));
  };

  const handleFinalizarServico = async () => {
    if (!clienteData.nome || !clienteData.endereco || !clienteData.telefone || !clienteData.tipoServico || !clienteData.valor) {
      toast.error('Preencha todos os campos obrigatórios do cadastro');
      return;
    }

    if (serviceMode === 'schedule' && !scheduledDate) {
      toast.error('Selecione uma data para o agendamento');
      return;
    }

    setIsSubmitting(true);
    try {
      if (!user) {
        toast.error('Usuário não autenticado');
        return;
      }

      // Salvar no Firebase
      const clienteAvulsoRef = collection(db, 'clientes-avulsos');
      const docData = {
        ...clienteData,
        ...relatorioData,
        userId: user.uid,
        timestamp: serverTimestamp(),
        mes: new Date().toISOString().slice(0, 7), // YYYY-MM para faturamento
        status: serviceMode === 'schedule' ? 'scheduled' : 'completed',
        scheduledDate: serviceMode === 'schedule' ? scheduledDate : null,
      };

      await addDoc(clienteAvulsoRef, docData);

      if (serviceMode === 'schedule') {
        toast.success('Serviço agendado com sucesso!');
        handleClose(); // Fecha direto se for agendamento
      } else {
        setServicoConcluido(true);
        toast.success('Serviço avulso registrado com sucesso!');
      }
    } catch (error) {
      console.error('Erro ao salvar serviço avulso:', error);
      toast.error('Erro ao registrar serviço.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEnviarWhatsApp = () => {
    if (!clienteData.telefone) {
      toast.error('Telefone não informado');
      return;
    }

    let message = `🏊‍♂️ *Relatório de Serviço - ${clienteData.nome}*\n\n`;
    message += `📅 Data: ${new Date().toLocaleDateString('pt-BR')}\n`;
    message += `📍 Endereço: ${clienteData.endereco}\n`;
    message += `🔧 Serviço: ${clienteData.tipoServico}\n`;
    message += `💰 Valor: R$ ${clienteData.valor.toFixed(2)}\n\n`;
    
    // Descrição do serviço
    if (relatorioData.descricaoServico) {
      message += `📝 *Descrição do Serviço:*\n${relatorioData.descricaoServico}\n\n`;
    }
    
    message += `\n\n✅ Serviço realizado com sucesso!`;
    message += `\n\n🏊 _Relatório enviado automaticamente via Piscineiro Mestre APP_`;

    const phoneNumber = clienteData.telefone.replace(/\D/g, '');
    const url = `https://wa.me/55${phoneNumber}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
    toast.success('WhatsApp aberto com o relatório!');
  };

  const handleClose = () => {
    setClienteData({
      nome: '',
      endereco: '',
      telefone: '',
      tipoServico: '',
      valor: 0
    });
    setRelatorioData({
      descricaoServico: '',
    });
    setServicoConcluido(false);
    setServiceMode('execute');
    setScheduledDate('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Serviço Avulso
          </DialogTitle>
          <DialogDescription>
            Registre ou agende um serviço avulso.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Seleção de Modo */}
          <div className="flex gap-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
            <div className="flex items-center gap-2">
              <input
                type="radio"
                id="execute"
                name="serviceMode"
                checked={serviceMode === 'execute'}
                onChange={() => setServiceMode('execute')}
                className="w-4 h-4 text-blue-600"
              />
              <Label htmlFor="execute" className="cursor-pointer">Execução Imediata</Label>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="radio"
                id="schedule"
                name="serviceMode"
                checked={serviceMode === 'schedule'}
                onChange={() => setServiceMode('schedule')}
                className="w-4 h-4 text-blue-600"
              />
              <Label htmlFor="schedule" className="cursor-pointer">Agendamento</Label>
            </div>
          </div>

          {/* Data de Agendamento */}
          {serviceMode === 'schedule' && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <Label htmlFor="scheduledDate" className="flex items-center gap-2 mb-2 text-blue-800">
                <Calendar className="h-4 w-4" />
                Data do Agendamento *
              </Label>
              <Input
                id="scheduledDate"
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="bg-white"
              />
            </div>
          )}

          {/* Cadastro Básico */}
          <details className="border border-gray-200 rounded-lg bg-gray-50 overflow-hidden [&[open]>summary]:bg-blue-50 [&[open]>summary>span:last-child]:rotate-180" open>
            <summary className="cursor-pointer p-4 font-medium text-blue-700 hover:bg-gray-100 transition-colors flex items-center justify-between">
              <span className="flex items-center gap-2">
                <User className="h-4 w-4" />
                Cadastro do Cliente (Serviço Avulso)
              </span>
              <span className="text-gray-400 transition-transform duration-200">▼</span>
            </summary>
            <div className="p-4 border-t border-gray-200 bg-white space-y-4">
              <div>
                <Label htmlFor="nome">Nome Completo *</Label>
                <Input
                  id="nome"
                  value={clienteData.nome}
                  onChange={(e) => handleInputChange('nome', e.target.value)}
                  placeholder="João Silva"
                />
              </div>
              
              <div>
                <Label htmlFor="endereco">Endereço *</Label>
                <Input
                  id="endereco"
                  value={clienteData.endereco}
                  onChange={(e) => handleInputChange('endereco', e.target.value)}
                  placeholder="Rua das Flores, 123"
                />
              </div>
              
              <div>
                <Label htmlFor="telefone">Telefone *</Label>
                <IMaskInput
                  mask="(00) 00000-0000"
                  value={clienteData.telefone}
                  unmask={true}
                  onAccept={(value) => handleInputChange('telefone', value)}
                  placeholder="(19) 99999-9999"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>
            </div>
          </details>

          {/* Tipo de Serviço */}
          <details className="border border-gray-200 rounded-lg bg-gray-50 overflow-hidden [&[open]>summary]:bg-green-50 [&[open]>summary>span:last-child]:rotate-180">
            <summary className="cursor-pointer p-4 font-medium text-green-700 hover:bg-gray-100 transition-colors flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Wrench className="h-4 w-4" />
                Tipo de Serviço
              </span>
              <span className="text-gray-400 transition-transform duration-200">▼</span>
            </summary>
            <div className="p-4 border-t border-gray-200 bg-white">
              <Label htmlFor="tipoServico">Selecione o tipo de serviço *</Label>
              <Select onValueChange={(value) => handleInputChange('tipoServico', value)} value={clienteData.tipoServico}>
                <SelectTrigger>
                  <SelectValue placeholder="Escolha o tipo de serviço" />
                </SelectTrigger>
                <SelectContent>
                  {tiposServico.map((tipo) => (
                    <SelectItem key={tipo} value={tipo}>
                      {tipo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </details>

          {/* Valor */}
          <details className="border border-gray-200 rounded-lg bg-gray-50 overflow-hidden [&[open]>summary]:bg-purple-50 [&[open]>summary>span:last-child]:rotate-180">
            <summary className="cursor-pointer p-4 font-medium text-purple-700 hover:bg-gray-100 transition-colors flex items-center justify-between">
              <span className="flex items-center gap-2">
                <DollarSign className="h-4 w-4" />
                Valor do Serviço
              </span>
              <span className="text-gray-400 transition-transform duration-200">▼</span>
            </summary>
            <div className="p-4 border-t border-gray-200 bg-white">
              <Label htmlFor="valor">Valor cobrado (R$) *</Label>
              <Input
                id="valor"
                type="number"
                step="0.01"
                value={clienteData.valor}
                onChange={(e) => handleInputChange('valor', Number(e.target.value))}
                placeholder="150.00"
              />
            </div>
          </details>

          {/* Relatório */}
          <details className="border border-gray-200 rounded-lg bg-gray-50 overflow-hidden [&[open]>summary]:bg-orange-50 [&[open]>summary>span:last-child]:rotate-180" open>
            <summary className="cursor-pointer p-4 font-medium text-orange-700 hover:bg-gray-100 transition-colors flex items-center justify-between">
              <span className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Observações
              </span>
              <span className="text-gray-400 transition-transform duration-200">▼</span>
            </summary>
            <div className="p-4 border-t border-gray-200 bg-white space-y-4">
              {/* Descrição do Serviço */}
              <div>
                <Label htmlFor="descricaoServico">Observações do Serviço (opcional)</Label>
                <Textarea
                  id="descricaoServico"
                  value={relatorioData.descricaoServico}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => handleRelatorioChange('descricaoServico', e.target.value)}
                  placeholder="Descreva os procedimentos realizados ou observações importantes..."
                  rows={3}
                />
              </div>
            </div>
          </details>

          {/* Ações */}
          {/* Ações */}
          <div className="flex gap-2 pt-4">
            {!servicoConcluido ? (
              <Button
                onClick={handleFinalizarServico}
                disabled={isSubmitting}
                className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white"
              >
                <CheckCircle className="h-4 w-4" />
                {isSubmitting 
                  ? (serviceMode === 'schedule' ? 'Agendando...' : 'Finalizando...') 
                  : (serviceMode === 'schedule' ? 'Agendar Serviço' : 'Finalizar Serviço')}
              </Button>
            ) : (
              <Button
                onClick={handleEnviarWhatsApp}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white"
              >
                <MessageCircle className="h-4 w-4" />
                Enviar Relatório via WhatsApp
              </Button>
            )}
            
            <Button variant="outline" onClick={handleClose}>
              {servicoConcluido ? 'Fechar' : 'Cancelar'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}