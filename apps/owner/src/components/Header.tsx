'use client';

import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Building2, UserCog, Briefcase, LogOut, Camera, Bell } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { ImageUpload } from "./ImageUpload";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  const { tenant, role, refreshTenant } = useAuth();
  const [mode, setMode] = useState<'owner' | 'worker'>('owner');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const router = useRouter();

  // Carregar imagens do tenant
  useEffect(() => {
    if (tenant) {
      setLogoUrl((tenant as any).logo_url || null);
      setCoverUrl((tenant as any).cover_url || null);
    }
  }, [tenant]);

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

  const handleLogoUpload = (url: string) => {
    setLogoUrl(url || null);
    if (refreshTenant) refreshTenant();
  };

  const handleCoverUpload = (url: string) => {
    setCoverUrl(url || null);
    if (refreshTenant) refreshTenant();
  };

  return (
    <header className="bg-background border-b mb-6">
      {/* Cover/Logo Area */}
      <div className="h-24 sm:h-32 relative group">
        {/* Cover Image or Gradient */}
        {coverUrl ? (
          <img 
            src={coverUrl} 
            alt="Capa" 
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-r from-blue-600 to-cyan-500" />
        )}
        
        {/* Cover Upload Button */}
        {tenant?.id && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/0 hover:bg-black/30 transition-all cursor-pointer">
            <div className="opacity-0 group-hover:opacity-100 transition-opacity">
              <ImageUpload
                currentImageUrl={coverUrl}
                onUpload={handleCoverUpload}
                type="cover"
                tenantId={tenant.id}
              />
            </div>
            <button className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Logo */}
        <div className="absolute bottom-0 left-6 transform translate-y-1/2">
          <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-full bg-card border-4 border-card shadow-lg flex items-center justify-center overflow-hidden relative group/logo">
            {logoUrl ? (
              <img 
                src={logoUrl} 
                alt="Logo" 
                className="w-full h-full object-cover"
              />
            ) : (
              <Building2 className="h-8 w-8 sm:h-10 sm:w-10 text-muted-foreground" />
            )}
            
            {/* Logo Upload Button */}
            {tenant?.id && (
              <ImageUpload
                currentImageUrl={logoUrl}
                onUpload={handleLogoUpload}
                type="logo"
                tenantId={tenant.id}
              />
            )}
          </div>
        </div>
      </div>

      {/* Actions Bar */}
      <div className="px-4 sm:px-6 pt-12 sm:pt-14 pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 text-foreground">
        <div className="mt-2 sm:mt-0 flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold">{tenant?.name || 'Minha Empresa'}</h1>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <div className="flex items-center gap-2">
              {(role === 'owner' || role === 'superadmin') && (
                  <Button 
                      variant="outline"
                      onClick={toggleMode}
                      className="gap-2 w-full sm:w-auto flex-1 sm:flex-none"
                  >
                      <Briefcase className="h-4 w-4" />
                      <span>Modo Operacional</span>
                  </Button>
              )}
              <ThemeToggle />
            </div>
            
            <Button 
                variant="ghost"
                onClick={handleLogout}
                className="gap-2 w-full sm:w-auto text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
            >
                <LogOut className="h-4 w-4" />
                Sair
            </Button>
        </div>
      </div>
    </header>
  );
}
