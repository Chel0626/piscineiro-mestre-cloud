'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PiscineiroSetupForm } from '@/components/PiscineiroSetupForm';
import { type PiscineiroProfile } from '@/lib/schemas/piscineiroSchema';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { uploadAvatar } from '@/lib/uploadAvatar';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function PiscineiroSetupPage() {
  const router = useRouter();
  const { user, authLoading, role } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [hasProfile, setHasProfile] = useState(false);

  useEffect(() => {
    const checkProfile = async () => {
      if (!user) return;

      // Se for worker, redireciona para o dashboard - Workers não configuram perfil individual
      if (role === 'worker') {
        router.push('/dashboard');
        return;
      }
      
      try {
        const { data, error } = await supabase
            .from('profiles')
            .select('id')
            .eq('id', user.id)
            .maybeSingle();
        
        if (data) {
          setHasProfile(true);
          // Se já tem perfil, redireciona para o dashboard
          router.push('/dashboard');
        } else {
          setHasProfile(false);
        }
      } catch (error) {
        console.error('Erro ao verificar perfil:', error);
      } finally {
        setIsLoading(false);
      }
    };

    if (!authLoading && user) {
      checkProfile();
    } else if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router, role]);

  const handleAvatarUpload = async (file: File): Promise<string> => {
    if (!user) throw new Error('Usuário não autenticado.');
    try {
      return await uploadAvatar(file, user.id);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Erro ao enviar a imagem.';
      toast.error(msg);
      throw error;
    }
  };

  const handleProfileComplete = async (profile: PiscineiroProfile) => {
    if (!user) return;

    try {
      const cities = profile.cities ?? [];
      const specialties = profile.specialties ?? [];
      const dbProfile = {
          id: user.id,
          name: profile.name,
          phone: profile.phone,
          // Legado: mantém `city` consistente com a primeira cidade da lista.
          city: (cities[0] ?? profile.city) || null,
          state: profile.state || null,
          email: user.email,
          avatar_url: profile.avatarUrl || null,
          account_type: user.user_metadata?.account_type || 'owner',
          cities,
          specialties,
          updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('profiles')
        .upsert(dbProfile);

      if (error) throw error;

      toast.success('Perfil criado com sucesso!');
      router.push('/dashboard');
    } catch (error: any) {
      console.error('Erro ao salvar perfil:', error);

      // Tenta extrair mensagem de erro de várias formas
      const msg = error?.message || error?.error_description || error?.statusText || 'Erro desconhecido';

      toast.error(`Erro ao salvar perfil: ${msg}`);
    }
  };

  const handleSkip = () => {
    router.push('/dashboard');
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto" />
          <p className="text-gray-600">Carregando...</p>
        </div>
      </div>
    );
  }

  if (hasProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto" />
          <p className="text-gray-600">Redirecionando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 py-8">
      <PiscineiroSetupForm 
        onComplete={handleProfileComplete}
        onSkip={handleSkip}
        email={user?.email ?? ''}
        onAvatarUpload={handleAvatarUpload}
      />
    </div>
  );
}