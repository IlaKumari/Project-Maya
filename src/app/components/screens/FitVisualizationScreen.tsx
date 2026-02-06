import { useState } from 'react';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { ArrowLeft, Info, CheckCircle } from 'lucide-react';
import { Product, UserMeasurements, calculateSizeRecommendation, formatPrice } from '../../data/mockData';
import { MaleAvatar } from '../avatars/MaleAvatar';
import { FemaleAvatar } from '../avatars/FemaleAvatar';

interface FitVisualizationScreenProps {
  product: Product;
  userMeasurements: UserMeasurements;
  onContinue: () => void;
  onBack: () => void;
}

export function FitVisualizationScreen({
  product,
  userMeasurements,
  onContinue,
  onBack
}: FitVisualizationScreenProps) {
  const recommendation = calculateSizeRecommendation(userMeasurements, product);
  const [selectedSize, setSelectedSize] = useState(recommendation.recommendedSize);
  const isMale = userMeasurements.gender === 'male';

  const getFitLevel = (userMeas: number, garmentMeas: number) => {
    const diff = garmentMeas - userMeas;
    if (diff < -5) return { level: 'too-tight', label: 'Too Tight', color: 'bg-red-500', gradient: 'from-red-500/40 to-red-600/60' };
    if (diff < 0) return { level: 'snug', label: 'Snug', color: 'bg-orange-500', gradient: 'from-orange-500/40 to-orange-600/60' };
    if (diff < 5) return { level: 'perfect', label: 'Perfect', color: 'bg-primary', gradient: 'from-primary/40 to-accent/60' };
    if (diff < 10) return { level: 'relaxed', label: 'Relaxed', color: 'bg-blue-500', gradient: 'from-blue-500/40 to-blue-600/60' };
    return { level: 'loose', label: 'Loose', color: 'bg-gray-500', gradient: 'from-gray-500/40 to-gray-600/60' };
  };

  const garmentMeasurements = product.measurements[selectedSize];
  const chestFit = getFitLevel(userMeasurements.chest, garmentMeasurements.chest);
  const waistFit = getFitLevel(userMeasurements.waist, garmentMeasurements.waist);
  const hipsFit = getFitLevel(userMeasurements.hips, garmentMeasurements.hips);

  return (
    <div className="flex flex-col min-h-screen bg-[#0a0a0c] text-white">
      {/* Background Decorative Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-900/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-900/10 blur-[120px] rounded-full" />
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-[0.03]" />
      </div>

      {/* Header */}
      <div className="relative z-10 flex items-center p-6 pb-4">
        <Button
          onClick={onBack}
          variant="ghost"
          size="sm"
          className="p-2 -ml-2 text-white/70 hover:text-white hover:bg-white/10"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="ml-2 flex-1">
          <h1 className="text-xl font-bold tracking-tight">Precision Fit</h1>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="text-[10px] text-purple-400 font-bold uppercase tracking-widest">SMPL-X Enhanced</span>
            <div className="w-1 h-1 bg-purple-500 rounded-full animate-pulse" />
            <p className="text-[10px] text-white/40 uppercase tracking-widest leading-none">{product.name}</p>
          </div>
        </div>
      </div>

      {/* Avatar with Garment Overlay */}
      <div className="relative flex-1 bg-black/40 backdrop-blur-sm border-y border-white/5 overflow-hidden">
        {/* Background Grid */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:40px_40px]" />
        {/* Background Rings */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="absolute w-[280px] h-[280px] rounded-full border-2 border-purple-400/30" />
          <div className="absolute w-[360px] h-[360px] rounded-full border-2 border-purple-400/20" />
          <div className="absolute w-[440px] h-[440px] rounded-full border-2 border-blue-400/20" />
        </div>

        {/* Avatar Container */}
        <div className="relative h-full flex items-center justify-center px-6 py-8">
          <div className="relative" style={{ height: '420px', width: '280px' }}>
            {/* Render gender-based avatar - using SMPL-X settings */}
            <div className="scale-100">
              {isMale ? (
                <MaleAvatar use3D={true} modelPath="/3D/white_mesh (1).glb" measurements={userMeasurements} />
              ) : (
                <FemaleAvatar use3D={true} modelPath="/realistic_female/scene.gltf" measurements={userMeasurements} />
              )}
            </div>

            {/* Holographic Garment Overlay */}
            <div
              className={`
                absolute top-[110px] left-1/2 -translate-x-1/2 
                rounded-3xl transition-all duration-700 pointer-events-none
                ${chestFit.level === 'too-tight' ? 'bg-red-500/30 border-red-500/50 shadow-[0_0_20px_rgba(239,68,68,0.3)]' : ''}
                ${chestFit.level === 'snug' ? 'bg-orange-500/30 border-orange-500/50 shadow-[0_0_20px_rgba(249,115,22,0.3)]' : ''}
                ${chestFit.level === 'perfect' ? 'bg-purple-500/30 border-purple-400/50 shadow-[0_0_20px_rgba(168,85,247,0.3)]' : ''}
                ${chestFit.level === 'relaxed' ? 'bg-blue-500/30 border-blue-400/50 shadow-[0_0_20px_rgba(59,130,246,0.3)]' : ''}
                ${chestFit.level === 'loose' ? 'bg-gray-500/30 border-gray-400/50 shadow-[0_0_20px_rgba(156,163,175,0.3)]' : ''}
                backdrop-blur-[2px] border-2
                ${chestFit.level === 'too-tight' ? 'w-[95px] h-[145px]' : ''}
                ${chestFit.level === 'snug' ? 'w-[105px] h-[155px]' : ''}
                ${chestFit.level === 'perfect' ? 'w-[115px] h-[165px]' : ''}
                ${chestFit.level === 'relaxed' ? 'w-[130px] h-[175px]' : ''}
                ${chestFit.level === 'loose' ? 'w-[145px] h-[185px]' : ''}
              `}
            >
              <div className="absolute inset-0 overflow-hidden rounded-3xl">
                <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,rgba(255,255,255,0.1)_2px,rgba(255,255,255,0.1)_4px)] animate-scan-fast" />
              </div>
            </div>

            {/* Fit Indicators */}
            <div className="absolute -right-4 top-[120px] space-y-4">
              <div className="flex items-center gap-3 group animate-fadeIn" style={{ animationDelay: '0.2s' }}>
                <div className={`px-3 py-1 rounded-lg border border-white/10 backdrop-blur-md shadow-2xl text-[10px] font-bold text-white flex items-center gap-2 ${chestFit.color}/30`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${chestFit.color} animate-pulse`} />
                  CHEST: {chestFit.label.toUpperCase()}
                </div>
              </div>
              <div className="flex items-center gap-3 group animate-fadeIn" style={{ animationDelay: '0.4s' }}>
                <div className={`px-3 py-1 rounded-lg border border-white/10 backdrop-blur-md shadow-2xl text-[10px] font-bold text-white flex items-center gap-2 ${waistFit.color}/30`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${waistFit.color} animate-pulse`} />
                  WAIST: {waistFit.label.toUpperCase()}
                </div>
              </div>
              <div className="flex items-center gap-3 group animate-fadeIn" style={{ animationDelay: '0.6s' }}>
                <div className={`px-3 py-1 rounded-lg border border-white/10 backdrop-blur-md shadow-2xl text-[10px] font-bold text-white flex items-center gap-2 ${hipsFit.color}/30`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${hipsFit.color} animate-pulse`} />
                  HIPS: {hipsFit.label.toUpperCase()}
                </div>
              </div>
            </div>

            {/* Overall Fit Badge */}
            <div className="absolute -left-4 top-[120px]">
              <Badge
                className={`${chestFit.color} text-white px-4 py-2 text-sm shadow-lg`}
              >
                {chestFit.label === 'Perfect' ? '✓ ' : ''}{chestFit.label} Fit
              </Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Size Selector */}
      <div className="relative z-10 px-6 py-6 bg-black/60 backdrop-blur-xl border-t border-white/5">
        <div className="flex items-center justify-between mb-4">
          <p className="text-[10px] text-white/50 font-bold uppercase tracking-widest">Adjust Size</p>
          <div className="flex items-center gap-1">
            <p className="text-xl font-black text-white">{selectedSize}</p>
            <p className="text-[10px] text-purple-400 font-bold">PROFILE MATCH</p>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap justify-center">
          {product.sizes.map((size) => (
            <button
              key={size}
              onClick={() => setSelectedSize(size)}
              className={`
                px-5 py-3 rounded-xl border-2 transition-all duration-300
                ${size === selectedSize
                  ? 'border-purple-500 bg-purple-500/20 text-white font-bold'
                  : 'border-white/5 bg-white/5 text-white/40'
                }
              `}
            >
              <span className="text-sm">{size}</span>
              {size === recommendation.recommendedSize && size !== selectedSize && (
                <div className="w-1 h-1 bg-purple-400 rounded-full mx-auto mt-1" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Fit Details Grid */}
      <div className="relative z-10 px-6 pb-6 bg-black/60 backdrop-blur-xl">
        <div className="grid grid-cols-3 gap-2 p-4 bg-white/5 rounded-2xl border border-white/5">
          <div className="text-center">
            <p className="text-[9px] text-white/40 uppercase font-bold tracking-tighter mb-1">Chest</p>
            <p className={`text-sm font-bold ${chestFit.color.replace('bg-', 'text-')}`}>{garmentMeasurements.chest}cm</p>
            <p className="text-[8px] text-white/20">Ref: {userMeasurements.chest}cm</p>
          </div>
          <div className="text-center border-x border-white/5">
            <p className="text-[9px] text-white/40 uppercase font-bold tracking-tighter mb-1">Waist</p>
            <p className={`text-sm font-bold ${waistFit.color.replace('bg-', 'text-')}`}>{garmentMeasurements.waist}cm</p>
            <p className="text-[8px] text-white/20">Ref: {userMeasurements.waist}cm</p>
          </div>
          <div className="text-center">
            <p className="text-[9px] text-white/40 uppercase font-bold tracking-tighter mb-1">Hips</p>
            <p className={`text-sm font-bold ${hipsFit.color.replace('bg-', 'text-')}`}>{garmentMeasurements.hips}cm</p>
            <p className="text-[8px] text-white/20">Ref: {userMeasurements.hips}cm</p>
          </div>
        </div>

        {/* Warning Info */}
        <div className="flex items-start gap-2 mt-4 p-3 bg-purple-500/5 rounded-xl border border-purple-500/10">
          <Info className="w-4 h-4 text-purple-400 mt-0.5 flex-shrink-0" />
          <p className="text-[10px] text-purple-200/60 leading-tight">
            Precision metrics calculated via SMPL-X bone mapping. Fabric elasticity and texture physics are simulated placeholders.
          </p>
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="relative z-10 p-6 border-t border-white/5 bg-black space-y-3">
        <Button
          onClick={onContinue}
          className="w-full h-14 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold rounded-2xl shadow-2xl shadow-purple-600/20"
          size="lg"
        >
          Add to Cart & Continue
        </Button>
        <Button
          onClick={onBack}
          variant="ghost"
          className="w-full text-white/40 hover:text-white hover:bg-white/5"
        >
          View Alternative Matches
        </Button>
      </div>
    </div>
  );
}