import { useState } from 'react';
import { motion } from 'motion/react';
import mountainImage from '../assets/images/mountain_kaizen_card_1789308383221.jpg';
import { TrendingUp, Sparkles, Check } from 'lucide-react';

interface KaizenMountainCardProps {
  dateString: string;
}

export function KaizenMountainCard({ dateString }: KaizenMountainCardProps) {
  // Local storage for today's 1% commitment / check
  const [isCompounded, setIsCompounded] = useState(() => {
    return localStorage.getItem(`lifeos_kaizen_compounded_${dateString}`) === 'true';
  });
  const [showFormula, setShowFormula] = useState(false);

  const toggleCompounded = () => {
    const next = !isCompounded;
    setIsCompounded(next);
    localStorage.setItem(`lifeos_kaizen_compounded_${dateString}`, String(next));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
      className="relative rounded-[2.2rem] overflow-hidden border border-white/10 bg-[var(--card-surface)] shadow-[0_20px_50px_rgba(0,0,0,0.8)] group min-h-[160px] sm:min-h-[180px] flex items-center justify-end p-6 select-none cursor-pointer"
      onClick={toggleCompounded}
      onMouseEnter={() => setShowFormula(true)}
      onMouseLeave={() => setShowFormula(false)}
      title="Click to toggle today's 1% Kaizen pledge"
    >
      {/* Background Mountain Photo */}
      <div className="absolute inset-0 z-0">
        <img
          src={mountainImage}
          alt="Dark Moody Mountains"
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
          referrerPolicy="no-referrer"
        />
        {/* Cinematic Vignette & Gradient Overlays */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-black/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07070c] via-transparent to-black/40" />
        <div className="absolute inset-0 bg-sky-950/20 mix-blend-color" />
      </div>

      {/* Top Left Tag / Status Indicator */}
      <div className="absolute top-4 left-5 z-10 flex items-center gap-2">
        <div className={`px-2.5 py-1 rounded-full text-[9px] font-mono uppercase tracking-widest font-bold flex items-center gap-1.5 transition-colors border backdrop-blur-md ${
          isCompounded 
            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.3)]' 
            : 'bg-black/40 border-white/10 text-zinc-400 group-hover:text-zinc-200'
        }`}>
          {isCompounded ? (
            <>
              <Check size={10} className="text-emerald-400" />
              <span>1% Secured</span>
            </>
          ) : (
            <>
              <Sparkles size={10} className="text-sky-400" />
              <span>Kaizen Edge</span>
            </>
          )}
        </div>
      </div>

      {/* Hover Formula / Compounding Badge */}
      <motion.div 
        animate={{ opacity: showFormula ? 1 : 0, y: showFormula ? 0 : 5 }}
        transition={{ duration: 0.2 }}
        className="absolute bottom-4 left-5 z-10 pointer-events-none hidden sm:flex items-center gap-1.5 bg-black/60 backdrop-blur-md border border-white/10 px-3 py-1 rounded-xl text-[10px] font-mono text-zinc-300"
      >
        <TrendingUp size={11} className="text-sky-400" />
        <span>1.01³⁶⁵ = 37.8x</span>
      </motion.div>

      {/* Aesthetic Handwritten Typography on the Right matching Image 3 */}
      <div className="relative z-10 flex flex-col items-end pr-2 sm:pr-4 pt-1">
        <div className="font-handwriting text-white text-3xl sm:text-4xl leading-[1.05] tracking-tight drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)] flex flex-col items-end">
          <span className="text-3xl sm:text-4xl text-white font-bold tracking-normal">1%</span>
          <span className="text-2xl sm:text-3xl text-zinc-100 font-semibold italic -mt-1">Better</span>
          <span className="text-3xl sm:text-4xl text-white font-bold -mt-1">Everyday</span>
        </div>

        {/* Curved Glowing Sky/Cyan Underline Stroke matching Image 3 */}
        <div className="mt-1 w-28 sm:w-32 h-3.5 flex justify-end">
          <svg 
            className="w-full h-full text-sky-400 drop-shadow-[0_0_10px_rgba(56,189,248,0.9)]" 
            viewBox="0 0 130 14" 
            fill="none" 
            xmlns="http://www.w3.org/2000/svg"
          >
            <path 
              d="M4 4 C 40 13, 90 12, 126 3" 
              stroke="currentColor" 
              strokeWidth="2.8" 
              strokeLinecap="round" 
            />
          </svg>
        </div>
      </div>
    </motion.div>
  );
}
