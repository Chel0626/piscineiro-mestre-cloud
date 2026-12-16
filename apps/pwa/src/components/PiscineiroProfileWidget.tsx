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
import { specialtyLabel } from '@/lib/specialties';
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

function formatLocation(cities?: string[], state?: string): string {
  const list = (cities ?? []).filter(Boolean);
  if (list.length === 0) return '';
  const joined = list.join(', ');
  return state ? `${joined} · ${state}` : joined;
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
          cities:
            Array.isArray(data.cities) && data.cities.length
              ? data.cities
              : data.city
                ? [data.city]
                : [],
          specialties: Array.isArray(data.specialties) ? data.specialties : [],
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
            <div className="w-10 h-10 rounded-xl bg-blue-600 animate-pulse" />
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

  // TODO Fase 2: puxar média e nº de avaliações pelo tenant dos piscineiros.
  const rating = 0;
  const reviewCount = 0;
  const specialties = profile.specialties ?? [];

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 overflow-hidden">
        <CollapsibleTrigger asChild>
          <Button
            variant="ghost"
            className="w-full p-4 h-auto hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <div className="flex items-center gap-3 w-full">
              <Avatar className="w-12 h-12 rounded-xl">
                <AvatarImage src={profile.avatarUrl || undefined} alt={profile.name} />
                <AvatarFallback className="rounded-xl bg-blue-600 text-white">
                  {getInitials(profile.name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 text-left min-w-0">
                <p className="font-medium text-gray-900 dark:text-white truncate">
                  {profile.name}
                </p>
                {(profile.cities?.length ?? 0) > 0 && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    {formatLocation(profile.cities, profile.state)}
                  </p>
                )}
                <div className="flex items-center gap-1 mt-0.5">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {rating.toLocaleString('pt-BR', {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1,
                    })}{' '}
                    · {reviewCount} avaliações
                  </span>
                </div>
              </div>
              {isOpen ? (
                <ChevronUp className="w-4 h-4 text-gray-500 dark:text-gray-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-gray-500 dark:text-gray-400" />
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
              {(profile.cities?.length ?? 0) > 0 && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-gray-400" />
                  <span className="truncate">{formatLocation(profile.cities, profile.state)}</span>
                </div>
              )}
              {specialties.length > 0 && (
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-gray-400" />
                  <span className="truncate">
                    {specialties.map(specialtyLabel).join(' · ')}
                  </span>
                </div>
              )}
            </div>

            {/* TODO Fase 2: média e nº de avaliações virão do tenant dos piscineiros. */}
            <div className="flex items-center gap-1">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span className="text-xs text-gray-600 dark:text-gray-300">
                {rating.toLocaleString('pt-BR', {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}{' '}
                · {reviewCount} avaliações
              </span>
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
