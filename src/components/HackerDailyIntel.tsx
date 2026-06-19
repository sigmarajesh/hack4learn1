import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Award, CheckCircle2, ChevronRight, Compass, Shield, Terminal, Zap, BookOpen, Key, RefreshCw, Cpu, Activity, Play } from 'lucide-react';
import { User } from '../types';

interface HackerDailyIntelProps {
  currentUser: User | null;
  updateUserReputation: (addition: number) => void;
  navigateTo: (view: 'home' | 'blog_listing' | 'blog_detail' | 'profile' | 'about' | 'contact' | 'login' | 'signup' | 'admin' | 'labs') => void;
}

interface Mission {
  id: string;
  title: string;
  description: string;
  targetView: 'home' | 'labs' | 'blog_listing' | 'profile' | 'contact';
  rpReward: number;
  completedKey: string; // Key in localStorage
}

interface HackingToolUpgrade {
  id: string;
  name: string;
  description: string;
  rpCost: number;
  category: 'OFFENSIVE' | 'DEFENSIVE' | 'DECRYPTION';
  unlockedKey: string;
}

export default function HackerDailyIntel({ currentUser, updateUserReputation, navigateTo }: HackerDailyIntelProps) {
  const [activeTab, setActiveTab] = useState<'missions' | 'upgrades'>('missions');
  const [claimedMissions, setClaimedMissions] = useState<string[]>([]);
  const [unlockedUpgrades, setUnlockedUpgrades] = useState<string[]>([]);
  const [terminalLogs, setTerminalLogs] = useState<string[]>([
    'Initializing Hacker Daily Intel HUD...',
    'Synchronizing user operational credentials... OK',
    'Ready for testing.'
  ]);
  const [soundBeep, setSoundBeep] = useState(false);

  // Load mission completion status from localStorage
  const checkMissionsStatus = () => {
    try {
      const completedList: string[] = [];
      
      // 1. Analyze honeypot clicked?
      if (localStorage.getItem('labs_completed_list')?.includes('lab-')) {
        // Did lab
      }
      
      // We will read local status keys saved by user actions across the app
      const honeypotAnalyzed = localStorage.getItem('stat_honeypot_analyzed') === 'true';
      const aiConsulted = localStorage.getItem('stat_ai_consulted') === 'true';
      const blogVisited = localStorage.getItem('stat_blog_visited') === 'true';
      const commentPosted = localStorage.getItem('stat_comment_posted') === 'true';
      const labsCompleted = JSON.parse(localStorage.getItem('labs_completed_list') || '[]').length > 0;

      const currentClaims = JSON.parse(localStorage.getItem('intel_claimed_missions') || '[]');
      setClaimedMissions(currentClaims);

      const savedUpgrades = JSON.parse(localStorage.getItem('intel_unlocked_upgrades') || '[]');
      setUnlockedUpgrades(savedUpgrades);
    } catch (e) {
      console.warn('Could not restore missions status', e);
    }
  };

  useEffect(() => {
    checkMissionsStatus();
    // Poll status frequently so they see progress updating live
    const interval = setInterval(checkMissionsStatus, 1500);
    return () => clearInterval(interval);
  }, []);

  const addTerminalLog = (log: string) => {
    setTerminalLogs(prev => [...prev.slice(-4), `[${new Date().toLocaleTimeString([], { hour12: false })}] ${log}`]);
  };

  const getMissions = (): (Mission & { isDone: boolean; isClaimed: boolean })[] => {
    const honeypotAnalyzed = localStorage.getItem('stat_honeypot_analyzed') === 'true';
    const aiConsulted = localStorage.getItem('stat_ai_consulted') === 'true';
    const blogVisited = localStorage.getItem('stat_blog_visited') === 'true';
    const commentPosted = localStorage.getItem('stat_comment_posted') === 'true';
    const labsCompleted = JSON.parse(localStorage.getItem('labs_completed_list') || '[]').length > 0;

    const missions: Mission[] = [
      {
        id: 'mission-honeypot',
        title: 'Honeypot Data Analysis',
        description: 'Engage with the Live Telemetry Map on the homepage and analyze a tagged threat transaction.',
        targetView: 'home',
        rpReward: 60,
        completedKey: 'stat_honeypot_analyzed'
      },
      {
        id: 'mission-ai',
        title: 'Consult the Tactical AI',
        description: 'Initiate a dialogue prompt inside our Cyber AI Tactical Assistant drawer in the bottom right corner.',
        targetView: 'home',
        rpReward: 50,
        completedKey: 'stat_ai_consulted'
      },
      {
        id: 'mission-labs',
        title: 'Complete a Security Lab',
        description: 'Successfully decrypt a telemetry packet or bypass the SQL Login in the Security Labs page.',
        targetView: 'labs',
        rpReward: 150,
        completedKey: 'labs_solved_any' // We check labsCompleted count
      },
      {
        id: 'mission-blog',
        title: 'Study Hacker Writeups',
        description: 'Open and review a Featured Threat Intelligence report inside Security Writeups dataset.',
        targetView: 'blog_listing',
        rpReward: 40,
        completedKey: 'stat_blog_visited'
      },
      {
        id: 'mission-comment',
        title: 'Publish Tactical Advice',
        description: 'Leave an analytical feedback comment on any security writeup to support the developer peer forum.',
        targetView: 'blog_listing',
        rpReward: 80,
        completedKey: 'stat_comment_posted'
      }
    ];

    return missions.map(m => {
      let isDone = false;
      if (m.id === 'mission-honeypot') isDone = honeypotAnalyzed;
      else if (m.id === 'mission-ai') isDone = aiConsulted;
      else if (m.id === 'mission-labs') isDone = labsCompleted;
      else if (m.id === 'mission-blog') isDone = blogVisited;
      else if (m.id === 'mission-comment') isDone = commentPosted;

      return {
        ...m,
        isDone,
        isClaimed: claimedMissions.includes(m.id)
      };
    });
  };

  const claimMissionReward = (missionId: string, coins: number) => {
    if (!currentUser) {
      addTerminalLog('CLAIM ERROR: Unauthorized guest operator. Please register profiles.');
      return;
    }
    const newList = [...claimedMissions, missionId];
    setClaimedMissions(newList);
    localStorage.setItem('intel_claimed_missions', JSON.stringify(newList));
    updateUserReputation(coins);
    addTerminalLog(`MISSION SECURED: +${coins} RP transferred into core wallet.`);
    
    // Play subtle audio element or toggle flag
    setSoundBeep(true);
    setTimeout(() => setSoundBeep(false), 300);
  };

  // 4 high-value cyberpunk tools they can buy with their earned RP
  const upgradesList: HackingToolUpgrade[] = [
    {
      id: 'upgrade-proxy',
      name: 'Jump Node Proxy Chainer',
      description: 'Increases local evasion rating by wrapping network logs through 4 encrypted proxy bridges.',
      rpCost: 150,
      category: 'OFFENSIVE',
      unlockedKey: 'proc_chain_unlocked'
    },
    {
      id: 'upgrade-decoys',
      name: 'Dynamic Decoy Generator',
      description: 'Injects 500 interactive synthetic nodes into the live honeypot telemetry monitor matrix.',
      rpCost: 250,
      category: 'DEFENSIVE',
      unlockedKey: 'decoy_generator_unlocked'
    },
    {
      id: 'upgrade-worm',
      name: 'Auto SQL-I Worm Payload',
      description: 'Speeds up SQL Query injection syntax testing, highlighting vulnerabilities inside database tables instantly.',
      rpCost: 350,
      category: 'OFFENSIVE',
      unlockedKey: 'sqli_worm_unlocked'
    },
    {
      id: 'upgrade-decrypter',
      name: 'Subspace Quantum Decrypter',
      description: 'Decodes nested ROT13 cipher text and Base64 sequences in real-time inside testing logs.',
      rpCost: 450,
      category: 'DECRYPTION',
      unlockedKey: 'quantum_decrypt_unlocked'
    }
  ];

  const buyUpgrade = (upgrade: HackingToolUpgrade) => {
    if (!currentUser) {
      addTerminalLog('BUY FAILURE: Guest operators cannot secure intellectual hardware.');
      return;
    }
    if (currentUser.reputation < upgrade.rpCost) {
      addTerminalLog(`BUY FAILURE: Insufficient reputation points. Missing ${upgrade.rpCost - currentUser.reputation} RP.`);
      return;
    }

    const updated = [...unlockedUpgrades, upgrade.id];
    setUnlockedUpgrades(updated);
    localStorage.setItem('intel_unlocked_upgrades', JSON.stringify(updated));
    localStorage.setItem(upgrade.unlockedKey, 'true'); // Save state to trigger interactive tweaks in-app
    updateUserReputation(-upgrade.rpCost);
    addTerminalLog(`SUBSCRIBED MODULE: Unlocked ${upgrade.name}! Operational bonuses updated.`);

    setSoundBeep(true);
    setTimeout(() => setSoundBeep(false), 300);
  };

  const completedCount = getMissions().filter(m => m.isDone).length;
  const progressPercent = Math.round((completedCount / getMissions().length) * 100);

  return (
    <div className="bg-[#040612]/90 border border-cyan-500/20 rounded-2xl p-6 shadow-[0_0_30px_rgba(0,229,255,0.05)] relative overflow-hidden" id="hacker-daily-intel-dashboard">
      {/* Background cyber grid detail */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#00e5ff07_1px,transparent_1px),linear-gradient(to_bottom,#00e5ff07_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none" />
      <div className="absolute -top-12 -right-12 w-40 h-40 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Main Core HUD Header */}
      <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#16224f]">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <Cpu className="w-5 h-5 text-[#00e5ff] animate-pulse" />
            <span className="text-[10px] font-mono text-[#00e5ff] uppercase tracking-widest font-black">GAMIFIED ROADMAP & DAILY QUEST MODULE</span>
          </div>
          <h2 className="font-display font-black text-xl md:text-2xl text-white tracking-tight">
            Daily Intel Quests & Skill Upgrades
          </h2>
          <p className="text-xs text-gray-400 font-sans max-w-xl leading-relaxed">
            Boost your reputation rankings, secure specialized cyberware updates, and complete targeted daily intelligence operations to master the Hack4Learn systems.
          </p>
        </div>

        {/* Dynamic score standing ticker */}
        <div className="flex items-center space-x-3 bg-cyan-950/30 border border-cyan-500/20 px-4 py-2.5 rounded-xl self-start lg:self-center font-mono">
          <div className="text-right">
            <span className="block text-[9px] text-gray-500 uppercase">Operator Vault:</span>
            <span className="text-sm font-black text-white">{currentUser?.username || 'GUEST_STANDBY'}</span>
          </div>
          <div className="w-px h-8 bg-cyan-500/20" />
          <div>
            <span className="block text-[9px] text-gray-500 uppercase">RP Available:</span>
            <span className="text-sm font-black text-[#00ff66] tracking-wide">{currentUser?.reputation || 0} RP</span>
          </div>
        </div>
      </div>

      {/* Grid containing Tabs, missions lists, and interactive upgrade nodes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6 relative">
        {/* Left section: Quick Tabs + Live retro console simulator outputs */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-[#030510] border border-cyan-500/10 rounded-xl p-1.5 flex space-x-1.5">
            <button
              onClick={() => setActiveTab('missions')}
              className={`flex-1 font-mono text-xs py-2 px-3.5 rounded-lg flex items-center justify-center space-x-2 transition-all ${
                activeTab === 'missions'
                  ? 'bg-[#00e5ff]/10 text-[#00e5ff] border border-[#00e5ff]/30 font-bold'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>ACTIVE QUESTS</span>
              <span className="text-[9px] px-1.5 py-0.5 bg-cyan-500/20 rounded font-black text-cyan-200">
                {getMissions().filter(m => m.isDone && !m.isClaimed).length}
              </span>
            </button>
            <button
              onClick={() => setActiveTab('upgrades')}
              className={`flex-1 font-mono text-xs py-2 px-3.5 rounded-lg flex items-center justify-center space-x-2 transition-all ${
                activeTab === 'upgrades'
                  ? 'bg-[#00ff66]/10 text-[#00ff66] border border-[#00ff66]/30 font-bold'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>SKILL TREE</span>
              <span className="text-[9px] px-1.5 py-0.5 bg-[#00ff66]/20 rounded font-black text-[#00ff66]">
                {upgradesList.length - unlockedUpgrades.length}
              </span>
            </button>
          </div>

          {/* Mini Interactive HUD Progress tracker */}
          <div className="bg-[#030510]/80 border border-cyan-500/10 rounded-xl p-4 space-y-3.5 font-mono text-xs">
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-gray-400">DAILY MATRIX COMPLETED</span>
              <span className="text-[#00ff66] font-bold">{progressPercent}%</span>
            </div>
            
            <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden border border-white/5">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-[#00ff66] transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="text-[10px] text-gray-500 leading-relaxed space-y-1">
              <p>📍 Complete targets across the dashboard, writeups and laboratory hubs.</p>
              <p>📍 Securing all targets unlocks premium operator upgrades.</p>
            </div>
          </div>

          {/* Retro terminal output log simulator */}
          <div className="bg-[#02030a] border border-[#16224f] rounded-xl p-4 font-mono text-[10px] text-gray-400 space-y-2 text-left relative overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/5 pb-1.5 mb-1.5 text-gray-600">
              <span className="text-[9px] uppercase tracking-wider">Tactical Console Log</span>
              <span className="text-[8px] animate-pulse text-[#00ff66]">● MATRIX_OK</span>
            </div>
            <div className="space-y-1.5 min-h-[90px]">
              {terminalLogs.map((log, lidx) => (
                <div key={lidx} className="truncate">
                  <span className="text-cyan-500/70 select-none mr-1">▶</span>
                  {log}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Section: Interactive Area holding the core content */}
        <div className="lg:col-span-8">
          <AnimatePresence mode="wait">
            {activeTab === 'missions' ? (
              <motion.div
                key="missions-panel"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="space-y-3"
              >
                {getMissions().map((mission, idx) => (
                  <div
                    key={idx}
                    className={`p-4 border rounded-xl flex items-center justify-between gap-4 transition-all duration-300 ${
                      mission.isClaimed
                        ? 'bg-[#030510]/30 border-white/5 opacity-50'
                        : mission.isDone
                        ? 'bg-emerald-950/20 border-emerald-500/40 shadow-[0_0_15px_rgba(0,255,102,0.05)]'
                        : 'bg-[#070b1e]/60 border-cyan-800/20 hover:border-cyan-500/30'
                    }`}
                  >
                    <div className="flex items-start space-x-3.5 text-left flex-1 min-w-0">
                      {/* Check/Radar indicator */}
                      <div className="mt-0.5">
                        {mission.isClaimed ? (
                          <CheckCircle2 className="w-5 h-5 text-gray-600" />
                        ) : mission.isDone ? (
                          <CheckCircle2 className="w-5 h-5 text-[#00ff66] animate-bounce" />
                        ) : (
                          <div className="w-4 h-4 rounded-full border-2 border-dashed border-cyan-600/50 animate-spin mt-0.5" />
                        )}
                      </div>

                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <h4 className={`text-xs font-mono font-bold ${mission.isDone ? 'text-white' : 'text-gray-200'}`}>
                            {mission.title}
                          </h4>
                          <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold uppercase ${
                            mission.isClaimed
                              ? 'bg-gray-800/40 text-gray-500'
                              : mission.isDone
                              ? 'bg-emerald-500/20 text-[#00ff66]'
                              : 'bg-cyan-500/10 text-cyan-400'
                          }`}>
                            {mission.targetView === 'home' ? 'Dashboard' : mission.targetView === 'labs' ? 'Labs' : 'Writeups'}
                          </span>
                        </div>
                        <p className="text-xs text-gray-400 font-sans leading-relaxed">
                          {mission.description}
                        </p>
                      </div>
                    </div>

                    {/* Action interactive point */}
                    <div className="flex-none flex items-center space-x-3">
                      <div className="text-right font-mono text-xs">
                        <span className="block text-[8px] text-gray-500 uppercase">REWARD:</span>
                        <span className="text-[#00ff66] font-bold">+{mission.rpReward} RP</span>
                      </div>
                      
                      {mission.isClaimed ? (
                        <div className="px-3.5 py-1.5 bg-gray-800/40 text-gray-500 text-[10px] font-mono rounded-lg border border-white/5 cursor-not-allowed select-none">
                          CLAIMED
                        </div>
                      ) : mission.isDone ? (
                        <button
                          onClick={() => claimMissionReward(mission.id, mission.rpReward)}
                          className="px-3.5 py-1.5 bg-[#00ff66] hover:bg-[#00dd55] text-[#030510] text-[10px] font-mono font-bold rounded-lg transition-all animate-pulse shadow-[0_0_12px_rgba(0,255,102,0.3)] hover:scale-105"
                        >
                          SECURE REWARD
                        </button>
                      ) : (
                        <button
                          onClick={() => navigateTo(mission.targetView)}
                          className="px-3.5 py-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 text-[10px] font-mono rounded-lg transition-all flex items-center space-x-1"
                        >
                          <span>DEPLOY NOW</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </motion.div>
            ) : (
              <motion.div
                key="upgrades-panel"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-4"
              >
                {upgradesList.map((upgrade, idx) => {
                  const isUnlocked = unlockedUpgrades.includes(upgrade.id);
                  const canAfford = currentUser && currentUser.reputation >= upgrade.rpCost;

                  return (
                    <div
                      key={idx}
                      className={`p-4 border rounded-xl flex flex-col justify-between text-left transition-all duration-300 ${
                        isUnlocked
                          ? 'bg-emerald-950/10 border-emerald-500/30'
                          : 'bg-[#070b1e]/70 border-cyan-800/20 hover:border-cyan-500/30'
                      }`}
                    >
                      <div className="space-y-2 mb-4">
                        <div className="flex items-center justify-between">
                          <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-black ${
                            upgrade.category === 'OFFENSIVE' ? 'bg-red-500/20 text-red-400' : 'bg-cyan-500/20 text-cyan-400'
                          }`}>
                            {upgrade.category}
                          </span>
                          <span className="text-[10px] font-mono text-gray-500 font-bold uppercase">MODULE VER: v2.10</span>
                        </div>
                        <h4 className="text-xs font-mono font-extrabold text-white">{upgrade.name}</h4>
                        <p className="text-xs text-gray-400 font-sans leading-relaxed">
                          {upgrade.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-white/5">
                        <div className="font-mono text-xs">
                          <span className="block text-[8px] text-gray-500 uppercase">RP REQUIREMENT:</span>
                          <span className={`${isUnlocked ? 'text-[#00ff66]' : 'text-cyan-400'} font-bold`}>{upgrade.rpCost} RP</span>
                        </div>

                        {isUnlocked ? (
                          <div className="px-3 py-1.5 bg-emerald-500/10 text-[#00ff66] border border-emerald-500/20 text-[10px] font-mono font-bold rounded-lg flex items-center space-x-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>INSTALLED</span>
                          </div>
                        ) : (
                          <button
                            onClick={() => buyUpgrade(upgrade)}
                            disabled={!canAfford}
                            className={`px-3 py-1.5 text-[10px] font-mono font-bold rounded-lg transition-all ${
                              canAfford
                                ? 'bg-cyan-500 hover:bg-cyan-600 text-[#030510] cursor-pointer'
                                : 'bg-gray-800 text-gray-500 border border-white/5 cursor-not-allowed'
                            }`}
                          >
                            INSTALL MODULE
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
