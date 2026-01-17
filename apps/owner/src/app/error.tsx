import React from 'react';

// Server-safe error page used during prerendering to avoid client-only hooks
export default function Error({ error }: { error: Error }) {
  console.error('App error (server):', error);
  return (
    <html lang="pt-BR">
      <body className="min-h-screen flex items-center justify-center bg-slate-50">
        <main className="text-center p-8">
          <h1 className="text-2xl font-bold">Algo deu errado</h1>
          <p className="mt-4 text-sm text-muted-foreground">Ocorreu um erro ao gerar esta página. Tente novamente mais tarde.</p>
        </main>
      </body>
    </html>
  );
}
