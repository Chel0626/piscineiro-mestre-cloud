'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { ArrowLeft, MessageSquarePlus, Loader2, Send } from 'lucide-react';

export default function SugestaoPage() {
  const router = useRouter();
  const { user, tenant, role } = useAuth();
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleBack = () => router.push('/dashboard');

  const handleSend = async () => {
    const text = message.trim();
    if (!text) {
      toast.error('Escreva sua sugestão antes de enviar.');
      return;
    }

    setIsSending(true);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          email: user?.email ?? 'desconhecido',
          tenantName: tenant?.name ?? '—',
          role: role ?? '—',
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || 'Não foi possível enviar.');
      }

      toast.success('Sugestão enviada! Obrigado pela ajuda. 💙');
      setMessage('');
      router.push('/dashboard');
    } catch (error: any) {
      console.error('Erro ao enviar sugestão:', error);
      toast.error(error?.message || 'Não foi possível enviar sua sugestão.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="container mx-auto max-w-2xl p-4 sm:p-6 space-y-4">
      <div>
        <Button variant="outline" onClick={handleBack} className="flex items-center gap-2">
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </Button>
      </div>

      <Card className="border-blue-200 dark:border-blue-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl font-bold text-blue-700 dark:text-blue-300">
            <MessageSquarePlus className="h-5 w-5" />
            Sugestões e Problemas
          </CardTitle>
          <CardDescription>
            Encontrou um problema ou tem uma ideia para melhorar o app? Conta pra gente — sua mensagem
            chega direto para a equipe.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={2000}
            placeholder="Descreva sua sugestão ou o problema que encontrou..."
            className="min-h-40 rounded-xl border-2"
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">{message.length}/2000</span>
            <Button
              onClick={handleSend}
              disabled={isSending || message.trim() === ''}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isSending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Send className="h-4 w-4 mr-2" />
              )}
              Enviar
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
