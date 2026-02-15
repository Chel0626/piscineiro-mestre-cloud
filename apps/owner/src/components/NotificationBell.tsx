import { useState } from 'react';
import { Bell } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Button } from './ui/button';
import { Badge } from './ui/badge';

// Tipagem simplificada para notificação
interface Notification {
  id: string;
  title: string;
  date: string;
  read: boolean;
}

interface NotificationBellProps {
  notifications: Notification[];
  onMarkAsRead: (id: string) => void;
  onClearAll: () => void;
}

export function NotificationBell({ notifications, onMarkAsRead, onClearAll }: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" className="relative p-2">
          <Bell className="h-6 w-6 text-orange-600" />
          {unreadCount > 0 && (
            <Badge className="absolute -top-1 -right-1 bg-orange-600 text-white text-xs px-1.5 py-0.5 rounded-full">
              {unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0">
        <div className="flex items-center justify-between px-4 py-2 border-b">
          <span className="font-semibold text-orange-900">Notificações</span>
          <Button variant="ghost" size="sm" onClick={onClearAll} disabled={notifications.length === 0}>
            Limpar tudo
          </Button>
        </div>
        <div className="max-h-72 overflow-y-auto divide-y">
          {notifications.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">Nenhuma notificação</div>
          ) : (
            notifications.map(n => (
              <div key={n.id} className={`flex items-center justify-between px-4 py-3 ${n.read ? 'bg-background' : 'bg-orange-50'}`}>
                <div>
                  <div className="font-medium text-foreground text-sm">{n.title}</div>
                  <div className="text-xs text-muted-foreground">{n.date}</div>
                </div>
                {!n.read && (
                  <Button variant="outline" size="sm" onClick={() => onMarkAsRead(n.id)}>
                    Marcar como lida
                  </Button>
                )}
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
