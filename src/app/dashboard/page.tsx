import { WeatherWidget } from '@/components/WeatherWidget';
import { TimeBasedWidget } from '@/components/TimeBasedWidget';
import { DailyRouteWidget } from '@/components/DailyRouteWidget';
import { PaymentsDueWidget } from '@/components/PaymentsDueWidget';
import { OverduePaymentsWidget } from '@/components/OverduePaymentsWidget';
import { RequestedProductsWidget } from '@/components/RequestedProductsWidget';

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <TimeBasedWidget />
      <WeatherWidget />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Roteiro e Vencimentos de Hoje */}
        <DailyRouteWidget />
        <RequestedProductsWidget />
        <PaymentsDueWidget />
      </div>

      {/* Widget de Pagamentos Vencidos - pode ocupar largura total se necessário */}
      <OverduePaymentsWidget />
    </div>
  );
}