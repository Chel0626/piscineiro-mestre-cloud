'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { IMaskInput } from 'react-imask';
import { Loader2 } from 'lucide-react';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { piscineiroProfileSchema, type PiscineiroProfile } from '@/lib/schemas/piscineiroSchema';

interface PiscineiroSetupFormProps {
  onComplete: (profile: PiscineiroProfile) => void;
  onSkip?: () => void;
  initialData?: PiscineiroProfile | null;
  isEditing?: boolean;
  email: string;
  /** Faz upload do avatar e retorna a URL pública (com cache-busting). */
  onAvatarUpload: (file: File) => Promise<string>;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

export function PiscineiroSetupForm({
  onComplete,
  onSkip,
  initialData,
  isEditing = false,
  email,
  onAvatarUpload,
}: PiscineiroSetupFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const form = useForm<PiscineiroProfile>({
    resolver: zodResolver(piscineiroProfileSchema),
    defaultValues: {
      name: '',
      phone: '',
      city: '',
      email,
      avatarUrl: '',
    },
  });

  // Atualizar form quando initialData mudar
  useEffect(() => {
    if (initialData) {
      form.reset({
        name: initialData.name ?? '',
        phone: initialData.phone ?? '',
        city: initialData.city ?? '',
        email: initialData.email || email,
        avatarUrl: initialData.avatarUrl ?? '',
      });
    }
  }, [initialData, email, form]);

  const name = form.watch('name');
  const avatarUrl = form.watch('avatarUrl');

  const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setIsUploading(true);
    try {
      const url = await onAvatarUpload(file);
      form.setValue('avatarUrl', url, { shouldValidate: true, shouldDirty: true });
    } finally {
      setIsUploading(false);
    }
  };

  const onSubmit = async (data: PiscineiroProfile) => {
    setIsSubmitting(true);
    try {
      await onComplete({ ...data, email });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white break-words">
          {isEditing ? 'Editar seu perfil profissional' : 'Complete seu perfil profissional'}
        </h1>
        <p className="text-gray-600 dark:text-gray-400 text-sm sm:text-base break-words">
          {isEditing
            ? 'Atualize suas informações profissionais'
            : 'Vamos configurar seu perfil para que seus clientes possam te conhecer melhor'}
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <Card>
            <CardHeader>
              <CardTitle className="text-base sm:text-lg break-words">Informações Básicas</CardTitle>
              <CardDescription className="text-sm break-words">
                Dados principais para identificação
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 overflow-hidden">
              {/* Foto */}
              <div className="flex flex-col items-center gap-3">
                <Avatar className="w-20 h-20">
                  <AvatarImage src={avatarUrl || undefined} alt={name || 'Avatar'} />
                  <AvatarFallback className="bg-blue-600 text-white text-lg">
                    {getInitials(name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <Button type="button" variant="outline" size="sm" disabled={isUploading} asChild>
                    <label className="cursor-pointer">
                      {isUploading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Enviando...
                        </>
                      ) : (
                        'Alterar foto'
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleAvatarChange}
                        disabled={isUploading}
                      />
                    </label>
                  </Button>
                </div>
              </div>

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium">Nome</FormLabel>
                    <FormControl>
                      <Input placeholder="Seu nome" {...field} className="text-sm" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium">Telefone</FormLabel>
                      <FormControl>
                        <IMaskInput
                          mask="(00) 00000-0000"
                          value={field.value || ''}
                          unmask={true}
                          onAccept={(value) => field.onChange(value)}
                          placeholder="(19) 99999-9999"
                          className="flex h-9 sm:h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium">Cidade de atuação</FormLabel>
                      <FormControl>
                        <Input placeholder="Sua cidade" {...field} value={field.value || ''} className="text-sm" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium">Email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        {...field}
                        value={field.value || ''}
                        readOnly
                        disabled
                        className="text-sm"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex justify-between items-center mt-6 pt-6 border-t">
            {onSkip && (
              <Button type="button" variant="outline" onClick={onSkip}>
                Pular por agora
              </Button>
            )}
            <div className="flex gap-2 ml-auto">
              <Button type="submit" disabled={isSubmitting || isUploading}>
                {isSubmitting ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Finalizar Cadastro'}
              </Button>
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
}
