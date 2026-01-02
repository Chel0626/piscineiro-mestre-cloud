'use client';

import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Building2, UserCog, Briefcase } from "lucide-react";
import { useState } from "react";

export function Header() {
  const { tenant, role } = useAuth();
  const [mode, setMode] = useState<'owner' | 'worker'>('owner');

  const toggleMode = () => {
    const newMode = mode === 'owner' ? 'worker' : 'owner';
    setMode(newMode);
    // TODO: Implement actual context switch or navigation
    console.log("Switched to", newMode);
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
      <div className="px-6 pt-14 pb-4 flex justify-between items-end">
        <div>
            <h1 className="text-2xl font-bold">{tenant?.name || 'Minha Empresa'}</h1>
            <p className="text-sm text-muted-foreground">
                {mode === 'owner' ? 'Painel Administrativo' : 'Visão Operacional'}
            </p>
        </div>

        <div className="flex gap-2">
            {(role === 'owner' || role === 'superadmin') && (
                <Button 
                    variant={mode === 'owner' ? "default" : "secondary"}
                    onClick={toggleMode}
                    className="gap-2"
                >
                    {mode === 'owner' ? <UserCog className="h-4 w-4" /> : <Briefcase className="h-4 w-4" />}
                    {mode === 'owner' ? 'Modo Proprietário' : 'Modo Operacional'}
                </Button>
            )}
        </div>
      </div>
    </header>
  );
}
