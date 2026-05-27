import { useState, useEffect } from 'react';
import GameCanvas from './components/GameCanvas';
import LevelMap from './components/UI/LevelMap';
import Shop from './components/UI/Shop';
import GamePopup from './components/UI/GamePopup';
import SettingsModal from './components/UI/SettingsModal';
import { ShoppingBag, Calendar, Coins, Skull, Trophy, Settings } from 'lucide-react';
import { LivesManager } from './game/systems/LivesManager';
import { SaveManager, SaveData } from './game/systems/SaveManager';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameState } from './game/constants';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [saveData, setSaveData] = useState<SaveData>(() => SaveManager.load());
  const [view, setView] = useState<'MAP' | 'GAME'>('MAP');
  const [currentLevel, setCurrentLevel] = useState(saveData.currentLevel);
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [coins, setCoins] = useState(saveData.coins);
  const [lives, setLives] = useState(LivesManager.getLives());
  const [showDaily, setShowDaily] = useState(false);
  const [showMissions, setShowMissions] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  
  // Game State Management
  const [gameState, setGameState] = useState<GameState>('PLAYING');
  const [finalScore, setFinalScore] = useState(0);

  // Sync state changes to SaveManager
  useEffect(() => {
    setSaveData(prev => {
        const next = {
            ...prev,
            currentLevel,
            coins,
        };
        SaveManager.save(next);
        return next;
    });
  }, [currentLevel, coins]);

  useEffect(() => {
    const interval = setInterval(() => {
        const currentLives = LivesManager.updateRegen();
        setLives(currentLives);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleSelectLevel = (level: number) => {
    setCurrentLevel(level);
    setGameState('PLAYING');
    setView('GAME');
  };

  const handleWin = (score: number) => {
    setFinalScore(score);
    setGameState('WIN');
    const reward = 50 + Math.floor(score / 20);
    const newCoins = coins + reward;
    setCoins(newCoins);
    
    // Unlock next level and update saveData
    let nextMax = saveData.maxUnlockedLevel;
    if (currentLevel >= saveData.maxUnlockedLevel) {
      nextMax = currentLevel + 1;
    }

    setSaveData(prev => {
        const updated = { ...prev, coins: newCoins, maxUnlockedLevel: nextMax };
        SaveManager.save(updated);
        return updated;
    });
  };

  const handleGameOver = (score: number) => {
    setFinalScore(score);
    setGameState('GAMEOVER');
  };

  const handleRestart = () => {
    setGameState('PLAYING');
  };

  const handleNextLevel = () => {
      const nextLvl = currentLevel + 1;
    setCurrentLevel(nextLvl);
    setGameState('PLAYING');
  };

  const claimDaily = () => {
    const lastClaim = saveData.lastDailyClaim;
    const today = new Date().toDateString();
    if (lastClaim !== today) {
      const newCoins = coins + 100;
      setCoins(newCoins);
      setSaveData(prev => {
        const updated = { ...prev, coins: newCoins, lastDailyClaim: today };
        SaveManager.save(updated);
        return updated;
      });
      setShowDaily(false);
    }
  };

  const handleResetProgress = () => {
    const freshData = SaveManager.load();
    setSaveData(freshData);
    setCoins(freshData.coins);
    setCurrentLevel(freshData.currentLevel);
    setLives(LivesManager.getLives());
    setView('MAP');
  };

  return (
    <ErrorBoundary>
      <div className="w-full h-screen bg-[#020617] overflow-hidden font-parchment selection:bg-amber-500/30">
        
        {/* PREMIUM PIRATE HUD */}
        <div className="fixed top-0 left-0 right-0 h-20 z-40 bg-gradient-to-b from-black/80 to-transparent pointer-events-none">
          <div className="max-w-xl mx-auto h-full flex items-center justify-between px-6 pointer-events-auto">
            
            {/* Treasure Info */}
            <div className="flex items-center gap-3">
               <div className="bg-wood border-b-4 border-amber-950 p-2 px-4 rounded-xl shadow-xl flex items-center gap-3 text-white">
                  <div className="bg-amber-400 p-1.5 rounded-lg shadow-inner">
                    <Coins className="text-amber-900 w-5 h-5" />
                  </div>
                  <span className="font-pirate text-2xl tracking-widest text-amber-200">{coins}</span>
                  <button onClick={() => setIsShopOpen(true)} className="ml-2 w-6 h-6 bg-green-600 rounded-full flex items-center justify-center text-white font-black shadow-lg hover:scale-110 active:scale-95">+</button>
               </div>
            </div>

            {/* Logo/Icon */}
            <div className="absolute left-1/2 -bottom-2 -translate-x-1/2">
                <div className="bg-wood w-16 h-16 rounded-full border-4 border-amber-600 flex items-center justify-center shadow-2xl rotate-3">
                    <Skull className="text-amber-400 w-8 h-8 drop-shadow-lg" />
                </div>
            </div>

            {/* Menu Buttons */}
            <div className="flex items-center gap-3">
               <button 
                onClick={() => setShowDaily(true)}
                className="bg-wood/80 p-2.5 rounded-xl border-b-4 border-amber-950 text-amber-400 hover:brightness-125 transition-all relative"
                >
                    <Calendar size={20} />
                    {saveData.lastDailyClaim !== new Date().toDateString() && (
                        <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-black" />
                    )}
               </button>
               <button 
                onClick={() => setShowMissions(true)}
                className="bg-wood/80 p-2.5 rounded-xl border-b-4 border-amber-950 text-amber-400 hover:brightness-125 transition-all"
                >
                    <Trophy size={20} />
               </button>
               <button 
                  onClick={() => setShowSettings(true)}
                  className="bg-wood/80 p-2.5 rounded-xl border-b-4 border-amber-950 text-amber-400 hover:brightness-125 transition-all"
                >
                    <Settings size={20} />
                </button>
            </div>
          </div>
        </div>

        <div className="h-full">
          {view === 'MAP' ? (
            <LevelMap currentLevel={saveData.maxUnlockedLevel} onSelectLevel={handleSelectLevel} />
          ) : (
            <div className="relative w-full h-full">
              <button 
                onClick={() => setView('MAP')}
                className="pirate-btn absolute top-24 left-6 z-50 !py-2 !px-4 !text-lg !rounded-full opacity-80 hover:opacity-100"
              >
                ← EXIT TO SHIP
              </button>
              <GameCanvas 
                key={`${currentLevel}-${gameState === 'PLAYING'}`}
                levelId={currentLevel} 
                onWin={handleWin} 
                onGameOver={(score) => handleGameOver(score)} 
              />
            </div>
          )}
        </div>

        <AnimatePresence>
          {isShopOpen && <Shop onClose={() => setIsShopOpen(false)} coins={coins} setCoins={setCoins} />}
          
          {showSettings && <SettingsModal onClose={() => setShowSettings(false)} onReset={handleResetProgress} />}

          {(gameState === 'WIN' || gameState === 'GAMEOVER') && (
            <GamePopup 
              type={gameState} 
              score={finalScore} 
              onRestart={handleRestart} 
              onNextLevel={gameState === 'WIN' ? handleNextLevel : undefined}
            />
          )}

          {showDaily && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-6"
            >
              <motion.div 
                initial={{ scale: 0.8, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="parchment-panel max-w-sm w-full text-center"
              >
                <div className="w-24 h-24 bg-amber-200 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner border-4 border-amber-400">
                  <Calendar className="text-amber-800" size={48} />
                </div>
                <h3 className="text-5xl font-pirate mb-4 text-wood">DAILY BOUNTY</h3>
                <p className="text-wood/70 font-bold mb-8">Gather ye strength! Return every dawn for a treasure of 100 doubloons!</p>
                
                <div className="space-y-4">
                    {saveData.lastDailyClaim !== new Date().toDateString() ? (
                        <button 
                            onClick={claimDaily}
                            className="pirate-btn w-full !bg-green-700"
                        >
                            CLAIM DOUBLOONS
                        </button>
                    ) : (
                        <div className="p-4 bg-slate-900/5 rounded-xl border-2 border-slate-900/10 text-wood font-black tracking-widest italic">
                            ALREADY CLAIMED TODAY
                        </div>
                    )}
                    <button 
                        onClick={() => setShowDaily(false)}
                        className="text-wood/50 font-bold hover:text-wood transition-colors block mx-auto text-sm"
                    >
                        CLOSE SCROLL
                    </button>
                </div>
              </motion.div>
            </motion.div>
          )}

          {showMissions && (
            <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-6"
            >
                <motion.div initial={{ x: 300 }} animate={{ x: 0 }} className="parchment-panel max-w-md w-full">
                    <div className="flex justify-between items-center mb-8 border-b-2 border-wood/10 pb-4">
                        <h3 className="text-4xl font-pirate text-wood uppercase tracking-tighter">Captain's Log</h3>
                        <button onClick={() => setShowMissions(false)} className="text-wood hover:scale-110">×</button>
                    </div>
                    <div className="space-y-4">
                        {[
                            { id: 'sink', label: "Sink 50 Bubbles", progress: 24, total: 50, reward: 200 },
                            { id: 'win', label: "Win 3 Sea Battles", progress: 1, total: 3, reward: 500 },
                            { id: 'fury', label: "Use Cannon Fury", progress: 0, total: 1, reward: 100 },
                        ].map((mission) => (
                            <div key={mission.id} className="p-4 bg-wood/5 rounded-xl border border-wood/10">
                                <div className="flex justify-between mb-2">
                                    <span className="font-bold text-wood">{mission.label}</span>
                                    <span className="text-amber-700 font-black">+ {mission.reward}</span>
                                </div>
                                <div className="w-full h-3 bg-wood/10 rounded-full overflow-hidden">
                                    <div className="h-full bg-amber-600 rounded-full" style={{ width: `${(mission.progress/mission.total)*100}%` }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ErrorBoundary>
  );
}
