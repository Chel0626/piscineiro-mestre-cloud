'use client';

import { LayoutDashboard, Users, Calendar, ClipboardList, User, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

const tabs = [
  {
    icon: LayoutDashboard,
    label: "Início",
    href: "/dashboard",
  },
  {
    icon: Calendar,
    label: "Roteiros",
    href: "/dashboard/roteiros",
  },
  {
    icon: Users,
    label: "Clientes",
    href: "/dashboard/clientes",
  },
  {
    icon: ClipboardList,
    label: "Relatórios",
    href: "/dashboard/relatorios",
  },
];

export function BottomTabBar() {
  const pathname = usePathname();

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      await fetch('/api/logout', { method: 'POST' });
      window.location.href = '/login';
    } catch (error) {
      console.error('Erro ao sair:', error);
      toast.error('Erro ao sair');
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 h-16 bg-background/80 backdrop-blur-lg border-t border-border flex items-center justify-around px-2">
      {tabs.map((tab) => {
        const isActive = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "flex flex-col items-center justify-center w-full h-full gap-1 transition-colors",
              isActive ? "text-blue-600" : "text-muted-foreground hover:text-primary"
            )}
          >
            <tab.icon className={cn("h-5 w-5", isActive && "fill-current")} />
            <span className="text-[10px] font-medium">{tab.label}</span>
          </Link>
        );
      })}
      <Button
        variant="ghost"
        size="sm"
        onClick={handleLogout}
        className="flex flex-col items-center justify-center w-full h-full gap-1 text-muted-foreground hover:text-red-600 hover:bg-transparent"
      >
        <LogOut className="h-5 w-5" />
        <span className="text-[10px] font-medium">Sair</span>
      </Button>
    </div>
  );
}
