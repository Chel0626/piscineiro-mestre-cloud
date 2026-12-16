'use client';

import { useState, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { ChevronDown, ChevronUp, MapPin, Phone, Mail, Star, Edit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { type PiscineiroProfile } from '@/lib/schemas/piscineiroSchema';
import Link from 'next/link';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return phone;
}

function formatLocation(city?: string, state?: string): string {
  if (city && state) return `${city} - ${state}`;
  return city ?? '';
}

interface PiscineiroProfileWidgetProps {
  /** Chamado ao clicar em "Editar Perfil" — usado para fechar a sidebar no mobile. */
  onEditClick?: () => void;
}

export function PiscineiroProfileWidget({ onEditClick }: PiscineiroProfileWidgetProps = {}) {
  const { user } = useAuth();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [profile, setProfile] = useState<PiscineiroProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    if (!user) {
      setIsLoading(false);
      setProfile(null);
      return;
    }

    setError(null);

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        setProfile({
          name: data.name ?? '',
          phone: data.phone ?? '',
          city: data.city ?? '',
          state: data.state ?? '',
          email: data.email ?? user.email ?? '',
          avatarUrl: data.avatar_url ?? '',
        });
      } else {
        setProfile(null);
      }
    } catch (error) {
      console.error('Erro ao carregar perfil:', error);
      setError('Erro ao carregar perfil');
      setProfile(null);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Carrega no mount e quando o usuário muda.
  useEffect(() => {
    setIsLoading(true);
    loadProfile();
  }, [loadProfile]);

  // Refaz o fetch ao voltar o foco para a aba/janela (sem polling).
  useEffect(() => {
    if (!user) return;

    const handleFocus = () => loadProfile();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') loadProfile();
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [user, loadProfile]);

  // Navegação SPA (ex. perfil → dashboard) não muda o foco da janela;
  // refaz o fetch ao entrar numa rota /dashboard.
  useEffect(() => {
    if (user && pathname?.startsWith('/dashboard')) {
      loadProfile();
    }
  }, [pathname, user, loadProfile]);

  if (isLoading) {
    return (
      <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-600 animate-pulse" />
            <div className="flex-1">
              <div className="h-4 bg-blue-600 rounded animate-pulse mb-1" />
              <div className="h-3 bg-blue-600 rounded animate-pulse w-2/3" />
            </div>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">Carregando perfil...</p>
        </CardContent>
      </Card>
    );
  }

  if (!user) {
    return (
      <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
        <CardContent className="p-4">
          <div className="text-center text-gray-500 dark:text-gray-400">
            <p className="text-sm">Faça login para ver seu perfil</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
        <CardContent className="p-4">
          <div className="text-center text-red-500 dark:text-red-400">
            <p className="text-sm">{error}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2 border-red-200 dark:border-red-600 text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-600 hover:text-red-600 dark:hover:text-white"
              onClick={() => window.location.reload()}
            >
              Tentar Novamente
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!profile) {
    return (
      <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
        <CardContent className="p-4">
          <div className="text-center text-gray-500 dark:text-gray-400">
            <p className="text-sm">Perfil não encontrado</p>
            <Link href="/dashboard/perfil" onClick={onEditClick}>
              <Button variant="outline" size="sm" className="mt-2 border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600">
                Criar Perfil
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 overflow-hidden">
        <CollapsibleTrigger asChild>
          <Button
            variant="ghost"
            className="w-full p-4 h-auto hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <div className="flex flex-col items-center gap-2 w-full relative">
              <Avatar className="w-20 h-20 border-2 border-blue-100 dark:border-blue-900 shadow-sm">
                <AvatarImage src={profile.avatarUrl || undefined} alt={profile.name} />
                <AvatarFallback className="bg-blue-600 text-white text-xl font-semibold">
                  {getInitials(profile.name)}
                </AvatarFallback>
              </Avatar>
              <div className="text-center min-w-0 w-full">
                <p className="font-semibold text-gray-900 dark:text-white truncate">
                  {profile.name}
                </p>
                {profile.city && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    {formatLocation(profile.city, profile.state)}
                  </p>
                )}
              </div>
              {isOpen ? (
                <ChevronUp className="w-4 h-4 text-gray-500 dark:text-gray-400 absolute top-0 right-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-gray-500 dark:text-gray-400 absolute top-0 right-0" />
              )}
            </div>
          </Button>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <CardContent className="p-4 pt-0 space-y-4 border-t border-gray-200 dark:border-gray-700">
            <div className="pt-4 space-y-2 text-sm text-gray-700 dark:text-gray-300">
              {profile.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-gray-400" />
                  <span className="truncate">{formatPhone(profile.phone)}</span>
                </div>
              )}
              {profile.email && (
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-gray-400" />
                  <span className="truncate">{profile.email}</span>
                </div>
              )}
              {profile.city && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-gray-400" />
                  <span className="truncate">{formatLocation(profile.city, profile.state)}</span>
                </div>
              )}
            </div>

            {/* TODO Fase 2: média de avaliações (estrelas) do piscineiro */}
            <div className="flex items-center gap-1 text-gray-300 dark:text-gray-600" aria-hidden="true">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="w-4 h-4" />
              ))}
              <span className="ml-1 text-xs text-gray-400 dark:text-gray-500">Em breve</span>
            </div>

            <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
              <Link href="/dashboard/perfil" onClick={onEditClick}>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 hover:text-gray-900 dark:hover:text-white"
                >
                  <Edit className="w-3 h-3 mr-2" />
                  Editar Perfil
                </Button>
              </Link>
            </div>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}
