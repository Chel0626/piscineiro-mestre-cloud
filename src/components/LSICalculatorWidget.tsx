import { useState, useEffect } from 'react';
import { Droplet, Info } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

export function LSICalculatorWidget() {
  const [ph, setPh] = useState(7.4);
  const [alkalinity, setAlkalinity] = useState(100);
  const [lsi, setLsi] = useState(0);
  const [status, setStatus] = useState<'corrosive' | 'balanced' | 'scale'>('balanced');

  useEffect(() => {
    // Constantes fixas
    const TF = 0.6; // Temperatura 27°C
    const CF = 1.9; // Dureza 200ppm
    const TDS_CONST = 12.1; // TDS < 1000ppm

    // Fórmula: LSI = pH + 0.6 + 1.9 + (log10(Alcalinidade)) - 12.1
    // Proteção contra log de 0 ou negativo
    const safeAlkalinity = alkalinity > 0 ? alkalinity : 1;
    const AF = Math.log10(safeAlkalinity);
    
    const calculatedLsi = ph + TF + CF + AF - TDS_CONST;
    setLsi(calculatedLsi);

    if (calculatedLsi < -0.3) {
      setStatus('corrosive');
    } else if (calculatedLsi > 0.3) {
      setStatus('scale');
    } else {
      setStatus('balanced');
    }
  }, [ph, alkalinity]);

  const getStatusColor = () => {
    switch (status) {
      case 'corrosive': return 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800';
      case 'balanced': return 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800';
      case 'scale': return 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800';
    }
  };

  const getStatusMessage = () => {
    switch (status) {
      case 'corrosive': return 'Água Corrosiva. Risco para os equipamentos!';
      case 'balanced': return 'Água Equilibrada. Proteção ideal.';
      case 'scale': return 'Água Incrustante. Risco de manchas e calcário.';
    }
  };

  return (
    <Card className="w-full shadow-sm border-blue-100 dark:border-gray-800">
      <CardHeader className="pb-2 pt-4 px-4">
        <CardTitle className="text-sm font-bold flex items-center gap-2 text-blue-700 dark:text-blue-400">
          <Droplet className="h-4 w-4 fill-current" />
          Calculadora de Equilíbrio (LSI)
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 px-4 pb-4">
        {/* Input pH */}
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label htmlFor="ph-slider" className="text-xs font-medium text-gray-600 dark:text-gray-400">pH</Label>
            <span className="text-xs font-bold text-blue-600 dark:text-blue-400">{ph.toFixed(1)}</span>
          </div>
          <input
            id="ph-slider"
            type="range"
            min="6.0"
            max="8.4"
            step="0.1"
            value={ph}
            onChange={(e) => setPh(parseFloat(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700 accent-blue-600"
          />
          <div className="flex justify-between text-[10px] text-gray-400">
            <span>6.0</span>
            <span>7.2</span>
            <span>7.6</span>
            <span>8.4</span>
          </div>
        </div>

        {/* Input Alcalinidade */}
        <div className="space-y-2">
          <Label htmlFor="alkalinity-input" className="text-xs font-medium text-gray-600 dark:text-gray-400">Alcalinidade Total (ppm)</Label>
          <div className="relative">
            <Input
              id="alkalinity-input"
              type="number"
              value={alkalinity}
              onChange={(e) => setAlkalinity(Number(e.target.value))}
              className="h-8 text-sm pr-12"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">ppm</span>
          </div>
        </div>

        {/* Resultado */}
        <div className={cn("rounded-lg p-3 border text-center transition-colors duration-300", getStatusColor())}>
          <div className="text-2xl font-bold mb-1">{lsi.toFixed(2)}</div>
          <div className="text-xs font-medium leading-tight">
            {getStatusMessage()}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
