import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ShoppingBag, Zap, Bomb, Target, X, Rocket, Eye } from 'lucide-react';
import { UpgradesManager } from '../../game/systems/UpgradesManager';
import { GAME_CONFIG } from '../../game/constants';

interface ShopProps {
  onClose: () => void;
  coins: number;
  setCoins: React.Dispatch<React.SetStateAction<number>>;
}

const Shop: React.FC<ShopProps> = ({ onClose, coins, setCoins }) => {
  const [tab, setTab] = useState<'BOOSTERS' | 'UPGRADES'>('BOOSTERS');
  const upgrades = UpgradesManager.getUpgrades();

  const items = [
    { id: 'fire', name: 'Fire Bubble', icon: <Zap className="text-red-500" />, price: 100, desc: 'Pierces through everything' },
    { id: 'bomb', name: 'Bomb Bubble', icon: <Bomb className="text-slate-500" />, price: 150, desc: 'Explodes a large area' },
    { id: 'rainbow', name: 'Rainbow Bubble', icon: <Target className="text-indigo-500" />, price: 200, desc: 'Matches any color' },
  ];

  const permanentUpgrades = [
    { 
      id: 'projectileSpeed',
      name: 'Projectile Speed', 
      icon: <Rocket className="text-cyan-500" />, 
      price: GAME_CONFIG.UPGRADE_COSTS.PROJECTILE_SPEED, 
      desc: 'Increases shot velocity',
      level: upgrades.projectileSpeed,
      maxLevel: 5
    },
    { 
      id: 'laserSight',
      name: 'Laser Sight', 
      icon: <Eye className="text-pink-500" />, 
      price: GAME_CONFIG.UPGRADE_COSTS.LASER_SIGHT, 
      desc: 'Extends trajectory path',
      level: upgrades.laserSight,
      maxLevel: 3
    },
  ];

  const handleBuyBooster = (price: number) => {
    if (coins >= price) {
      setCoins(prev => prev - price);
      alert("Purchase successful! Booster added to your inventory.");
    } else {
      alert("Not enough coins!");
    }
  };

  const handleUpgrade = (id: string, price: number, level: number, maxLevel: number) => {
    if (level >= maxLevel) {
      alert("Already at maximum level!");
      return;
    }
    if (coins >= price) {
      setCoins(prev => prev - price);
      if (id === 'projectileSpeed') UpgradesManager.upgradeProjectileSpeed();
      if (id === 'laserSight') UpgradesManager.upgradeLaserSight();
      alert("Upgrade successful!");
    } else {
      alert("Not enough coins!");
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-xl flex items-center justify-center p-6">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-slate-900 border border-white/10 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col max-h-[80vh]"
      >
        <div className="p-6 border-b border-white/10 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2">
            <ShoppingBag className="text-indigo-500" />
            <h2 className="text-2xl font-bold text-white">Celestial Shop</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full text-slate-400">
            <X size={24} />
          </button>
        </div>

        <div className="flex border-b border-white/5 shrink-0">
          <button 
            onClick={() => setTab('BOOSTERS')}
            className={`flex-1 py-4 font-bold text-sm transition-all ${tab === 'BOOSTERS' ? 'text-indigo-500 border-b-2 border-indigo-500' : 'text-slate-500 hover:text-white'}`}
          >
            BOOSTERS
          </button>
          <button 
            onClick={() => setTab('UPGRADES')}
            className={`flex-1 py-4 font-bold text-sm transition-all ${tab === 'UPGRADES' ? 'text-indigo-500 border-b-2 border-indigo-500' : 'text-slate-500 hover:text-white'}`}
          >
            UPGRADES
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          <div className="bg-indigo-500/10 p-4 rounded-2xl flex justify-between items-center border border-indigo-500/20 shrink-0">
            <span className="text-indigo-300 font-medium">Your Balance</span>
            <span className="text-2xl font-black text-white">{coins} 🪙</span>
          </div>

          {tab === 'BOOSTERS' ? (
            items.map((item, i) => (
              <div key={i} className="bg-white/5 p-4 rounded-2xl flex items-center gap-4 border border-white/5 hover:border-white/10 transition-all">
                <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center text-2xl">
                  {item.icon}
                </div>
                <div className="flex-1">
                  <h3 className="text-white font-bold">{item.name}</h3>
                  <p className="text-xs text-slate-400">{item.desc}</p>
                </div>
                <button 
                  onClick={() => handleBuyBooster(item.price)}
                  className="bg-indigo-600 hover:bg-indigo-500 px-4 py-2 rounded-lg font-bold text-white text-sm transition-all active:scale-95"
                >
                  {item.price}
                </button>
              </div>
            ))
          ) : (
            permanentUpgrades.map((item, i) => (
              <div key={i} className="bg-white/5 p-4 rounded-2xl flex items-center gap-4 border border-white/5 hover:border-white/10 transition-all">
                <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center text-2xl relative">
                  {item.icon}
                  <div className="absolute -bottom-1 -right-1 bg-indigo-500 text-[10px] font-black px-1 rounded">
                    Lvl {item.level}
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="text-white font-bold">{item.name}</h3>
                  <p className="text-xs text-slate-400">{item.desc}</p>
                  <div className="flex gap-1 mt-1">
                    {Array.from({ length: item.maxLevel }).map((_, idx) => (
                      <div key={idx} className={`h-1 flex-1 rounded-full ${idx < item.level ? 'bg-indigo-500' : 'bg-white/10'}`} />
                    ))}
                  </div>
                </div>
                <button 
                  onClick={() => handleUpgrade(item.id, item.price, item.level, item.maxLevel)}
                  disabled={item.level >= item.maxLevel}
                  className={`px-4 py-2 rounded-lg font-bold text-white text-sm transition-all active:scale-95 ${item.level >= item.maxLevel ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-500'}`}
                >
                  {item.level >= item.maxLevel ? 'MAX' : item.price}
                </button>
              </div>
            ))
          )}
        </div>

        <div className="p-6 bg-white/5 text-center shrink-0">
          <p className="text-xs text-slate-500">Upgrades are permanent and persist across levels!</p>
        </div>
      </motion.div>
    </div>
  );
};

export default Shop;
