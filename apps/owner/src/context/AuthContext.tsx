'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { Tenant, AppRole } from '@piscineiro/shared';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  authLoading: boolean;
  tenant: Tenant | null;
  role: AppRole | null;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  authLoading: true,
  tenant: null,
  role: null,
});

export function AuthContextProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);

  const fetchTenant = async (userId: string) => {
    try {
      const { data: memberData, error: memberError } = await supabase
        .from('tenant_members')
        .select('role, tenant_id, tenants(*)')
        .eq('user_id', userId)
        .single();

      if (memberData) {
        setRole(memberData.role as AppRole);
        setTenant(memberData.tenants as unknown as Tenant);
      } else {
        console.log('Usuário sem tenant associado.');
        setRole(null);
        setTenant(null);
      }
    } catch (error) {
      console.error('Erro ao buscar tenant:', error);
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchTenant(session.user.id);
      }
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchTenant(session.user.id);
      } else {
        setTenant(null);
        setRole(null);
      }
      setAuthLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, session, authLoading, tenant, role }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
