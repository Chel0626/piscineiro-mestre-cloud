'use client';

import { useAuth } from '@/context/AuthContext';
import { useRoutines as useSharedRoutines } from '@piscineiro/shared';

export function useRoutines() {
  const { tenant, user } = useAuth();
  return useSharedRoutines(tenant?.id, user?.id);
}
