import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { isSuperAdmin } from '@/lib/userRoles';

export interface SubscriptionState {
  hasActiveSubscription: boolean; // Se true, pode acessar o app (Free ou Pro)
  isPro: boolean; // Se true, tem recursos ilimitados
  isLoading: boolean;
  planId?: string;
  status?: string;
}

export function useSubscription(): SubscriptionState {
  const { user, authLoading } = useAuth();
  const [state, setState] = useState<SubscriptionState>({
    hasActiveSubscription: false,
    isPro: false,
    isLoading: true,
  });

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setState({ hasActiveSubscription: false, isPro: false, isLoading: false });
      return;
    }

    // Super Admin sempre tem acesso
    if (isSuperAdmin(user.uid)) {
      setState({
        hasActiveSubscription: true,
        isPro: true,
        isLoading: false,
        planId: 'super_admin',
        status: 'active'
      });
      return;
    }
    
    const subRef = doc(db, 'subscriptions', user.uid);
    
    const unsubscribe = onSnapshot(subRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        const isActive = ['active', 'trialing', 'authorized'].includes(data.status);
        const isPro = isActive && data.planId !== 'free';
        
        // Se tiver assinatura ativa (mesmo free) ou se o status for authorized
        // Consideramos que tem acesso.
        // Se o status for cancelado/expirado, talvez queiramos bloquear ou voltar pro free?
        // Vamos assumir que qualquer um pode acessar o app no modo Free, a menos que banido.
        
        setState({
          hasActiveSubscription: true, // Sempre true para permitir acesso ao modo Free
          isPro: isPro,
          isLoading: false,
          planId: data.planId || 'free',
          status: data.status
        });
      } else {
        // Sem documento de assinatura = Modo Free Implícito
        setState({
          hasActiveSubscription: true,
          isPro: false,
          isLoading: false,
          planId: 'free',
          status: 'none'
        });
      }
    }, (error) => {
      console.error("Erro ao buscar assinatura:", error);
      // Em caso de erro, libera acesso Free para não travar o usuário
      setState({ hasActiveSubscription: true, isPro: false, isLoading: false });
    });

    return () => unsubscribe();
  }, [user, authLoading]);

  return state;
}
