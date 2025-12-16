'use client';

import { useState, useEffect } from 'react';
import { collection, addDoc, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { IMaskInput } from 'react-imask';
import { User, Wrench, DollarSign, FileText, CheckCircle, MessageCircle, Calendar, Search } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useClients } from '@/hooks/useClients';

interface ClienteAvulsoModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingService?: any; // Serviço existente para finalizar
}

interface ClienteAvulsoData {
  nome: string;
  endereco: string;
  telefone: string;
  tipoServico: string;
  valor: number;
  descricaoServico?: string;
  // Campos técnicos
  equipamento?: string;
  cargaUtilizada?: string;
  problemaIdentificado?: string;
  solucaoAplicada?: string;
  pecasUtilizadas?: { nome: string; valor: number }[];
}

const tiposServico = [
  'Limpeza de piscina',
  'Troca de areia',
  'Manutenção hidráulica',
  'Outros'
];

export function ClienteAvulsoModal({ isOpen, onClose, existingService }: ClienteAvulsoModalProps) {
  const { user } = useAuth();
  const { clients } = useClients();
  const [serviceMode, setServiceMode] = useState<'execute' | 'schedule'>('execute');
  const [scheduledDate, setScheduledDate] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<string>('new');
  
  const [clienteData, setClienteData] = useState<ClienteAvulsoData>({
    nome: '',
    endereco: '',
    telefone: '',
    tipoServico: '',
    valor: 0,
    pecasUtilizadas: []
  });

  // Carregar dados do serviço existente se houver
  useEffect(() => {
    if (existingService && isOpen) {
      setClienteData({
        nome: existingService.name || existingService.nome || '',
        endereco: existingService.address || existingService.endereco || '',
        telefone: existingService.phone || existingService.telefone || '',
        tipoServico: existingService.serviceType || existingService.tipoServico || '',
        valor: existingService.valor || 0,
        pecasUtilizadas: existingService.pecasUtilizadas || [],
        equipamento: existingService.equipamento || '',
        cargaUtilizada: existingService.cargaUtilizada || '',
        problemaIdentificado: existingService.problemaIdentificado || '',
        solucaoAplicada: existingService.solucaoAplicada || '',
      });
      setServiceMode('execute'); // Se já existe, estamos executando/finalizando
    } else if (!existingService && isOpen) {
      // Resetar se for novo
      setClienteData({
        nome: '',
        endereco: '',
        telefone: '',
        tipoServico: '',
        valor: 0,
        pecasUtilizadas: []
      });
      setServiceMode('execute');
      setSelectedClientId('new');
    }
  }, [existingService, isOpen]);
  
  const [relatorioData, setRelatorioData] = useState({
    descricaoServico: '',
  });

  const [novaPeca, setNovaPeca] = useState({ nome: '', valor: '' });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [servicoConcluido, setServicoConcluido] = useState(false);

  const handleClientSelect = (clientId: string) => {
    setSelectedClientId(clientId);
    if (clientId === 'new') {
      setClienteData(prev => ({
        ...prev,
        nome: '',
        endereco: '',
        telefone: ''
      }));
    } else {
      const client = clients.find(c => c.id === clientId);
      if (client) {
        setClienteData(prev => ({
          ...prev,
          nome: client.name,
          endereco: client.address,
          telefone: client.phone || ''
        }));
      }
    }
  };

  const handleInputChange = (field: keyof ClienteAvulsoData, value: any) => {
    setClienteData(prev => ({ ...prev, [field]: value }));
  };

  const handleAddPeca = () => {
    if (novaPeca.nome && novaPeca.valor) {
      const pecas = clienteData.pecasUtilizadas || [];
      handleInputChange('pecasUtilizadas', [...pecas, { nome: novaPeca.nome, valor: Number(novaPeca.valor) }]);
      setNovaPeca({ nome: '', valor: '' });
    }
  };

  const handleRemovePeca = (index: number) => {
    const pecas = clienteData.pecasUtilizadas || [];
    handleInputChange('pecasUtilizadas', pecas.filter((_, i) => i !== index));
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

      // Calcular próxima troca de areia se for o caso
      let nextSandChange = null;
      if (clienteData.tipoServico === 'Troca de areia') {
        const today = new Date();
        today.setMonth(today.getMonth() + 18); // 1 ano e meio
        nextSandChange = today.toISOString().split('T')[0];
      }

      // Salvar no Firebase
      const docData = {
        ...clienteData,
        ...relatorioData,
        userId: user.uid,
        timestamp: serverTimestamp(),
        mes: new Date().toISOString().slice(0, 7), // YYYY-MM para faturamento
        status: serviceMode === 'schedule' ? 'scheduled' : 'completed',
        scheduledDate: serviceMode === 'schedule' ? scheduledDate : null,
        nextSandChange,
        serviceType: clienteData.tipoServico === 'Limpeza de piscina' ? 'cleaning' : 'technical'
      };

      if (existingService) {
        // Atualizar serviço existente
        const serviceRef = doc(db, 'clientes-avulsos', existingService.id);
        await updateDoc(serviceRef, {
          ...docData,
          status: 'completed' // Força status completed ao finalizar
        });
        toast.success('Serviço finalizado com sucesso!');
        setServicoConcluido(true);
      } else {
        // Criar novo serviço
        const clienteAvulsoRef = collection(db, 'clientes-avulsos');
        await addDoc(clienteAvulsoRef, docData);

        if (serviceMode === 'schedule') {
          toast.success('Serviço agendado com sucesso!');
          handleClose(); // Fecha direto se for agendamento
        } else {
          setServicoConcluido(true);
          toast.success('Serviço avulso registrado com sucesso!');
        }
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

    let message = '';

    if (clienteData.tipoServico === 'Troca de areia' || clienteData.tipoServico === 'Manutenção hidráulica') {
      // Relatório Técnico
      message += `🛠️ *RELATÓRIO DE SERVIÇO TÉCNICO*\n*MHM Piscinas & Serviços*\n\n`;
      message += `📅 Data: ${new Date().toLocaleDateString('pt-BR')}\n`;
      message += `👤 Técnico: ${user?.displayName || 'Técnico'}\n`;
      message += `📍 Cliente: ${clienteData.nome}\n\n`;
      
      message += `🔧 *SERVIÇO REALIZADO:* ${clienteData.tipoServico}\n\n`;
      
      message += `📋 *DETALHES TÉCNICOS:*\n`;
      if (clienteData.tipoServico === 'Troca de areia') {
        if (clienteData.equipamento) message += `Filtro: ${clienteData.equipamento}\n`;
        if (clienteData.cargaUtilizada) message += `Material: ${clienteData.cargaUtilizada}\n`;
      }
      
      if (clienteData.tipoServico === 'Manutenção hidráulica') {
        if (clienteData.problemaIdentificado) message += `Problema: ${clienteData.problemaIdentificado}\n`;
        if (clienteData.solucaoAplicada) message += `Solução: ${clienteData.solucaoAplicada}\n`;
        if (clienteData.pecasUtilizadas && clienteData.pecasUtilizadas.length > 0) {
          message += `\nPeças Utilizadas:\n`;
          clienteData.pecasUtilizadas.forEach(peca => {
            message += `- ${peca.nome}: R$ ${peca.valor.toFixed(2)}\n`;
          });
        }
      }

      if (relatorioData.descricaoServico) {
        message += `\n✅ *SITUAÇÃO:* ${relatorioData.descricaoServico}\n`;
      }

      message += `\n🛡️ *GARANTIA E PRÓXIMA MANUTENÇÃO:*\nEste serviço tem garantia de 90 dias sobre a mão de obra.\n`;
      
      if (clienteData.tipoServico === 'Troca de areia') {
        const nextDate = new Date();
        nextDate.setMonth(nextDate.getMonth() + 18);
        const monthYear = nextDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
        message += `\n🔄 Próxima Troca Recomendada: ${monthYear} (Já agendamos um lembrete para você!)\n`;
      }

    } else {
      // Relatório Padrão (Limpeza)
      message += `🏊‍♂️ *Relatório de Serviço - ${clienteData.nome}*\n\n`;
      message += `📅 Data: ${new Date().toLocaleDateString('pt-BR')}\n`;
      message += `📍 Endereço: ${clienteData.endereco}\n`;
      message += `🔧 Serviço: ${clienteData.tipoServico}\n`;
      message += `💰 Valor: R$ ${clienteData.valor.toFixed(2)}\n\n`;
      
      if (relatorioData.descricaoServico) {
        message += `📝 *Descrição do Serviço:*\n${relatorioData.descricaoServico}\n\n`;
      }
      
      message += `\n\n✅ Serviço realizado com sucesso!`;
    }
    
    message += `\n\nEnviado via Piscineiro Mestre App`;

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
      valor: 0,
      pecasUtilizadas: []
    });
    setRelatorioData({
      descricaoServico: '',
    });
    setServicoConcluido(false);
    setServiceMode('execute');
    setScheduledDate('');
    setSelectedClientId('new');
    // Não chamamos onClose aqui se estivermos apenas limpando o form, mas sim se o modal for fechar
    if (onClose) onClose();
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
              {/* Seleção de Cliente Existente */}
              <div>
                <Label htmlFor="clientSelect">Selecionar Cliente (Opcional)</Label>
                <Select value={selectedClientId} onValueChange={handleClientSelect}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um cliente ou crie novo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">➕ Novo Cliente / Não Cadastrado</SelectItem>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-gray-200" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-2 text-gray-500">Ou preencha manualmente</span>
                </div>
              </div>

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
            <div className="p-4 border-t border-gray-200 bg-white space-y-4">
              <div>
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

              {/* Campos Específicos para Troca de Areia */}
              {clienteData.tipoServico === 'Troca de areia' && (
                <div className="space-y-4 p-4 bg-orange-50 rounded-lg border border-orange-100">
                  <h4 className="font-medium text-orange-800 flex items-center gap-2">
                    <Wrench className="h-4 w-4" />
                    Detalhes da Troca de Areia
                  </h4>
                  
                  <div>
                    <Label htmlFor="equipamento">Equipamento (Filtro)</Label>
                    <Input
                      id="equipamento"
                      value={clienteData.equipamento || ''}
                      onChange={(e) => handleInputChange('equipamento', e.target.value)}
                      placeholder="Ex: Sibrape BR-40"
                    />
                  </div>

                  <div>
                    <Label htmlFor="cargaUtilizada">Carga Utilizada</Label>
                    <Input
                      id="cargaUtilizada"
                      value={clienteData.cargaUtilizada || ''}
                      onChange={(e) => handleInputChange('cargaUtilizada', e.target.value)}
                      placeholder="Ex: 3 sacos de 25kg (Areia Especial)"
                    />
                  </div>

                  <div className="text-sm text-orange-600 bg-orange-100 p-2 rounded">
                    ℹ️ A próxima troca será calculada automaticamente para daqui a 1 ano e meio.
                  </div>
                </div>
              )}

              {/* Campos Específicos para Manutenção Hidráulica */}
              {clienteData.tipoServico === 'Manutenção hidráulica' && (
                <div className="space-y-4 p-4 bg-blue-50 rounded-lg border border-blue-100">
                  <h4 className="font-medium text-blue-800 flex items-center gap-2">
                    <Wrench className="h-4 w-4" />
                    Detalhes do Reparo
                  </h4>
                  
                  <div>
                    <Label htmlFor="problemaIdentificado">Problema Identificado</Label>
                    <Textarea
                      id="problemaIdentificado"
                      value={clienteData.problemaIdentificado || ''}
                      onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => handleInputChange('problemaIdentificado', e.target.value)}
                      placeholder="Ex: Vazamento no registro de retorno"
                      rows={2}
                    />
                  </div>

                  <div>
                    <Label htmlFor="solucaoAplicada">Solução Aplicada</Label>
                    <Textarea
                      id="solucaoAplicada"
                      value={clienteData.solucaoAplicada || ''}
                      onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => handleInputChange('solucaoAplicada', e.target.value)}
                      placeholder="Ex: Substituição do anel de vedação e luva de união"
                      rows={2}
                    />
                  </div>

                  <div>
                    <Label className="mb-2 block">Peças Utilizadas</Label>
                    <div className="flex gap-2 mb-2">
                      <Input
                        placeholder="Nome da peça"
                        value={novaPeca.nome}
                        onChange={(e) => setNovaPeca(prev => ({ ...prev, nome: e.target.value }))}
                        className="flex-1"
                      />
                      <Input
                        type="number"
                        placeholder="Valor (R$)"
                        value={novaPeca.valor}
                        onChange={(e) => setNovaPeca(prev => ({ ...prev, valor: e.target.value }))}
                        className="w-24"
                      />
                      <Button type="button" onClick={handleAddPeca} size="sm" variant="secondary">
                        Adicionar
                      </Button>
                    </div>
                    
                    {clienteData.pecasUtilizadas && clienteData.pecasUtilizadas.length > 0 && (
                      <ul className="space-y-1 bg-white p-2 rounded border border-blue-100">
                        {clienteData.pecasUtilizadas.map((peca, index) => (
                          <li key={index} className="flex justify-between items-center text-sm p-1 hover:bg-gray-50 rounded">
                            <span>{peca.nome}</span>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">R$ {peca.valor.toFixed(2)}</span>
                              <button 
                                onClick={() => handleRemovePeca(index)}
                                className="text-red-500 hover:text-red-700"
                              >
                                ×
                              </button>
                            </div>
                          </li>
                        ))}
                        <li className="pt-2 mt-2 border-t border-gray-100 flex justify-between font-bold text-sm">
                          <span>Total Peças:</span>
                          <span>R$ {clienteData.pecasUtilizadas.reduce((acc, curr) => acc + curr.valor, 0).toFixed(2)}</span>
                        </li>
                      </ul>
                    )}
                  </div>
                </div>
              )}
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