import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Terminal, ShieldCheck, Key, Database, Play, CheckCircle2, Award, Zap, 
  HelpCircle, ChevronRight, Check, RefreshCw, Layers, Sparkles, Filter 
} from 'lucide-react';
import { User } from '../types';
import { addLogEntry } from '../db';

interface Lab {
  id: string;
  title: string;
  category: 'WEB' | 'CRYPTO' | 'DEFENSE';
  points: number;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  desc: string;
  completed: boolean;
}

interface LabsViewProps {
  currentUser: User | null;
  onUpdateReputation: (points: number) => void;
  allPosts: any;
}

export default function LabsView({ currentUser, onUpdateReputation }: LabsViewProps) {
  const [selectedLabId, setSelectedLabId] = useState<string | null>(null);
  const [completedLabs, setCompletedLabs] = useState<string[]>(() => {
    const saved = localStorage.getItem('labs_completed_list');
    return saved ? JSON.parse(saved) : [];
  });

  // Lab 1 (SQL-I) State
  const [sqlQuery, setSqlQuery] = useState('');
  const [sqlResult, setSqlResult] = useState<any[] | null>(null);
  const [sqlMessage, setSqlMessage] = useState<string | null>(null);
  const [sqlSuccess, setSqlSuccess] = useState(false);

  // Lab 2 (Crypto Pipeline) State
  const [cryptoInput, setCryptoInput] = useState('');
  const [decodedOutput, setDecodedOutput] = useState('');
  const [cryptoSubmittedFlag, setCryptoSubmittedFlag] = useState('');
  const [cryptoError, setCryptoError] = useState(false);
  const [cryptoSuccess, setCryptoSuccess] = useState(false);

  // Lab 3 (Firewall Rules) State
  const [fwRuleProtocol, setFwRuleProtocol] = useState<'TCP' | 'UDP' | 'ICMP'>('TCP');
  const [fwRulePort, setFwRulePort] = useState<'80' | '22' | '443' | 'ALL'>('ALL');
  const [fwLimitThreshold, setFwLimitThreshold] = useState<'NONE' | '50' | '500' | '5000'>('NONE');
  const [fwAction, setFwAction] = useState<'ALLOW' | 'DROP'>('ALLOW');
  const [fwStatus, setFwStatus] = useState({
    activeThreats: 140,
    serverLoad: 92, // %
    message: 'CRITICAL ALERT: Target server is running out of thread-pool blocks. SYN Flood DDoS imminent.',
    stage: 'alert' as 'alert' | 'success' | 'failed'
  });

  const labs: Lab[] = [
    {
      id: 'lab-sql',
      title: 'SQL-Injection Auth Bypass Sandbox',
      category: 'WEB',
      points: 150,
      difficulty: 'EASY',
      desc: 'Hack the vulnerable admin search bar filter queries and leak restricted database tuples to obtain the secret flag credentials.',
      completed: completedLabs.includes('lab-sql')
    },
    {
      id: 'lab-crypto',
      title: 'Telemetry Cipher Decoding Pipeline',
      category: 'CRYPTO',
      points: 200,
      difficulty: 'MEDIUM',
      desc: 'Decode corrupted base64 string telemetry packets and analyze rotations to reconstruct the master server authentication recovery certificate.',
      completed: completedLabs.includes('lab-crypto')
    },
    {
      id: 'lab-defense',
      title: 'Blue-Team Defensive Firewall Controller',
      category: 'DEFENSE',
      points: 250,
      difficulty: 'HARD',
      desc: 'Construct secure rule parameters to isolate DDoS flood traffic while preserving genuine client connections on sensitive port routes.',
      completed: completedLabs.includes('lab-defense')
    }
  ];

  // SQL-I solver analysis helper
  useEffect(() => {
    if (selectedLabId !== 'lab-sql') return;
    const cleanQuery = sqlQuery.trim().replace(/\s+/g, ' ').toLowerCase();
    
    if (cleanQuery.includes("' or") || cleanQuery.includes("'or") || cleanQuery.includes('" or') || cleanQuery.includes('"or') || cleanQuery.includes("or '1'='1") || cleanQuery.includes("or 1=1")) {
      setSqlResult([
        { id: 1042, classification: 'SECURE_TELEMETRY', payload: 'FLAG{SQL_I_BYPASS_SUCCESS}', restricted: true, node_ip: '10.0.4.88' },
        { id: 1089, classification: 'PUBLIC_RESOURCES', payload: 'Tutorial block: pentesting 101', restricted: false, node_ip: '127.0.0.1' }
      ]);
      setSqlMessage('Database system bypassed dynamically! Restricted tuples dumped on local workspace.');
      if (!sqlSuccess) {
        setSqlSuccess(true);
      }
    } else if (sqlQuery) {
      setSqlResult([
        { id: 1089, classification: 'PUBLIC_RESOURCES', payload: `Result for query: ${sqlQuery}`, restricted: false, node_ip: '127.0.0.1' }
      ]);
      setSqlMessage('Search completed. 1 public match returned. Access denied for restricted table structures.');
      setSqlSuccess(false);
    } else {
      setSqlResult([]);
      setSqlMessage(null);
      setSqlSuccess(false);
    }
  }, [sqlQuery, selectedLabId]);

  // Crypto decoding pipeline handlers
  const handleCryptoBase64Decode = () => {
    try {
      const decoded = atob(cryptoInput.trim());
      setDecodedOutput(decoded);
    } catch {
      setDecodedOutput('ERR_DECODE_FAILED: Input string is not a valid Base64 encoded payload!');
    }
  };

  const handleCryptoRot13Decode = () => {
    const rot13 = (str: string) => {
      return str.replace(/[a-zA-Z]/g, (c) => {
        return String.fromCharCode(
          c.charCodeAt(0) + (c.toLowerCase() < 'n' ? 13 : -13)
        );
      });
    };
    setDecodedOutput(rot13(cryptoInput));
  };

  const handleCryptoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const answer = cryptoSubmittedFlag.trim();
    if (answer === 'H4cK4L3arn{Congrats_C0pl3te_Lab}') {
      setCryptoSuccess(true);
      setCryptoError(false);
    } else {
      setCryptoError(true);
      setCryptoSuccess(false);
    }
  };

  // Blue-Team Firewall Deploy Logic
  const handleDeployFirewall = () => {
    // Correct setup:
    // Protocol must be UDP or any (DDoS usually targets specific flood. Let's make rules: SYN Flood is typically TCP)
    // Target port is port 80 (HTTP Server)
    // Rate limit must be 50 or 500 (TCP rate limit, let's allow it to be 50 packets per sec to throttle SYN flood)
    // Action MUST be DROP.
    
    if (fwRuleProtocol === 'TCP' && fwRulePort === '80' && fwLimitThreshold === '50' && fwAction === 'DROP') {
      setFwStatus({
        activeThreats: 0,
        serverLoad: 8,
        message: 'MITIGATION SUCCESS: Defensive scrubbing pool active. Dynamic packet drops throttled DDoS SYN burst.',
        stage: 'success'
      });
    } else {
      setFwStatus({
        activeThreats: 180,
        serverLoad: 99,
        message: 'RULE CONFIGURATION CONFLICT: CPU threads overwhelmed. Server failed to register drop protocol. Flooding continues.',
        stage: 'failed'
      });
    }
  };

  // Reset Lab instances
  const resetLab = (labId: string) => {
    if (labId === 'lab-sql') {
      setSqlQuery('');
      setSqlResult(null);
      setSqlMessage(null);
      setSqlSuccess(false);
    } else if (labId === 'lab-crypto') {
      setCryptoInput('');
      setDecodedOutput('');
      setCryptoSubmittedFlag('');
      setCryptoError(false);
      setCryptoSuccess(false);
    } else if (labId === 'lab-defense') {
      setFwRuleProtocol('TCP');
      setFwRulePort('ALL');
      setFwLimitThreshold('NONE');
      setFwAction('ALLOW');
      setFwStatus({
        activeThreats: 140,
        serverLoad: 92,
        message: 'CRITICAL ALERT: Target server is running out of thread-pool blocks. SYN Flood DDoS imminent.',
        stage: 'alert'
      });
    }
  };

  // Trigger Completion
  const claimPoints = (labId: string, points: number) => {
    if (completedLabs.includes(labId)) return;

    const list = [...completedLabs, labId];
    setCompletedLabs(list);
    localStorage.setItem('labs_completed_list', JSON.stringify(list));

    // Dynamic state rewards
    onUpdateReputation(points);

    // Audit logs trace entry
    const emailStr = currentUser?.email || 'Anonymous Student';
    addLogEntry(
      'CTF_LAB_SOLVED',
      `User reached milestone! Solved interactive cybersecurity lab challenge: '${labId.toUpperCase()}' earning +${points} reputation.`,
      emailStr
    );
  };

  return (
    <div className="space-y-8 text-white font-sans" id="labs-view-root">
      
      {/* Visual Header */}
      <div className="bg-[#0b0f24] rounded-2xl border border-cyan-500/20 p-6 md:p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="max-w-3xl space-y-3 relative">
          <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-cyan-900/20 border border-cyan-500/30">
            <Award className="w-4 h-4 text-cyan-400" />
            <span className="text-[10px] font-mono text-cyan-300 uppercase tracking-widest font-semibold">
              Interactive Attack & Defense Sandbox
            </span>
          </div>
          <h2 className="text-3xl md:text-4xl font-display font-extrabold tracking-tight">
            Cyber Threat Training Intelligence Labs
          </h2>
          <p className="text-sm text-gray-400 font-sans leading-relaxed">
            Hone your practical penetration testing and defense configuration credentials inside our fully interactive network matrix. Successfully complete training targets to generate live badges and increase your global reputational standing from <span className="text-[#00ff66]">STUDENT</span> to certified <span className="text-cyan-400 font-bold">CYBER THREAT INTELLIGENCE ANALYST</span>. 
          </p>
        </div>

        {/* Mini stats tracker */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-6 border-t border-cyan-500/10 font-mono text-xs">
          <div>
            <span className="text-gray-500 text-[10px] block">Global Reputation</span>
            <span className="text-base font-extrabold text-[#00ff66]">{currentUser?.reputation || 0} PTS</span>
          </div>
          <div>
            <span className="text-gray-500 text-[10px] block">Labs Completed</span>
            <span className="text-base font-extrabold text-white">{completedLabs.length} / 3</span>
          </div>
          <div>
            <span className="text-gray-500 text-[10px] block">Rank Standing</span>
            <span className="text-base font-extrabold text-cyan-400">
              {completedLabs.length === 3 ? "Certified Specialist" :
               completedLabs.length === 2 ? "Advanced Analyst" :
               completedLabs.length === 1 ? "Initiate" : "Recruit"}
            </span>
          </div>
          <div>
            <span className="text-gray-500 text-[10px] block">Training Active</span>
            <span className="text-base font-extrabold text-emerald-400 flex items-center space-x-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>LIVE INTERACTIVE</span>
            </span>
          </div>
        </div>
      </div>

      {/* Grid of Labs & Selected Display */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Lab select selection cards */}
        <div className="lg:col-span-4 space-y-4">
          <div className="font-mono text-xs text-gray-400 uppercase tracking-wider pl-1 flex items-center space-x-2">
            <Terminal className="w-4 h-4 text-cyan-400" />
            <span>Select Active Training Module</span>
          </div>

          <div className="space-y-3">
            {labs.map((lab) => {
              const isSelected = selectedLabId === lab.id;
              
              let diffColor = "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
              if (lab.difficulty === 'MEDIUM') diffColor = "text-yellow-400 bg-yellow-500/10 border-yellow-500/20";
              if (lab.difficulty === 'HARD') diffColor = "text-red-400 bg-red-500/10 border-red-500/20";

              return (
                <button
                  key={lab.id}
                  onClick={() => setSelectedLabId(lab.id)}
                  className={`w-full text-left p-4.5 rounded-xl border transition-all relative overflow-hidden flex flex-col justify-between ${
                    isSelected
                      ? 'bg-slate-900 border-cyan-500 shadow-[0_0_15px_rgba(0,180,255,0.15)] bg-gradient-to-r from-slate-900 to-[#10173a]'
                      : 'bg-[#0b0f24]/80 border-white/5 hover:border-cyan-500/30'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2 w-full">
                    <span className={`px-2 py-0.5 rounded text-[8px] font-bold font-mono tracking-wider border ${diffColor}`}>
                      {lab.difficulty}
                    </span>
                    <span className="text-[10px] font-mono text-[#00ff66] font-bold">+{lab.points} PTS</span>
                  </div>

                  <h3 className="font-semibold text-sm text-white mt-2.5 font-display line-clamp-1">
                    {lab.title}
                  </h3>
                  <p className="text-[11px] text-gray-400 font-sans mt-1 line-clamp-2">
                    {lab.desc}
                  </p>

                  <div className="flex items-center justify-between mt-4 border-t border-white/5 pt-3 w-full">
                    <span className="text-[9px] font-mono text-gray-500 uppercase">CATEGORY: {lab.category}</span>
                    
                    {lab.completed ? (
                      <span className="flex items-center space-x-1 text-emerald-400 text-[10px] font-mono font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>COMPLETED</span>
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono text-cyan-400 flex items-center space-x-1 group hover:text-cyan-300">
                        <span>LAUNCH</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Interactive Playground Terminal */}
        <div className="lg:col-span-8">
          <AnimatePresence mode="wait">
            {selectedLabId ? (
              <motion.div
                key={selectedLabId}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="bg-[#0b0f24] rounded-2xl border border-cyan-500/20 shadow-2xl overflow-hidden relative min-h-[460px] flex flex-col justify-between"
              >
                {/* Active Sandboxed Environment Topbar decoration */}
                <div className="bg-slate-950 px-4 py-3 border-b border-cyan-500/10 flex items-center justify-between font-mono text-[10px]">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                    <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
                    <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
                    <span className="text-gray-500 pl-2">|</span>
                    <span className="text-[#00efff] font-semibold flex items-center space-x-1">
                      <Terminal className="w-3.5 h-3.5 animate-pulse text-[#00ff66]" />
                      <span>H4L_SANDBOX_STATION://localhost/sandbox/{selectedLabId}</span>
                    </span>
                  </div>
                  <button
                    onClick={() => resetLab(selectedLabId)}
                    className="text-gray-400 hover:text-white transition-colors flex items-center space-x-1 font-bold"
                  >
                    <RefreshCw className="w-3 h-3 text-cyan-400" />
                    <span>RESET GATE</span>
                  </button>
                </div>

                {/* Main Interactive Workspaces */}
                <div className="p-6 flex-grow">
                  
                  {/* LAB 1: SQL-I bypass simulation view */}
                  {selectedLabId === 'lab-sql' && (
                    <div className="space-y-5">
                      <div className="space-y-2">
                        <h4 className="font-bold text-base text-cyan-300 flex items-center space-x-1.5">
                          <Database className="w-4 h-4 text-cyan-400" />
                          <span>Vulnerable Search Engine Payload Tester</span>
                        </h4>
                        <p className="text-xs text-gray-400 leading-relaxed">
                          The search fields on this simulation bypass validation and append raw input strings to the backend directory query. Bypassing authentication variables triggers column leakage. Utilize an inline SQL payload logic injection syntax (e.g. <code className="text-[#00ff66] font-mono px-1 bg-slate-950 font-bold">' OR 1=1 --</code>) to leak the secret restricted tuple containing the flag.
                        </p>
                      </div>

                      {/* Code Terminal Mockup of Server Query SQL */}
                      <div className="rounded-lg bg-slate-950 border border-white/5 p-3.5 font-mono text-[11px] text-gray-400 space-y-1 overflow-x-auto">
                        <div className="text-gray-500">// SERVER BACKEND QUERY LOGIC STRUCTURE:</div>
                        <div>
                          <span className="text-cyan-400">SELECT</span> * <span className="text-cyan-400">FROM</span> cve_database <span className="text-cyan-400">WHERE</span> classification = <span className="text-amber-300">'PUBLIC'</span>
                        </div>
                        <div>
                          <span className="text-cyan-400">AND</span> search_term <span className="text-cyan-400">LIKE</span> <span className="text-[#00ff66] font-bold">'{sqlQuery || "USER_INPUT"}'</span>;
                        </div>
                      </div>

                      {/* Search Bar Input */}
                      <div className="space-y-2">
                        <label htmlFor="sql-input-box" className="block text-[11px] font-mono text-gray-400 uppercase tracking-wide">Enter Exploiter Search Payload:</label>
                        <div className="relative">
                          <input
                            id="sql-input-box"
                            type="text"
                            value={sqlQuery}
                            onChange={(e) => setSqlQuery(e.target.value)}
                            placeholder="Type payload... e.g. ' OR 1=1 --"
                            className="w-full bg-slate-950 border border-cyan-500/20 hover:border-cyan-500/40 focus:border-cyan-400 rounded-lg py-2.5 pl-3 pr-10 font-mono text-xs focus:outline-none transition-colors"
                          />
                          <div className="absolute top-2.5 right-3">
                            <Play className="w-4 h-4 text-cyan-400 animate-pulse" />
                          </div>
                        </div>
                      </div>

                      {/* SQL Query Results output */}
                      <div className="space-y-1.5 font-mono">
                        <span className="text-[10px] text-gray-500 uppercase tracking-wider block">Target Database JSON Table Dump :</span>
                        
                        <div className="bg-[#030510] border border-cyan-500/10 rounded-lg p-4 min-h-[120px] max-h-56 overflow-y-auto text-xs space-y-3">
                          {sqlMessage && (
                            <div className={`p-2.5 rounded border text-[11px] flex items-center space-x-1.5 ${
                              sqlSuccess ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-400' : 'bg-blue-950/20 border-blue-500/20 text-cyan-400'
                            }`}>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span>{sqlMessage}</span>
                            </div>
                          )}

                          {sqlResult && sqlResult.length > 0 ? (
                            <pre className="text-[#00ff66] font-semibold text-[10px] leading-relaxed whitespace-pre overflow-x-auto">
                              {JSON.stringify(sqlResult, null, 2)}
                            </pre>
                          ) : (
                            <div className="text-gray-600 text-center py-6">
                              No records parsed. Input a valid search term or injection string to fetch query rows.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* LAB 2: Cryptographic Decryption pipelining view */}
                  {selectedLabId === 'lab-crypto' && (
                    <div className="space-y-5">
                      <div className="space-y-2">
                        <h4 className="font-bold text-base text-[#00ff66] flex items-center space-x-1.5">
                          <Key className="w-4 h-4 text-emerald-400" />
                          <span>Interactive Cipher Pipelines</span>
                        </h4>
                        <p className="text-xs text-gray-400 leading-relaxed">
                          We captured a corrupted string cipher being broadcast from a command server: <code className="text-[#00ff66] font-mono px-1 bg-slate-950 font-bold">SDRjSzRMM2FybntDMG5ncmF0c19DMHBsM3RlX0xhYn0=</code>. You must use the pipeline toolbox below to decode this string to extract the real authentication flag, then submit your answer!
                        </p>
                      </div>

                      {/* Pipeline Deck */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        
                        {/* Decoder input */}
                        <div className="space-y-3 flex flex-col justify-between">
                          <div className="space-y-1.5">
                            <label htmlFor="crypto-box" className="block text-[11px] font-mono text-gray-400 uppercase tracking-wide">Workbench Decryption Buffer:</label>
                            <textarea
                              id="crypto-box"
                              value={cryptoInput}
                              onChange={(e) => setCryptoInput(e.target.value)}
                              rows={3}
                              placeholder="Paste ciphertext block here..."
                              className="w-full bg-slate-950 border border-white/5 focus:border-cyan-400 rounded-lg p-2.5 font-mono text-xs focus:outline-none transition-colors"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={handleCryptoBase64Decode}
                              className="px-3 py-2 bg-cyan-600 hover:bg-cyan-500 font-mono text-[10px] font-bold rounded-lg border border-cyan-400 tracking-wider transition-colors"
                            >
                              BASE64 DECODE
                            </button>
                            <button
                              type="button"
                              onClick={handleCryptoRot13Decode}
                              className="px-3 py-2 bg-yellow-600/20 hover:bg-yellow-600/35 font-mono text-[10px] font-bold text-yellow-500 rounded-lg border border-yellow-500/20 tracking-wider transition-colors"
                            >
                              ROT13 CYCLER
                            </button>
                          </div>
                        </div>

                        {/* Decoder Output */}
                        <div className="bg-slate-950/80 p-3.5 rounded-lg border border-white/5 flex flex-col justify-between min-h-[140px]">
                          <div>
                            <span className="text-[10px] text-gray-500 uppercase tracking-wider block font-mono">Decrypted Output Terminal:</span>
                            <div className="font-mono text-xs text-white break-all whitespace-pre-wrap mt-2 select-all select-none">
                              {decodedOutput || <span className="text-gray-600 font-sans italic">Select cipher functions on the left to process buffer string.</span>}
                            </div>
                          </div>

                          {decodedOutput && (
                            <button
                              onClick={() => {
                                setCryptoSubmittedFlag(decodedOutput.trim());
                                setDecodedOutput('');
                              }}
                              className="mt-3 text-right text-[10px] text-cyan-400 underline font-mono hover:text-cyan-300 transition-colors uppercase self-end font-semibold cursor-pointer"
                            >
                              Copy output to submission
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Flag Submission Bar */}
                      <form onSubmit={handleCryptoSubmit} className="space-y-2 border-t border-white/5 pt-4">
                        <label htmlFor="crypto-answer" className="block text-[11px] font-mono text-gray-400 uppercase tracking-wide">Submit Decrypted Flag Token:</label>
                        <div className="flex gap-3">
                          <input
                            id="crypto-answer"
                            type="text"
                            value={cryptoSubmittedFlag}
                            onChange={(e) => setCryptoSubmittedFlag(e.target.value)}
                            placeholder="Enter flag... e.g. H4cK4L3arn{...}"
                            className="flex-grow bg-slate-950 border border-white/5 focus:border-[#00ff66] rounded-lg py-2.5 px-3 font-mono text-xs focus:outline-none transition-colors"
                          />
                          <button
                            type="submit"
                            className="bg-emerald-600 hover:bg-emerald-500 border border-emerald-400 font-mono text-xs font-bold uppercase tracking-wider px-5 rounded-lg transition-colors cursor-pointer"
                          >
                            VERIFY
                          </button>
                        </div>

                        {cryptoError && (
                          <div className="text-xs text-red-400 font-mono flex items-center space-x-1.5 bg-red-950/10 border border-red-500/20 p-2 rounded-lg mt-2">
                            <HelpCircle className="w-4 h-4 text-red-400 animate-pulse" />
                            <span>INVALID TARGET DECODE: The decrypted string submitted does not match the master root flag signature. Double check characters!</span>
                          </div>
                        )}
                      </form>
                    </div>
                  )}

                  {/* LAB 3: Defensive Firewall configuration view */}
                  {selectedLabId === 'lab-defense' && (
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-base text-red-400 flex items-center space-x-1.5">
                            <Layers className="w-4 h-4 text-red-400" />
                            <span>Blue-Team Router Rule Architect</span>
                          </h4>
                          <span className={`px-2 py-0.5 rounded font-mono text-[9px] font-bold animate-pulse ${
                            fwStatus.serverLoad > 85 ? 'bg-red-500/10 border border-red-500/30 text-red-400' : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                          }`}>
                            SERVER STACK LOAD: {fwStatus.serverLoad}%
                          </span>
                        </div>
                        <p className="text-xs text-gray-400 leading-relaxed">
                          A rogue shell server is flooding the platform port <code className="text-white">80</code> with a TCP SYN Packet storm, threatening to crash the learning nodes. Build and implement a custom ingress screening filter rule to drop these flooding TCP requests!
                        </p>
                      </div>

                      {/* Live Load Visualized Graphics */}
                      <div className="bg-slate-950 p-4 rounded-xl border border-white/5 p-4 space-y-3 font-mono text-[10px]">
                        <div className="flex justify-between text-gray-400">
                          <span>INBOUND RISK PATH: TCP SYN PACKETS</span>
                          <span>ACTIVE THREAT FLOW: {fwStatus.activeThreats} packets/sec</span>
                        </div>

                        {/* Interactive dynamic slider visual */}
                        <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden border border-white/5">
                          <motion.div
                            className={`h-full bg-gradient-to-r ${fwStatus.stage === 'success' ? 'from-emerald-500 to-green-400' : 'from-yellow-500 to-red-500'}`}
                            initial={{ width: "0%" }}
                            animate={{ width: `${fwStatus.serverLoad}%` }}
                            transition={{ duration: 0.6 }}
                          />
                        </div>

                        <div className={`p-2 rounded text-[10px] italic ${
                          fwStatus.stage === 'success' ? 'bg-emerald-950/20 text-emerald-400 border border-emerald-500/10' :
                          fwStatus.stage === 'failed' ? 'bg-red-950/20 text-red-400 border border-red-500/20' :
                          'bg-yellow-950/10 text-yellow-500 border border-yellow-500/10'
                        }`}>
                          {fwStatus.message}
                        </div>
                      </div>

                      {/* Core Rule Builder Dashboard Form */}
                      <div className="bg-slate-950/60 p-4 rounded-xl border border-cyan-500/10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono">
                        
                        {/* Selector 1 */}
                        <div className="space-y-1.5">
                          <label htmlFor="fw-protocol" className="text-gray-500 text-[10px] block uppercase tracking-wider">Screening Protocol:</label>
                          <select
                            id="fw-protocol"
                            value={fwRuleProtocol}
                            onChange={(e: any) => setFwRuleProtocol(e.target.value)}
                            className="w-full bg-[#030510] border border-white/5 rounded p-2 text-white font-mono focus:outline-none focus:border-cyan-500"
                          >
                            <option value="TCP">TCP</option>
                            <option value="UDP">UDP (UDP Decoy)</option>
                            <option value="ICMP">ICMP (Ping Screening)</option>
                          </select>
                        </div>

                        {/* Selector 2 */}
                        <div className="space-y-1.5">
                          <label htmlFor="fw-port" className="text-gray-500 text-[10px] block uppercase tracking-wider">Screening Port:</label>
                          <select
                            id="fw-port"
                            value={fwRulePort}
                            onChange={(e: any) => setFwRulePort(e.target.value)}
                            className="w-full bg-[#030510] border border-white/5 rounded p-2 text-white font-mono focus:outline-none focus:border-cyan-500"
                          >
                            <option value="ALL">ALL PORTS</option>
                            <option value="80">HTTP Port 80</option>
                            <option value="22">SSH Port 22</option>
                            <option value="443">HTTPS Port 443</option>
                          </select>
                        </div>

                        {/* Selector 3 */}
                        <div className="space-y-1.5">
                          <label htmlFor="fw-threshold" className="text-gray-500 text-[10px] block uppercase tracking-wider">Rate Threshold:</label>
                          <select
                            id="fw-threshold"
                            value={fwLimitThreshold}
                            onChange={(e: any) => setFwLimitThreshold(e.target.value)}
                            className="w-full bg-[#030510] border border-white/5 rounded p-2 text-white font-mono focus:outline-none focus:border-cyan-500"
                          >
                            <option value="NONE">NO LIMITATION</option>
                            <option value="50">&gt; 50 packets/sec</option>
                            <option value="500">&gt; 500 packets/sec</option>
                            <option value="5000">&gt; 5000 packets/sec</option>
                          </select>
                        </div>

                        {/* Selector 4 */}
                        <div className="space-y-1.5">
                          <label htmlFor="fw-action" className="text-gray-500 text-[10px] block uppercase tracking-wider">Filter Action:</label>
                          <select
                            id="fw-action"
                            value={fwAction}
                            onChange={(e: any) => setFwAction(e.target.value)}
                            className="w-full bg-[#030510] border border-white/5 rounded p-2 text-white font-mono focus:outline-none focus:border-cyan-500"
                          >
                            <option value="ALLOW">ALLOW PACKET</option>
                            <option value="DROP">DROP PACKET</option>
                          </select>
                        </div>

                      </div>

                      {/* Rule configuration trigger button */}
                      <div className="flex justify-end pt-2">
                        <button
                          type="button"
                          onClick={handleDeployFirewall}
                          className="px-6 py-2.5 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white font-mono font-bold text-xs uppercase tracking-wider rounded-lg border border-red-400 hover:shadow-[0_0_15px_rgba(239,68,68,0.3)] transition-all cursor-pointer"
                        >
                          DEPLOY RULES PROTOCOL
                        </button>
                      </div>
                    </div>
                  )}

                </div>

                {/* Submitting completed parameters state */}
                <div className="bg-slate-950/80 px-6 py-4 border-t border-cyan-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-mono text-xs">
                  <div>
                    <span className="text-gray-500 block text-[9px] uppercase">Reward Standing</span>
                    <span className="text-white font-bold flex items-center space-x-1.5 mt-0.5">
                      <Sparkles className="w-4 h-4 text-cyan-400" />
                      <span>+{labs.find(l => l.id === selectedLabId)?.points} PTS • Badge Certification</span>
                    </span>
                  </div>

                  {completedLabs.includes(selectedLabId) ? (
                    <button
                      type="button"
                      disabled
                      className="px-5 py-2.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-semibold uppercase tracking-wider rounded-xl flex items-center space-x-2"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>CORRECT & SEEDED PTS CLAIMED</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={
                        (selectedLabId === 'lab-sql' && !sqlSuccess) ||
                        (selectedLabId === 'lab-crypto' && !cryptoSuccess) ||
                        (selectedLabId === 'lab-defense' && fwStatus.stage !== 'success')
                      }
                      onClick={() => claimPoints(selectedLabId, labs.find(l => l.id === selectedLabId)?.points || 0)}
                      className={`px-6 py-2.5 rounded-xl font-bold uppercase tracking-wider transition-all border ${
                        (selectedLabId === 'lab-sql' && sqlSuccess) ||
                        (selectedLabId === 'lab-crypto' && cryptoSuccess) ||
                        (selectedLabId === 'lab-defense' && fwStatus.stage === 'success')
                          ? 'bg-gradient-to-r from-emerald-600 to-green-600 border-green-400 text-white shadow-[0_0_15px_rgba(0,255,102,0.25)] cursor-pointer'
                          : 'bg-white/5 border-white/5 text-gray-500 cursor-not-allowed'
                      }`}
                    >
                      CLAIM ACCREDITATION & +{labs.find(l => l.id === selectedLabId)?.points} PTS
                    </button>
                  )}
                </div>

              </motion.div>
            ) : (
              <div className="h-full min-h-[460px] bg-[#0b0f24]/50 rounded-2xl border border-white/5 p-8 flex flex-col justify-center items-center text-center space-y-4">
                <div className="p-4 bg-slate-950/60 rounded-full border border-white/5 animate-pulse">
                  <Terminal className="w-10 h-10 text-cyan-400" />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-lg text-white">No Labs Module Armed</h3>
                  <p className="text-gray-400 text-sm max-w-sm mt-1">
                    Select one of our 3 high-fidelity cybersecurity training targets on the left sidebar directory to boot the emulator!
                  </p>
                </div>
              </div>
            )}
          </AnimatePresence>
        </div>

      </div>

    </div>
  );
}
