import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Progress } from '../ui/progress';
import { Switch } from '../ui/switch';
import { Sparkles, AlertTriangle, ArrowLeft, CheckCircle } from 'lucide-react';
import { UserMeasurements } from '../../data/mockData';
import { Avatar3D } from '../avatars/Avatar3D';

type BodyType = 'slim' | 'regular' | 'athletic' | 'curvy';

interface MLFitModelScreenProps {
  inputs: {
    height: number;
    weight: number;
    gender: 'male' | 'female' | 'other';
    bodyType: BodyType;
  };
  measurements: UserMeasurements;
  confidence: number;
  warnings: string[];
  useMlAsBaseline: boolean;
  onToggleBaseline: (value: boolean) => void;
  onInputsChange: (partial: Partial<MLFitModelScreenProps['inputs']>) => void;
  onUseEstimate: () => void;
  onContinueScan: () => void;
  onBack: () => void;
}

export function MLFitModelScreen({
  inputs,
  measurements,
  confidence,
  warnings,
  useMlAsBaseline,
  onToggleBaseline,
  onInputsChange,
  onUseEstimate,
  onContinueScan,
  onBack
}: MLFitModelScreenProps) {
  const getEstimatedSize = () => {
    const { chest, waist, hips, gender } = measurements;

    const standardSizes = gender === 'male'
      ? {
        'XS': { chest: 86, waist: 76, hips: 90 },
        'S': { chest: 92, waist: 82, hips: 96 },
        'M': { chest: 98, waist: 88, hips: 102 },
        'L': { chest: 104, waist: 94, hips: 108 },
        'XL': { chest: 110, waist: 100, hips: 114 },
      }
      : {
        'XS': { chest: 82, waist: 64, hips: 90 },
        'S': { chest: 88, waist: 70, hips: 96 },
        'M': { chest: 94, waist: 76, hips: 102 },
        'L': { chest: 100, waist: 82, hips: 108 },
        'XL': { chest: 106, waist: 88, hips: 114 },
      };

    let bestSize = 'M';
    let minDiff = Infinity;

    Object.entries(standardSizes).forEach(([size, sizeMeasurements]) => {
      const chestDiff = Math.abs(sizeMeasurements.chest - chest);
      const waistDiff = Math.abs(sizeMeasurements.waist - waist);
      const hipsDiff = Math.abs(sizeMeasurements.hips - hips);
      const totalDiff = chestDiff + waistDiff + hipsDiff;

      if (totalDiff < minDiff) {
        minDiff = totalDiff;
        bestSize = size;
      }
    });

    return bestSize;
  };

  const estimatedSize = getEstimatedSize();

  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-b from-purple-50 via-pink-50 to-background">
      <div className="flex items-center p-6 pb-4">
        <Button
          onClick={onBack}
          variant="ghost"
          size="sm"
          className="p-2 -ml-2 text-primary hover:text-purple-800 hover:bg-purple-100"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="ml-2">
          <h1 className="text-foreground">ML Fit Model</h1>
          <p className="text-xs text-muted-foreground">Instant estimate from your inputs</p>
        </div>
      </div>

      <div className="px-6">
        <div className="flex items-center gap-2 mb-4">
          <Badge className="bg-gradient-to-r from-primary via-accent to-pink-600 text-white">
            <Sparkles className="w-3 h-3 mr-1" />
            Simulated ML
          </Badge>
          <span className="text-xs text-muted-foreground">Local-only, no backend</span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-white rounded-2xl shadow-sm border border-purple-100">
            <p className="text-xs text-muted-foreground mb-2">Avatar Preview</p>
            <div className="h-[220px] rounded-xl bg-gradient-to-b from-purple-50 to-white border border-purple-100 flex items-center justify-center">
              <div className="w-[140px] h-[200px]">
                <Avatar3D gender={inputs.gender} use3D={false} height="200px" />
              </div>
            </div>
          </div>

          <div className="p-4 bg-white rounded-2xl shadow-sm border border-purple-100">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary via-accent to-pink-600 text-white flex items-center justify-center">
                <CheckCircle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Estimated Size</p>
                <p className="text-xl font-bold text-primary">{estimatedSize}</p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Confidence</span>
                <span className="font-medium text-foreground">{confidence}%</span>
              </div>
              <Progress value={confidence} className="h-2" />
            </div>
          </div>
        </div>

        <div className="mt-4 p-4 bg-white rounded-2xl shadow-sm border border-purple-100">
          <p className="text-sm font-medium text-foreground mb-3">Model Inputs</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="ml-height" className="text-xs text-muted-foreground">Height (cm)</Label>
              <Input
                id="ml-height"
                type="number"
                value={inputs.height}
                min={120}
                max={220}
                onChange={(e) => onInputsChange({ height: Math.max(120, Math.min(220, Number(e.target.value) || 0)) })}
                className="border-purple-200 focus:border-primary"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ml-weight" className="text-xs text-muted-foreground">Weight (kg)</Label>
              <Input
                id="ml-weight"
                type="number"
                value={inputs.weight}
                min={35}
                max={140}
                onChange={(e) => onInputsChange({ weight: Math.max(35, Math.min(140, Number(e.target.value) || 0)) })}
                className="border-purple-200 focus:border-primary"
              />
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <Label className="text-xs text-muted-foreground">Body Type</Label>
            <div className="grid grid-cols-4 gap-2">
              {(['slim', 'regular', 'athletic', 'curvy'] as BodyType[]).map((type) => (
                <Button
                  key={type}
                  variant={inputs.bodyType === type ? 'default' : 'outline'}
                  onClick={() => onInputsChange({ bodyType: type })}
                  className={`h-10 text-xs ${
                    inputs.bodyType === type
                      ? 'bg-primary text-white'
                      : 'border-purple-200 text-primary hover:bg-purple-50'
                  }`}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </Button>
              ))}
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <Label className="text-xs text-muted-foreground">Gender Model</Label>
            <div className="grid grid-cols-3 gap-2">
              {(['male', 'female', 'other'] as const).map((gender) => (
                <Button
                  key={gender}
                  variant={inputs.gender === gender ? 'default' : 'outline'}
                  onClick={() => onInputsChange({ gender })}
                  className={`h-10 text-xs ${
                    inputs.gender === gender
                      ? 'bg-accent text-white'
                      : 'border-pink-200 text-accent hover:bg-pink-50'
                  }`}
                >
                  {gender.charAt(0).toUpperCase() + gender.slice(1)}
                </Button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 p-4 bg-white rounded-2xl shadow-sm border border-purple-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Use ML as Scan Baseline</p>
              <p className="text-xs text-muted-foreground">Carry ML estimates into the camera scan flow</p>
            </div>
            <Switch checked={useMlAsBaseline} onCheckedChange={onToggleBaseline} />
          </div>
        </div>

        <div className="mt-4 p-4 bg-purple-50 border border-purple-200 rounded-xl">
          <p className="text-sm font-medium text-foreground mb-2">Estimated Measurements</p>
          <div className="grid grid-cols-3 gap-2 text-sm">
            <div className="bg-white rounded-lg p-2 text-center">
              <p className="text-xs text-muted-foreground">Chest</p>
              <p className="font-medium text-foreground">{measurements.chest} cm</p>
            </div>
            <div className="bg-white rounded-lg p-2 text-center">
              <p className="text-xs text-muted-foreground">Waist</p>
              <p className="font-medium text-foreground">{measurements.waist} cm</p>
            </div>
            <div className="bg-white rounded-lg p-2 text-center">
              <p className="text-xs text-muted-foreground">Hips</p>
              <p className="font-medium text-foreground">{measurements.hips} cm</p>
            </div>
          </div>
        </div>

        {warnings.length > 0 && (
          <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-xl">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-yellow-700 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-yellow-900 mb-1">Notes</p>
                <ul className="text-sm text-yellow-800 space-y-1">
                  {warnings.map((warning, index) => (
                    <li key={index}>• {warning}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-auto p-6 space-y-3">
        <Button
          onClick={onUseEstimate}
          className="w-full h-12 bg-gradient-to-r from-primary via-accent to-pink-600 hover:from-purple-700 hover:via-pink-600 hover:to-pink-700 text-white"
          size="lg"
        >
          Use ML Estimate
        </Button>
        <Button
          onClick={onContinueScan}
          variant="outline"
          className="w-full h-12 border-purple-300 text-primary hover:bg-purple-50"
          size="lg"
        >
          Refine with Camera Scan
        </Button>
      </div>
    </div>
  );
}
