'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Users, Route, Menu, Calculator } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { ProductCalculatorDialog } from './ProductCalculatorDialog';

interface BottomTabBarProps {
  onMenuClick?: () => void;
}

export function BottomTabBar({ onMenuClick }: BottomTabBarProps) {
  const pathname = usePathname();
  const { role } = useAuth();
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  
  const isWorker = role === 'worker';

  // Items de navegação - Clientes só aparece para solo/owner
  const navigationItems = [
    { 
      href: '/dashboard', 
      label: 'Dashboard', 
      icon: Home,
      shortLabel: 'Home',
      showForWorker: true
    },
    { 
      href: '/dashboard/clientes', 
      label: 'Clientes', 
      icon: Users,
      shortLabel: 'Clientes',
      showForWorker: false // Não mostra para Worker
    },
    { 
      href: '/dashboard/roteiros', 
      label: 'Roteiros', 
      icon: Route,
      shortLabel: 'Roteiros',
      showForWorker: true
    },
  ].filter(item => !isWorker || item.showForWorker);

  return (
    <>
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 md:hidden">
        <div className="grid h-16" style={{ gridTemplateColumns: `repeat(${navigationItems.length + (isWorker ? 2 : 1)}, 1fr)` }}>
          {navigationItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex flex-col items-center justify-center px-1 py-2 text-xs transition-colors',
                  isActive 
                    ? 'text-blue-600 dark:text-blue-400' 
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                )}
              >
                <item.icon className={cn(
                  'h-5 w-5 mb-1',
                  isActive && 'text-blue-600 dark:text-blue-400'
                )} />
                <span className={cn(
                  'font-medium',
                  isActive && 'text-blue-600 dark:text-blue-400'
                )}>
                  {item.shortLabel}
                </span>
              </Link>
            );
          })}
          
          {/* Calculadora aparece no footer apenas para Worker */}
          {isWorker && (
            <button
              onClick={() => setIsCalculatorOpen(true)}
              className="flex flex-col items-center justify-center px-1 py-2 text-xs text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
            >
              <Calculator className="h-5 w-5 mb-1" />
              <span className="font-medium">Calcular</span>
            </button>
          )}
          
          <button
            onClick={onMenuClick}
            className="flex flex-col items-center justify-center px-1 py-2 text-xs text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
          >
            <Menu className="h-5 w-5 mb-1" />
            <span className="font-medium">Menu</span>
          </button>
        </div>
      </div>
      
      {/* Modal da calculadora para Worker */}
      {isWorker && (
        <ProductCalculatorDialog 
          triggerButton={null}
          isOpen={isCalculatorOpen}
          onOpenChange={setIsCalculatorOpen}
        />
      )}
    </>
  );
}