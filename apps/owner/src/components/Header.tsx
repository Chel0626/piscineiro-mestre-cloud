'use client';

import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Building2, UserCog, Briefcase, LogOut } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

export function Header() {
  const { tenant, role } = useAuth();
  const [mode, setMode] = useState<'owner' | 'worker'>('owner');
  const router = useRouter();

  const toggleMode = () => {
    // Em produção, isso seria uma URL de ambiente (ex: app.piscineiro.com)
    // Em desenvolvimento, assumimos que o PWA roda na porta 3001 (padrão do Next.js quando 3000 está ocupada)
    // ou precisamos definir uma variável de ambiente NEXT_PUBLIC_PWA_URL
    const pwaUrl = process.env.NEXT_PUBLIC_PWA_URL || 'http://localhost:3001';
    
    window.location.href = pwaUrl;
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  return (
    <header className="bg-background border-b mb-6">
      {/* Cover/Logo Area */}
      <div className="h-32 bg-gradient-to-r from-blue-600 to-cyan-500 relative">
        {/* Placeholder for cover image */}
        <div className="absolute bottom-0 left-6 transform translate-y-1/2">
            <div className="h-24 w-24 rounded-full bg-white border-4 border-white shadow-lg flex items-center justify-center overflow-hidden">
                {/* Placeholder for Logo */}
                <Building2 className="h-10 w-10 text-slate-400" />
                {/* If tenant has logo: <img src={tenant.logoUrl} ... /> */}
            </div>
        </div>
      </div>

      {/* Actions Bar */}
      <div className="px-4 sm:px-6 pt-14 pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div className="mt-2 sm:mt-0">
            <h1 className="text-xl sm:text-2xl font-bold">{tenant?.name || 'Minha Empresa'}</h1>
            <p className="text-sm text-muted-foreground">
                {mode === 'owner' ? 'Painel Administrativo' : 'Visão Operacional'}
            </p>
        </div>

        <div className="flex gap-2 w-full sm:w-auto">
            {(role === 'owner' || role === 'superadmin') && (
                <Button 
                    variant="outline"
                    onClick={toggleMode}
                    className="gap-2 w-full sm:w-auto"
                >
                    <Briefcase className="h-4 w-4" />
                    <span className="sm:inline">Modo Operacional</span>
                </Button>
            )}            
            <Button 
                variant="ghost"
                onClick={handleLogout}
                className="gap-2 w-full sm:w-auto text-red-600 hover:text-red-700 hover:bg-red-50"
            >
                <LogOut className="h-4 w-4" />
                Sair
            </Button>        </div>
      </div>
    </header>
  );
}
