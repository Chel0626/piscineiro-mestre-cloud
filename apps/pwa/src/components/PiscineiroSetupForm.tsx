'use client';

import { useState, useEffect, useRef } from 'react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { X } from 'lucide-react';
import { piscineiroProfileSchema, type PiscineiroProfile } from '@/lib/schemas/piscineiroSchema';
import { brazilStates } from '@/lib/brazilStates';
import { PISCINEIRO_SPECIALTIES } from '@/lib/specialties';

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

interface CityComboboxProps {
  uf: string;
  /** Cidades já selecionadas (evita duplicar na lista e no dropdown). */
  selected: string[];
  /** Adiciona uma cidade à lista. */
  onAdd: (value: string) => void;
}

interface IbgeCity {
  id: number;
  nome: string;
}

/**
 * Combobox leve de cidade: input de texto com dropdown filtrado pelos
 * municípios da UF selecionada (API pública do IBGE). Ao selecionar/confirmar,
 * adiciona a cidade à lista (via onAdd) e limpa o input. Enquanto nenhuma UF
 * estiver selecionada, o campo fica desabilitado. Se o IBGE falhar, o usuário
 * ainda pode digitar a cidade livremente — a falha nunca bloqueia o salvamento.
 */
function CityCombobox({ uf, selected, onAdd }: CityComboboxProps) {
  const [query, setQuery] = useState('');
  const [cities, setCities] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Buscar municípios da UF selecionada.
  useEffect(() => {
    if (!uf) {
      setCities([]);
      setHasError(false);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setHasError(false);

    fetch(
      `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios`,
      { signal: controller.signal },
    )
      .then((res) => {
        if (!res.ok) throw new Error('Falha ao buscar municípios');
        return res.json() as Promise<IbgeCity[]>;
      })
      .then((data) => {
        setCities(data.map((c) => c.nome));
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setCities([]);
        setHasError(true);
      })
      .finally(() => {
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [uf]);

  // Fechar o dropdown ao clicar fora.
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const addCity = (city: string) => {
    const trimmed = city.trim();
    if (!trimmed) return;
    if (!selected.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      onAdd(trimmed);
    }
    setQuery('');
    setIsOpen(false);
  };

  const filtered = cities.filter(
    (c) =>
      c.toLowerCase().includes(query.toLowerCase()) &&
      !selected.some((s) => s.toLowerCase() === c.toLowerCase()),
  );

  const placeholder = !uf
    ? 'Selecione o estado primeiro'
    : isLoading
      ? 'Carregando municípios...'
      : 'Digite a cidade e região';

  return (
    <div className="relative" ref={containerRef}>
      <Input
        placeholder={placeholder}
        value={query}
        disabled={!uf}
        className="text-sm"
        onChange={(e) => {
          setQuery(e.target.value);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            addCity(query);
          }
        }}
        autoComplete="off"
      />
      {hasError && uf && (
        <p className="mt-1 text-xs text-muted-foreground">
          Não foi possível carregar os municípios. Você pode digitar a cidade manualmente.
        </p>
      )}
      {isOpen && uf && filtered.length > 0 && (
        <ul className="absolute z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-md border bg-popover text-popover-foreground shadow-md">
          {filtered.slice(0, 50).map((city) => (
            <li key={city}>
              <button
                type="button"
                className="flex w-full items-center px-3 py-1.5 text-left text-sm hover:bg-accent hover:text-accent-foreground"
                onClick={() => addCity(city)}
              >
                {city}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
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
      state: '',
      email,
      avatarUrl: '',
      cities: [],
      specialties: [],
    },
  });

  // Atualizar form quando initialData mudar
  useEffect(() => {
    if (initialData) {
      form.reset({
        name: initialData.name ?? '',
        phone: initialData.phone ?? '',
        city: initialData.city ?? '',
        state: initialData.state ?? '',
        email: initialData.email || email,
        avatarUrl: initialData.avatarUrl ?? '',
        cities: initialData.cities ?? [],
        specialties: initialData.specialties ?? [],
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
                <Avatar className="w-28 h-28 rounded-xl">
                  <AvatarImage src={avatarUrl || undefined} alt={name || 'Avatar'} />
                  <AvatarFallback className="rounded-xl bg-blue-600 text-white text-2xl">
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
                  name="state"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium">Estado (UF)</FormLabel>
                      <Select
                        value={field.value || ''}
                        onValueChange={(value) => {
                          field.onChange(value);
                          // Ao trocar de UF, limpa a cidade legada e as cidades selecionadas.
                          form.setValue('city', '', { shouldValidate: false, shouldDirty: true });
                          form.setValue('cities', [], { shouldValidate: false, shouldDirty: true });
                        }}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full text-sm">
                            <SelectValue placeholder="Selecione o estado" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {brazilStates.map((uf) => (
                            <SelectItem key={uf.sigla} value={uf.sigla}>
                              {uf.nome} ({uf.sigla})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="cities"
                render={({ field }) => {
                  const selectedCities = field.value ?? [];
                  return (
                    <FormItem>
                      <FormLabel className="text-sm font-medium">Cidades de atuação</FormLabel>
                      <FormControl>
                        <CityCombobox
                          uf={form.watch('state') || ''}
                          selected={selectedCities}
                          onAdd={(city) => field.onChange([...selectedCities, city])}
                        />
                      </FormControl>
                      {selectedCities.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-2">
                          {selectedCities.map((city) => (
                            <Badge key={city} variant="secondary" className="gap-1 pr-1">
                              {city}
                              <button
                                type="button"
                                aria-label={`Remover ${city}`}
                                className="ml-0.5 rounded-sm opacity-70 hover:opacity-100"
                                onClick={() =>
                                  field.onChange(selectedCities.filter((c) => c !== city))
                                }
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </Badge>
                          ))}
                        </div>
                      )}
                      <FormMessage />
                    </FormItem>
                  );
                }}
              />

              <FormField
                control={form.control}
                name="specialties"
                render={({ field }) => {
                  const selected = field.value ?? [];
                  const toggle = (value: string) =>
                    field.onChange(
                      selected.includes(value)
                        ? selected.filter((v) => v !== value)
                        : [...selected, value],
                    );
                  return (
                    <FormItem>
                      <FormLabel className="text-sm font-medium">Especialidades</FormLabel>
                      <FormControl>
                        <div className="flex flex-wrap gap-2">
                          {PISCINEIRO_SPECIALTIES.map((spec) => {
                            const isActive = selected.includes(spec.value);
                            return (
                              <Button
                                key={spec.value}
                                type="button"
                                size="sm"
                                variant={isActive ? 'default' : 'outline'}
                                onClick={() => toggle(spec.value)}
                              >
                                {spec.label}
                              </Button>
                            );
                          })}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  );
                }}
              />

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
