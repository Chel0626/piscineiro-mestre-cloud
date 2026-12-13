import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Recebe uma sugestão/problema do app e repassa para o Discord via webhook.
 * A URL do webhook fica em DISCORD_WEBHOOK_URL (server-side), NUNCA exposta ao cliente.
 */
export async function POST(request: Request) {
  try {
    const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
    if (!webhookUrl) {
      console.error('DISCORD_WEBHOOK_URL não configurada no ambiente.');
      return NextResponse.json(
        { error: 'Canal de feedback indisponível no momento.' },
        { status: 503 }
      );
    }

    let body: any;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Requisição inválida.' }, { status: 400 });
    }

    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    if (!message) {
      return NextResponse.json({ error: 'Escreva sua sugestão antes de enviar.' }, { status: 400 });
    }
    if (message.length > 2000) {
      return NextResponse.json({ error: 'Mensagem muito longa (máx. 2000 caracteres).' }, { status: 400 });
    }

    // Identificação da origem (enviada pelo cliente; usada apenas para contexto no Discord).
    const email = typeof body?.email === 'string' ? body.email.slice(0, 200) : 'desconhecido';
    const tenantName = typeof body?.tenantName === 'string' ? body.tenantName.slice(0, 200) : '—';
    const role = typeof body?.role === 'string' ? body.role.slice(0, 50) : '—';

    // Monta o embed do Discord com a sugestão e a origem.
    const discordPayload = {
      username: 'Piscineiro Mestre — Feedback',
      embeds: [
        {
          title: '💡 Nova sugestão / problema',
          description: message,
          color: 0x2563eb,
          fields: [
            { name: 'De', value: email, inline: true },
            { name: 'Negócio (tenant)', value: tenantName, inline: true },
            { name: 'Perfil', value: role, inline: true },
          ],
          timestamp: new Date().toISOString(),
        },
      ],
    };

    const discordRes = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(discordPayload),
    });

    if (!discordRes.ok) {
      const detail = await discordRes.text().catch(() => '');
      console.error('Falha ao enviar para o Discord:', discordRes.status, detail);
      return NextResponse.json({ error: 'Não foi possível enviar agora. Tente mais tarde.' }, { status: 502 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Erro na rota de feedback:', error);
    return NextResponse.json({ error: 'Erro interno. Tente novamente.' }, { status: 500 });
  }
}
