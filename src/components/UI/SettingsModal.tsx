
import { motion, AnimatePresence } from 'motion/react';
import { SaveManager } from '../../game/systems/SaveManager';
import { soundService } from '../../services/SoundService';
import { Volume2, VolumeX, RotateCcw, X, Info } from 'lucide-react';
import { useState } from 'react';

interface SettingsModalProps {
  onClose: () => void;
  onReset: () => void;
}

export default function SettingsModal({ onClose, onReset }: SettingsModalProps) {
  const [saveData, setSaveData] = useState(() => SaveManager.load());
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const toggleSound = () => {
    const isMuted = soundService.toggleMute();
    setSaveData(prev => ({
      ...prev,
      settings: { ...prev.settings, muted: isMuted }
    }));
    soundService.play('CLICK');
  };

  const handleReset = () => {
    SaveManager.reset();
    onReset();
    onClose();
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[200] flex items-center justify-center p-6"
    >
      <motion.div 
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        className="parchment-panel max-w-sm w-full relative"
      >
        <button 
          onClick={onClose}
          className="absolute -top-4 -right-4 w-10 h-10 bg-amber-900 text-amber-200 rounded-full flex items-center justify-center border-2 border-amber-400 shadow-xl hover:scale-110 active:scale-95 transition-all z-10"
        >
          <X size={24} />
        </button>

        <h2 className="text-4xl font-pirate text-wood mb-8 text-center uppercase tracking-widest border-b-2 border-wood/20 pb-4">
          Captain's Settings
        </h2>

        <div className="space-y-6">
          {/* Sound Toggle */}
          <div className="flex items-center justify-between p-4 bg-wood/5 rounded-xl border border-wood/10">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-200 rounded-lg">
                {saveData.settings.muted ? <VolumeX className="text-amber-800" /> : <Volume2 className="text-amber-800" />}
              </div>
              <span className="font-bold text-wood">Sound Effects</span>
            </div>
            <button 
              onClick={toggleSound}
              className={`w-14 h-8 rounded-full relative transition-colors ${saveData.settings.muted ? 'bg-slate-400' : 'bg-green-600'}`}
            >
              <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${saveData.settings.muted ? 'left-1' : 'left-7'}`} />
            </button>
          </div>

          {/* About Section */}
          <div className="p-4 bg-wood/5 rounded-xl border border-wood/10">
            <div className="flex items-center gap-3 mb-2">
              <Info className="text-amber-700" size={20} />
              <span className="font-bold text-wood">Version</span>
            </div>
            <p className="text-sm text-wood/60 font-mono">Pirate Bubbles v{SaveManager.load().version}.0.0</p>
          </div>

          {/* Danger Zone */}
          <div className="pt-6 border-t-2 border-wood/10">
            {!showResetConfirm ? (
              <button 
                onClick={() => setShowResetConfirm(true)}
                className="w-full py-4 px-6 bg-red-900/10 hover:bg-red-900/20 text-red-700 rounded-xl border border-red-900/20 flex items-center justify-center gap-3 font-bold transition-all"
              >
                <RotateCcw size={18} />
                RESET ALL PROGRESS
              </button>
            ) : (
              <div className="space-y-4 animate-in fade-in zoom-in duration-200">
                <p className="text-red-700 font-bold text-center text-sm">Walk the plank? This will erase all your treasures and levels forever!</p>
                <div className="flex gap-3">
                  <button 
                    onClick={() => setShowResetConfirm(false)}
                    className="flex-1 py-3 bg-wood/10 text-wood rounded-lg font-bold"
                  >
                    ABORT
                  </button>
                  <button 
                    onClick={handleReset}
                    className="flex-1 py-3 bg-red-700 text-white rounded-lg font-bold shadow-lg shadow-red-900/40"
                  >
                    CONFIRM
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
