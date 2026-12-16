import { z } from 'zod';

// Fase 1 — contrato enxuto do perfil do piscineiro.
// Identificadores em inglês; mensagens em português (UI).
export const piscineiroProfileSchema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  phone: z.string().min(10, 'Telefone deve ter pelo menos 10 dígitos'),
  city: z.string().min(2, 'Cidade deve ter pelo menos 2 caracteres').optional().or(z.literal('')),
  state: z.string().min(2, 'Selecione o estado').optional().or(z.literal('')),
  email: z.string().email('Email inválido'),
  avatarUrl: z.string().url().optional().or(z.literal('')),
  // Várias cidades de atuação (uma UF só). Legado: coluna `city` (texto único).
  cities: z.array(z.string()).optional(),
  // Especialidades (lista fixa em @/lib/specialties).
  specialties: z.array(z.string()).optional(),
});

export type PiscineiroProfile = z.infer<typeof piscineiroProfileSchema>;
