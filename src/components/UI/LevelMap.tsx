import React from 'react';
import { motion } from 'motion/react';
import { Anchor, Lock, Play, Compass } from 'lucide-react';

interface LevelMapProps {
  currentLevel: number;
  onSelectLevel: (level: number) => void;
}

const LevelMap: React.FC<LevelMapProps> = ({ currentLevel, onSelectLevel }) => {
  const levels = Array.from({ length: 100 }, (_, i) => i + 1);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 overflow-y-auto px-4 py-12 pb-32">
      {/* Background Pattern */}
      <div className="fixed inset-0 opacity-10 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/old-map.png')]" />
      
      <div className="max-w-xl mx-auto relative px-4">
        <header className="mb-16 text-center space-y-2">
            <motion.div 
                initial={{ scale: 0 }} 
                animate={{ scale: 1 }}
                className="inline-block p-4 bg-amber-900 rounded-full border-4 border-amber-600 mb-4"
            >
                <Compass className="text-amber-400 w-12 h-12 animate-[spin_10s_linear_infinite]" />
            </motion.div>
            <h1 className="text-6xl font-pirate text-amber-500 drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)] tracking-widest">
                PIRATE'S <span className="text-white">VOYAGE</span>
            </h1>
            <p className="text-amber-200/60 font-black tracking-[0.3em] uppercase text-[10px]">Navigate the 100 cursed islands</p>
        </header>

        <div className="relative grid grid-cols-3 sm:grid-cols-4 gap-x-4 gap-y-12">
          {levels.map((level, index) => {
            const isUnlocked = level <= currentLevel;
            const isCurrent = level === currentLevel;
            const delay = Math.min(2, index * 0.05);

            return (
              <motion.div
                key={level}
                initial={{ opacity: 0, scale: 0.5 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay }}
                className="flex flex-col items-center"
              >
                <button
                  onClick={() => isUnlocked && onSelectLevel(level)}
                  disabled={!isUnlocked}
                  className={`
                    group relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center transition-all
                    ${isUnlocked 
                      ? 'bg-amber-900 border-b-8 border-amber-950 hover:-translate-y-1 hover:border-b-[10px] active:translate-y-1 active:border-b-4 shadow-xl' 
                      : 'bg-slate-900 border-b-8 border-slate-950 grayscale'}
                    ${isCurrent ? 'ring-4 ring-amber-400 ring-offset-4 ring-offset-slate-950 scale-110' : ''}
                  `}
                >
                  <div className={`
                    text-2xl font-pirate
                    ${isUnlocked ? 'text-amber-100' : 'text-slate-600'}
                  `}>
                    {isUnlocked ? (isCurrent ? <Play fill="currentColor" /> : level) : <Lock size={20} />}
                  </div>

                  {isCurrent && (
                    <div className="absolute -top-12 animate-bounce">
                        <Anchor className="text-amber-400 fill-amber-400 w-8 h-8 drop-shadow-lg" />
                    </div>
                  )}
                </button>
                
                {isUnlocked && (
                    <div className="mt-2 flex gap-0.5">
                        {[1,2,3].map(s => (
                            <div key={s} className="w-1.5 h-1.5 rounded-full bg-yellow-500 shadow-[0_0_5px_rgba(234,179,8,0.5)]" />
                        ))}
                    </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default LevelMap;
