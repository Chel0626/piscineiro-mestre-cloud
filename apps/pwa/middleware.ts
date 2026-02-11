import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // Rotas públicas: a raiz, login e cadastro
  const isPublicPath = path === '/' || path === '/login' || path === '/signup';

  // Verifica token do Supabase (setado manualmente no login/signup)
  const token = request.cookies.get('sb-access-token')?.value;
  const refreshToken = request.cookies.get('sb-refresh-token')?.value;

  // Se tentando acessar rota protegida SEM token E SEM refresh token, vai para o login
  if (!isPublicPath && !token && !refreshToken) {
    return NextResponse.redirect(new URL('/login', request.nextUrl));
  }

  // Se tentando acessar rota pública COM token (ou refresh token), vai para o dashboard
  if (isPublicPath && (token || refreshToken)) {
    return NextResponse.redirect(new URL('/dashboard', request.nextUrl));
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/',
    '/login',
    '/signup',
    '/dashboard/:path*', // Proteger o dashboard e tudo dentro dele
  ],
};
