'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PiscineiroSetupForm } from '@/components/PiscineiroSetupForm';
import { type PiscineiroProfile } from '@/lib/schemas/piscineiroSchema';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { uploadAvatar } from '@/lib/uploadAvatar';
import { Loader2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export default function PerfilPage() {
  const router = useRouter();
  const { user, authLoading } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [currentProfile, setCurrentProfile] = useState<PiscineiroProfile | null>(null);
  const [accountType, setAccountType] = useState<string | null>(null);

  useEffect(() => {
    const loadProfile = async () => {
      if (!user) return;

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();

        if (error) throw error;

        if (data) {
          setAccountType(data.account_type ?? null);
          setCurrentProfile({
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
        }
      } catch (error) {
        console.error('Erro ao carregar perfil:', error);
        toast.error('Erro ao carregar perfil.');
      } finally {
        setIsLoading(false);
      }
    };

    if (!authLoading && user) {
      loadProfile();
    } else if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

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

  const handleProfileUpdate = async (profile: PiscineiroProfile) => {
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
        account_type: accountType ?? user.user_metadata?.account_type ?? 'owner',
        cities,
        specialties,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase.from('profiles').upsert(dbProfile);

      if (error) throw error;

      setCurrentProfile({
        name: profile.name,
        phone: profile.phone,
        city: (cities[0] ?? profile.city) ?? '',
        state: profile.state ?? '',
        email: user.email ?? '',
        avatarUrl: profile.avatarUrl ?? '',
        cities,
        specialties,
      });

      toast.success('Perfil atualizado!');
    } catch (error) {
      console.error('Erro ao atualizar perfil:', error);
      const msg = error instanceof Error ? error.message : 'Erro desconhecido';
      toast.error(`Erro ao atualizar perfil: ${msg}`);
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto" />
          <p className="text-gray-600">Carregando perfil...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 py-8">
      <div className="max-w-4xl mx-auto p-6">
        <div className="mb-6">
          <Button
            variant="outline"
            onClick={() => router.back()}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
        </div>

        <PiscineiroSetupForm
          onComplete={handleProfileUpdate}
          initialData={currentProfile}
          isEditing={true}
          email={user?.email ?? ''}
          onAvatarUpload={handleAvatarUpload}
        />
      </div>
    </div>
  );
}
