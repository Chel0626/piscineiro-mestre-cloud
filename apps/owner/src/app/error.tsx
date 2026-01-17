"use client";

import React from 'react';

// Minimal client-side error page with no app hooks to avoid prerender hook errors
export default function Error({ error }: { error: Error }) {
  console.error('App error:', error);
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <main className="text-center p-8">
        <h1 className="text-2xl font-bold">Algo deu errado</h1>
        <p className="mt-4 text-sm text-muted-foreground">Ocorreu um erro ao gerar esta página. Tente novamente mais tarde.</p>
      </main>
    </div>
  );
}
