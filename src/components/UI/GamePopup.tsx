import React from 'react';
import { motion } from 'motion/react';
import { Trophy, Skull, RotateCcw, ArrowRight, Anchor } from 'lucide-react';

interface GamePopupProps {
  type: 'WIN' | 'GAMEOVER';
  score: number;
  onRestart: () => void;
  onNextLevel?: () => void;
}

const GamePopup: React.FC<GamePopupProps> = ({ type, score, onRestart, onNextLevel }) => {
  const isWin = type === 'WIN';

  return (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-6">
      <motion.div 
        initial={{ scale: 0.8, opacity: 0, y: 50 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="parchment-panel max-w-sm w-full text-center relative overflow-hidden"
      >
        {/* Pirate Decoration */}
        <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
            <Anchor size={120} className="rotate-12" />
        </div>

        <div className="relative z-10">
          <div className={`w-24 h-24 mx-auto rounded-full flex items-center justify-center mb-6 border-4 shadow-xl ${isWin ? 'bg-amber-100 border-amber-400' : 'bg-red-100 border-red-400'}`}>
            {isWin ? <Trophy className="text-amber-800" size={48} /> : <Skull className="text-red-800" size={48} />}
          </div>

          <h2 className={`text-6xl font-pirate mb-4 tracking-wider ${isWin ? 'text-amber-900' : 'text-red-900'}`}>
            {isWin ? 'VICTORY!' : 'CURSED!'}
          </h2>

          <div className="text-center mb-10 bg-wood/5 p-4 rounded-xl border border-wood/10">
            <p className="text-[10px] uppercase tracking-[0.4em] text-wood/60 font-black mb-1">YE BOUNTY</p>
            <p className="text-5xl font-pirate text-wood">{score}</p>
          </div>

          <div className="flex flex-col gap-4">
            {isWin && onNextLevel && (
              <button 
                onClick={onNextLevel}
                className="pirate-btn w-full !bg-green-700 !text-3xl"
              >
                SAIL FORWARD <ArrowRight size={24} />
              </button>
            )}
            <button 
              onClick={onRestart}
              className={`pirate-btn w-full !text-2xl ${!isWin ? '!bg-red-800' : 'opacity-80 hover:opacity-100'}`}
            >
              <RotateCcw size={20} /> {isWin ? 'STAY AWHILE' : 'FIGHT BACK'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default GamePopup;
