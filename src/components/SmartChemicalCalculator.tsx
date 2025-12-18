'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FlaskConical, RefreshCw, Info, AlertTriangle, CheckCircle, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export function SmartChemicalCalculator() {
  const [isOpen, setIsOpen] = useState(false);
  
  // Inputs
  const [volume, setVolume] = useState<number | ''>('');
  const [ph, setPh] = useState<number>(7.4);
  const [alkalinity, setAlkalinity] = useState<number | ''>('');
  const [cya, setCya] = useState<number | ''>('');
  const [ignoreCya, setIgnoreCya] = useState<boolean>(true);

  // Results
  const [result, setResult] = useState<{
    value: number;
    method: 'LSI' | 'CSI';
    status: 'corrosive' | 'balanced' | 'scale';
    message: string;
  } | null>(null);

  const [dosages, setDosages] = useState<{
    product: string;
    amount: number;
    unit: string;
    amountKg?: number;
    unitKg?: string;
    amountL?: number;
    unitL?: string;
    action: string;
  }[]>([]);

  // Constants
  const TEMP_FACTOR = 0.6; // 27°C
  const HARDNESS_FACTOR = 1.9; // 200ppm
  const TDS_CONSTANT = 12.1;

  const calculate = () => {
    const alkVal = Number(alkalinity) || 0;
    const phVal = ph;
    const cyaVal = Number(cya) || 0;
    
    let adjustedAlk = alkVal;
    let method: 'LSI' | 'CSI' = 'LSI';

    if (!ignoreCya && cyaVal > 0) {
      method = 'CSI';
      // Alk_Corr = Alcalinidade - (CYA * 0.31)
      adjustedAlk = alkVal - (cyaVal * 0.31);
    }

    // Protect against log10(<=0)
    const safeAlk = adjustedAlk > 1 ? adjustedAlk : 1;
    
    // Formula: pH + 0.6 + 1.9 + log10(Alk) - 12.1
    const val = phVal + TEMP_FACTOR + HARDNESS_FACTOR + Math.log10(safeAlk) - TDS_CONSTANT;
    
    let status: 'corrosive' | 'balanced' | 'scale' = 'balanced';
    let message = "Água em equilíbrio químico. Ideal para banho e conservação dos equipamentos.";

    if (val < -0.3) {
      status = 'corrosive';
      message = "Água agressiva. Prioridade: Subir Alcalinidade para estabilizar o pH.";
    } else if (val > 0.3) {
      status = 'scale';
      message = "Água saturada. Prioridade: Reduzir pH imediatamente para evitar manchas e turbidez.";
    }

    setResult({
      value: val,
      method,
      status,
      message
    });

    // Calculate Dosages
    const volVal = Number(volume) || 0; // Agora em m³
    const newDosages = [];

    if (volVal > 0) {
      // 1. Subir Alcalinidade (se < 80ppm)
      // Meta: 120ppm
      // Fórmula do sistema: (170 * volume * (120 - atual)) / 10 (gramas)
      if (alkVal < 80) {
        const amountGrams = (170 * volVal * (120 - alkVal)) / 10;
        const amountKg = amountGrams / 1000;
        
        if (amountGrams > 0) {
          newDosages.push({
            action: 'Subir Alcalinidade',
            product: 'Bicarbonato de Sódio',
            amount: amountGrams,
            amountKg: amountKg,
            unit: 'g',
            unitKg: 'kg'
          });
        }
      }

      // 2. Baixar pH (se > 7.6)
      // Meta: 7.4
      // Fórmula do sistema: (100 * volume * (atual - 7.4)) / 0.2 (ml)
      if (phVal > 7.6) {
        const amountMl = (100 * volVal * (phVal - 7.4)) / 0.2;
        const amountL = amountMl / 1000;
        
        if (amountMl > 0) {
          newDosages.push({
            action: 'Baixar pH',
            product: 'Redutor de pH',
            amount: amountMl,
            amountL: amountL,
            unit: 'ml',
            unitL: 'L'
          });
        }
      }

      // 3. Subir pH (se < 7.2)
      // Meta: 7.4
      // Fórmula do sistema: (100 * volume * (7.4 - atual)) / 0.2 (gramas)
      if (phVal < 7.2) {
         const amountGrams = (100 * volVal * (7.4 - phVal)) / 0.2;
         const amountKg = amountGrams / 1000;
         
         if (amountGrams > 0) {
            newDosages.push({
                action: 'Subir pH',
                product: 'Barrilha Leve',
                amount: amountGrams,
                amountKg: amountKg,
                unit: 'g',
                unitKg: 'kg'
            });
         }
      }

      // 4. Baixar Alcalinidade (se > 120)
      // Meta: 100
      // Estimativa: 10ml/m3 baixa 10ppm (Ácido) -> 1ml/m3 baixa 1ppm
      if (alkVal > 120) {
          // ml = (Alk - 100) * Volume_m3
          const amountMl = (alkVal - 100) * volVal;
          const amountL = amountMl / 1000;

          if (amountMl > 0) {
             newDosages.push({
                 action: 'Baixar Alcalinidade',
                 product: 'Redutor de pH / Ácido',
                 amount: amountMl,
                 amountL: amountL,
                 unit: 'ml',
                 unitL: 'L'
             });
          }
      }
    }

    setDosages(newDosages);
  };

  useEffect(() => {
    if (alkalinity !== '' && ph) {
      calculate();
    } else {
      setResult(null);
      setDosages([]);
    }
  }, [volume, ph, alkalinity, cya, ignoreCya]);

  const handleClear = () => {
    setVolume('');
    setPh(7.4);
    setAlkalinity('');
    setCya('');
    setIgnoreCya(true);
    setResult(null);
    setDosages([]);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'corrosive': return 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800';
      case 'balanced': return 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800';
      case 'scale': return 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'corrosive': return <AlertTriangle className="h-5 w-5" />;
      case 'balanced': return <CheckCircle className="h-5 w-5" />;
      case 'scale': return <AlertCircle className="h-5 w-5" />;
      default: return <Info className="h-5 w-5" />;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="ghost" 
          className="w-full justify-start px-4 py-2 text-gray-300 dark:text-gray-400 rounded-lg hover:bg-gray-700 dark:hover:bg-gray-800 hover:text-white transition-colors h-auto"
        >
          <FlaskConical className="h-5 w-5 flex-shrink-0" />
          <span className="ml-3 truncate">Calc. Química (LSI/CSI)</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-blue-600" />
            Calculadora Química Inteligente
          </DialogTitle>
          <DialogDescription>
            Análise de equilíbrio LSI/CSI e dosagem.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-2">
          {/* Entradas */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="volume">Volume da Piscina (m³)</Label>
              <Input 
                id="volume" 
                type="number" 
                placeholder="Ex: 30" 
                value={volume} 
                onChange={(e) => setVolume(e.target.value === '' ? '' : Number(e.target.value))}
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between">
                <Label htmlFor="ph-slider">pH</Label>
                <span className="font-bold text-blue-600">{ph.toFixed(1)}</span>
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
              <div className="flex justify-between text-xs text-gray-400">
                <span>6.0</span>
                <span>7.2</span>
                <span>7.6</span>
                <span>8.4</span>
              </div>
            </div>

            <div>
              <Label htmlFor="alkalinity">Alcalinidade (ppm)</Label>
              <Input 
                id="alkalinity" 
                type="number" 
                placeholder="Ex: 100" 
                value={alkalinity} 
                onChange={(e) => setAlkalinity(e.target.value === '' ? '' : Number(e.target.value))}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cya">Ácido Cianúrico (CYA - ppm)</Label>
              <div className="flex gap-2 items-center">
                <Input 
                  id="cya" 
                  type="number" 
                  placeholder="Ex: 50" 
                  value={cya} 
                  onChange={(e) => setCya(e.target.value === '' ? '' : Number(e.target.value))}
                  disabled={ignoreCya}
                  className="flex-1"
                />
              </div>
              <div className="flex items-center space-x-2 mt-1">
                <Checkbox 
                  id="ignore-cya" 
                  checked={ignoreCya} 
                  onCheckedChange={(checked) => setIgnoreCya(checked as boolean)} 
                />
                <label
                  htmlFor="ignore-cya"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Não informar / Não utiliza (Modo LSI)
                </label>
              </div>
            </div>
          </div>

          {/* Resultados */}
          {result && (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
              <Card className={cn("border-2", getStatusColor(result.status))}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center justify-between">
                    <span>Resultado ({result.method})</span>
                    <span className="text-2xl font-bold">{result.value > 0 ? '+' : ''}{result.value.toFixed(2)}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-start gap-3">
                    <div className="mt-1">{getStatusIcon(result.status)}</div>
                    <p className="font-medium text-sm">{result.message}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Warning if no volume */}
              {result && result.status !== 'balanced' && (!volume || Number(volume) === 0) && (
                 <div className="p-3 bg-yellow-50 text-yellow-800 rounded-md text-sm border border-yellow-200 flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                    <span>Informe o volume da piscina para ver a dosagem recomendada.</span>
                 </div>
              )}

              {/* Dosagem */}
              {dosages.length > 0 && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <FlaskConical className="h-4 w-4" />
                      Dosagem Recomendada
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {dosages.map((dose, idx) => (
                      <div key={idx} className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-100 dark:border-gray-700">
                        <p className="text-xs font-semibold text-gray-500 uppercase mb-1">{dose.action}</p>
                        <div className="flex flex-col gap-1">
                          <div className="flex justify-between items-end">
                            <span className="font-medium text-gray-900 dark:text-gray-100">{dose.product}</span>
                            <div className="text-right">
                                <span className="font-bold text-blue-600 dark:text-blue-400 text-lg block">
                                    {dose.amount.toFixed(dose.unit === 'g' || dose.unit === 'ml' ? 0 : 2)} <span className="text-sm font-normal text-gray-500">{dose.unit}</span>
                                </span>
                                {(dose.amountKg || dose.amountL) && (
                                    <span className="text-sm text-gray-500 block">
                                        ou {(dose.amountKg || dose.amountL)?.toFixed(3)} {dose.unitKg || dose.unitL}
                                    </span>
                                )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
              
              {dosages.length === 0 && volume === '' && (
                 <p className="text-center text-sm text-gray-500 italic">
                   Informe o volume da piscina para ver as dosagens.
                 </p>
              )}
            </div>
          )}

          <Button variant="outline" onClick={handleClear} className="w-full">
            <RefreshCw className="mr-2 h-4 w-4" />
            Limpar Campos
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
