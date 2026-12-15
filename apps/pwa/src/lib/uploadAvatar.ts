import { supabase } from '@/lib/supabase';

const AVATAR_BUCKET = 'diagnostics';

// Deriva a extensão a partir do nome do arquivo; faz fallback pelo MIME type.
function resolveExtension(file: File): string {
  const fromName = file.name.includes('.')
    ? file.name.split('.').pop()?.toLowerCase()
    : undefined;
  if (fromName) return fromName;

  const fromType = file.type.split('/').pop()?.toLowerCase();
  return fromType || 'png';
}

/**
 * Faz upload client-side do avatar para o bucket `diagnostics` em
 * `avatars/{userId}.<ext>` (upsert), retornando a URL pública com cache-busting.
 * Lança erro se o arquivo não for imagem ou se o upload falhar.
 */
export async function uploadAvatar(file: File, userId: string): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('O arquivo selecionado não é uma imagem.');
  }

  const ext = resolveExtension(file);
  const path = `avatars/${userId}.${ext}`;

  const { error } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, file, { upsert: true, contentType: file.type });

  if (error) throw error;

  const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path);
  return `${data.publicUrl}?v=${Date.now()}`;
}
