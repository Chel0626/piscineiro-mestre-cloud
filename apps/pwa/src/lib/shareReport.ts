// Fonte única do texto do relatório de manutenção e do compartilhamento.
// React-free para ser testável fora da UI. Os chamadores (VisitForm e a tela
// "Relatórios Recentes") montam o texto com buildReportMessage e disparam o
// compartilhamento nativo com compartilharRelatorio.

export interface ReportMessageInput {
  clientName: string;
  date: Date | string;
  departureTime?: string | null;
  ph?: string | number | null;
  cloro?: string | number | null;
  alcalinidade?: string | number | null;
  waterCondition?: string | null;
  checklist?: string | null;
  productsUsed?: string | null;
  productsToRequest?: string | null;
  notes?: string | null;
  photoUrl?: string | null;
}

export type ShareOutcome =
  | { status: 'shared' }
  | { status: 'fallback-link' }
  | { status: 'fallback-wa' }
  | { status: 'cancelled' }
  | { status: 'error'; error: unknown };

function formatDate(date: Date | string): string {
  if (date instanceof Date) {
    return date.toLocaleDateString('pt-BR');
  }
  return date;
}

/**
 * Monta o texto do relatório preservando exatamente o formato/emojis atuais.
 * A linha "📸 Foto da Piscina" só entra quando opts.includePhotoUrl === true
 * E houver photoUrl. Cada campo só é incluído quando possui valor (truthy),
 * mantendo os mesmos guardas de hoje.
 */
export function buildReportMessage(
  input: ReportMessageInput,
  opts: { includePhotoUrl: boolean }
): string {
  let message = `🏊 Relatório da Manutenção - ${input.clientName}\n`;
  message += `\n📅 Data: ${formatDate(input.date)}\n`;
  if (input.departureTime) message += `⏰ *Saída:* ${input.departureTime}\n`;

  message += `\n💧 Parâmetros da Água:\n`;
  if (input.ph) message += `• pH: ${input.ph} (Ideal: 7,2 - 7,6)\n`;
  if (input.cloro) message += `• Cloro: ${input.cloro} ppm (Ideal: 1 - 3 ppm)\n`;
  if (input.alcalinidade) message += `• Alcalinidade: ${input.alcalinidade} ppm (Ideal: 80 - 120 ppm)\n`;
  if (input.waterCondition) message += `• Condição: ${input.waterCondition}\n`;

  if (input.checklist) message += `\n🔄 Processos Realizados:\n${input.checklist}\n`;
  if (input.productsUsed) message += `\n🧪 Produtos Utilizados:\n${input.productsUsed}\n`;

  if (input.productsToRequest) {
    message += `\n📦 Solicitação de Produtos:\n`;
    message += `${input.productsToRequest}\n`;
  }

  if (input.notes) message += `\n📝 Obs Geral:\n${input.notes}\n`;
  if (opts.includePhotoUrl && input.photoUrl) {
    message += `\n📸 Foto da Piscina:\n${input.photoUrl}\n`;
  }

  message += `\n✅ Visita concluída!\n`;
  message += `\n🏊 _Relatório enviado automaticamente via Piscineiro Mestre_\n`;

  return message;
}

/**
 * Compartilhamento genérico de TEXTO puro (sem arquivo/foto). Reaproveitado
 * pela solicitação de produtos e pelo caminho de texto do relatório.
 *  1. navigator.share disponível -> navigator.share({ title, text }).
 *  2. Sem navigator.share (desktop) -> abre wa.me com o texto.
 * AbortError retorna silenciosamente ('cancelled'); NotAllowedError degrada
 * para o wa.me ('fallback-wa'); demais erros são sinalizados para a UI.
 * O telefone é normalizado removendo não-dígitos e o prefixo 55 (se houver)
 * para evitar duplicar o 55 no link wa.me/55<phone>.
 */
export async function compartilharTexto({
  title,
  text,
  phone,
}: {
  title?: string;
  text: string;
  phone: string;
}): Promise<ShareOutcome> {
  const phoneDigits = phone.replace(/\D/g, '').replace(/^55/, '');
  const abrirWa = () => {
    if (typeof window !== 'undefined') {
      window.open(
        'https://wa.me/55' + phoneDigits + '?text=' + encodeURIComponent(text),
        '_blank'
      );
    }
  };

  const canUseNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  // Desktop/navegadores sem navigator.share.
  if (!canUseNativeShare) {
    abrirWa();
    return { status: 'fallback-wa' };
  }

  try {
    await navigator.share({ title: title ?? 'Piscineiro Mestre', text });
    return { status: 'shared' };
  } catch (error) {
    const name = (error as { name?: string } | null)?.name;

    // Usuário fechou o menu de compartilhamento: ignorar silenciosamente.
    if (name === 'AbortError') {
      return { status: 'cancelled' };
    }

    // iOS Safari pode bloquear por falta de user activation: degrada para wa.me.
    if (name === 'NotAllowedError') {
      abrirWa();
      return { status: 'fallback-wa' };
    }

    return { status: 'error', error };
  }
}

/**
 * Compartilha o relatório priorizando a Web Share API nativa com a foto real
 * anexada como arquivo. Ordem:
 *  1. Baixa a foto (fetch -> blob -> File) e usa navigator.share com files.
 *  2. Fallback 1: navigator.share apenas com texto+link (sem suporte a arquivo,
 *     fetch falhou ou não há foto).
 *  3. Fallback 2: desktop sem navigator.share -> abre wa.me com o texto+link.
 * Cancelamento (AbortError) retorna silenciosamente. NotAllowedError degrada
 * para os fallbacks. Demais erros são sinalizados para a UI exibir toast.
 */
export async function compartilharRelatorio({
  photoUrl,
  phone,
  textoLimpo,
  textoComLink,
}: {
  photoUrl?: string | null;
  phone: string;
  textoLimpo: string;
  textoComLink: string;
}): Promise<ShareOutcome> {
  const canUseNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  // Fallback 2 — desktop/navegadores sem navigator.share.
  if (!canUseNativeShare) {
    return compartilharTexto({
      title: 'Relatório de Manutenção',
      text: textoComLink,
      phone,
    });
  }

  // Tenta baixar a foto como arquivo. Falha de rede/CORS não deve lançar — cai no Fallback 1.
  let file: File | null = null;
  if (photoUrl) {
    try {
      const blob = await (await fetch(photoUrl)).blob();
      file = new File([blob], 'relatorio-piscina.jpg', { type: blob.type || 'image/jpeg' });
    } catch {
      file = null;
    }
  }

  try {
    if (file && navigator.canShare?.({ files: [file] })) {
      await navigator.share({
        title: 'Relatório de Manutenção',
        text: textoLimpo,
        files: [file],
      });
      return { status: 'shared' };
    }

    // Fallback 1 — texto + link via navigator.share.
    await navigator.share({
      title: 'Relatório de Manutenção',
      text: textoComLink,
    });
    return { status: 'fallback-link' };
  } catch (error) {
    const name = (error as { name?: string } | null)?.name;

    // Usuário fechou o menu de compartilhamento: ignorar silenciosamente.
    if (name === 'AbortError') {
      return { status: 'cancelled' };
    }

    // iOS Safari pode bloquear por falta de user activation após o fetch:
    // degrada para o wa.me sem travar o botão.
    if (name === 'NotAllowedError') {
      const phoneDigits = phone.replace(/\D/g, '').replace(/^55/, '');
      if (typeof window !== 'undefined') {
        window.open(
          'https://wa.me/55' + phoneDigits + '?text=' + encodeURIComponent(textoComLink),
          '_blank'
        );
      }
      return { status: 'fallback-wa' };
    }

    return { status: 'error', error };
  }
}
