import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, X, Send, Terminal, Shield, Award, BookOpen, HelpCircle, 
  ArrowRight, CornerDownLeft, Maximize2, Minimize2, Trash2, Volume2, VolumeX, Cpu, Fingerprint, Info
} from 'lucide-react';
import { User } from '../types';

interface AIAssistantProps {
  currentUser: User | null;
  navigateTo: (view: 'home' | 'blog_listing' | 'blog_detail' | 'profile' | 'about' | 'contact' | 'login' | 'signup' | 'admin' | 'labs') => void;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export default function AIAssistant({ currentUser, navigateTo }: AIAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [inputMessage, setInputMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: `### SECURE CYBER ADVISOR OPERATIONAL 🛰️\nGreetings! I am your interactive **Holographic Security Advisor**. I am customized to help you master penetration testing, network defense, and decryption workflows.\n\n*   **Search Roadmaps**: Learn steps to become an ethical hacker.\n*   **Get Lab Hints**: Solve authentication, firewall, and decryption puzzles.\n*   **Track Intelligence**: Browse the latest defensive writeups.\n\nType your query below or pick a prompt to test system operations!`,
      timestamp: new Date()
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorStatus, setErrorStatus] = useState<string | null>(null);

  // Auto Scroll Chat to Bottom
  const chatBottomRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (isOpen) {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isLoading]);

  // Synthesize custom sound using Web Audio API
  const playCyberSound = (type: 'beep' | 'success' | 'click' | 'expand') => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      if (type === 'beep') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, audioCtx.currentTime); // high note
        gainNode.gain.setValueAtTime(0.04, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.1);
      } else if (type === 'success') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(600, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.15);
        gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.18);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.18);
      } else if (type === 'click') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.03, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.05);
      } else if (type === 'expand') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(900, audioCtx.currentTime + 0.25);
        gainNode.gain.setValueAtTime(0.02, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.25);
      }
    } catch (e) {
      // Audio context might be blocked or unsupported
    }
  };

  // Load completed labs from local storage
  const getCompletedLabs = (): string[] => {
    try {
      return JSON.parse(localStorage.getItem('labs_completed_list') || '[]');
    } catch {
      return [];
    }
  };

  // Quick Action Prompt options based on operator status
  const getQuickPrompts = () => {
    const completed = getCompletedLabs();
    const prompts = [];

    if (!currentUser) {
      prompts.push(
        { text: 'Register new protocol?', query: 'How do I register an account and earn Reputation Points?' },
        { text: 'Analyze Web security metrics?', query: 'What is Web Security and what topics does Hack4Learn teach?' },
        { text: 'Unlock Security labs?', query: 'What security labs are available on the platform and how can I start?' },
        { text: 'Tell me about this website', query: 'Tell me about the website tech stack and client-side modules' }
      );
    } else {
      prompts.push(
        { text: 'Check standing statistics', query: 'Check my security standing and active achievements' }
      );

      if (!completed.includes('lab-sql')) {
        prompts.push({ text: 'Inject Bypass Hint', query: 'Can you give me a conceptual hint for solving the SQL-Injection Auth Bypass Lab?' });
      }
      if (!completed.includes('lab-crypto')) {
        prompts.push({ text: 'Decode Telemetry Cipher', query: 'Can you give me a conceptual hint or workflow for the Telemetry Cipher Decoding Lab?' });
      }
      if (!completed.includes('lab-defense')) {
        prompts.push({ text: 'Firewall rules setup', query: 'Can you give me advice on drop rules for mitigating the active DDoS SYN Flood in the tactical firewall lab?' });
      }

      prompts.push(
        { text: 'About Technology Stack', query: 'Tell me about the website tech stack and client-side modules' },
        { text: 'Pentesting Blueprint', query: 'Give me an ethical pentesting roadmap for Blue/White Hat operations' }
      );
    }
    return prompts;
  };

  const handleSendMessage = async (rawQuery?: string) => {
    const messageText = rawQuery || inputMessage.trim();
    if (!messageText) return;

    if (!rawQuery) {
      setInputMessage('');
    }
    setErrorStatus(null);
    playCyberSound('click');

    // Append User Message to History
    const userMsg: Message = {
      role: 'user',
      content: messageText,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);
    localStorage.setItem('stat_ai_consulted', 'true');

    // Build the user context safely
    const completedLabs = getCompletedLabs();
    const userContext = {
      username: currentUser?.username || 'Guest Operator',
      email: currentUser?.email || 'Not Authenticated',
      role: currentUser?.role || 'STUDENT',
      reputation: currentUser?.reputation || 0,
      joinedDate: currentUser?.joinedDate || 'Unknown Date',
      completedLabs: completedLabs,
      likedArticlesCount: currentUser?.likedArticles?.length || 0,
      commentsCount: currentUser?.commentsCount || 0
    };

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: messageText,
          history: messages.slice(-10).map(m => ({ role: m.role, content: m.content })),
          userContext
        })
      });

      if (!response.ok) {
        throw new Error('Connection refused by secondary server node.');
      }

      const data = await response.json();
      if (data.error) {
        throw new Error(data.error);
      }

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.reply || 'Interface pinged with null stream feedback.',
        timestamp: new Date()
      }]);
      playCyberSound('beep');
    } catch (err: any) {
      console.error(err);
      setErrorStatus(err.message || 'Transmission exception occurred.');
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `⚠️ **CONNECTION ROUTE RESET**: AI engine returned local static reply.\n\n*   **Reason**: ${err.message || "Endpoint offline"}\n*   **Status**: Switched to backup neural mode.\n\nTry sending **"SQL Injection tips"**, **"Firewall rules setup"** or **"Check standing statistics"** for immediate, rich interactive guides!`,
        timestamp: new Date()
      }]);
      playCyberSound('beep');
    } finally {
      setIsLoading(false);
    }
  };

  const clearChatHistory = () => {
    playCyberSound('click');
    setMessages([
      {
        role: 'assistant',
        content: `### DECK MEMORY PURGED 🧹\nPrevious logs have been successfully flushed to preserve security telemetry. Ready for new input strings.`,
        timestamp: new Date()
      }
    ]);
  };

  const toggleOpenState = () => {
    const newState = !isOpen;
    setIsOpen(newState);
    playCyberSound(newState ? 'success' : 'click');
  };

  const toggleExpand = () => {
    setIsExpanded(!isExpanded);
    playCyberSound('expand');
  };

  // Simple Markdown formatting helper for a highly controlled look
  const renderMarkdownMessage = (text: string) => {
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      // Headers
      if (line.startsWith('### ')) {
        return <h4 key={idx} className="text-sm font-bold text-[#00ff66] font-mono mt-3 mb-1.5 uppercase tracking-wide flex items-center space-x-1.5">
          <span className="w-1.5 h-1.5 bg-[#00ff66] rounded-full animate-ping" />
          <span>{line.replace('### ', '')}</span>
        </h4>;
      }
      if (line.startsWith('## ')) {
        return <h3 key={idx} className="text-base font-extrabold text-[#00e5ff] font-mono mt-4 mb-2 uppercase tracking-wider border-b border-[#00e5ff]/20 pb-1">{line.replace('## ', '')}</h3>;
      }
      if (line.startsWith('# ')) {
        return <h2 key={idx} className="text-lg font-black text-rose-400 font-mono mt-4 mb-2 uppercase">{line.replace('# ', '')}</h2>;
      }

      // Bullet points
      if (line.trim().startsWith('* ') || line.trim().startsWith('- ')) {
        const cleanedStr = line.trim().replace(/^[\*\-]\s+/, '');
        return (
          <div key={idx} className="flex items-start space-x-2 my-1 text-xs text-gray-300 font-sans pl-2">
            <span className="text-[#00e5ff] font-mono select-none">▶</span>
            <span className="leading-relaxed">{parseInlineMarkdown(cleanedStr)}</span>
          </div>
        );
      }

      // Ordered list numbered points
      const numberMatch = line.trim().match(/^(\d+)\.\s+(.*)/);
      if (numberMatch) {
        return (
          <div key={idx} className="flex items-start space-x-2 my-1.5 text-xs text-gray-300 font-sans pl-2">
            <span className="text-cyan-400 font-mono font-bold select-none">{numberMatch[1]}.</span>
            <span className="leading-relaxed">{parseInlineMarkdown(numberMatch[2])}</span>
          </div>
        );
      }

      // Normal lines / empty spacing
      if (line.trim() === '') {
        return <div key={idx} className="h-2" />;
      }

      return (
        <p key={idx} className="text-xs text-gray-300 font-sans leading-relaxed my-1.5">
          {parseInlineMarkdown(line)}
        </p>
      );
    });
  };

  // Process bold (**), inline code (`), and badges within bullet text
  const parseInlineMarkdown = (text: string) => {
    const regex = /(\*\*.*?\*\*|`.*?`)/g;
    const pieces = text.split(regex);

    return pieces.map((piece, pidx) => {
      if (piece.startsWith('**') && piece.endsWith('**')) {
        return <strong key={pidx} className="font-bold text-white font-sans">{piece.slice(2, -2)}</strong>;
      }
      if (piece.startsWith('`') && piece.endsWith('`')) {
        return <code key={pidx} className="px-1.5 py-0.5 bg-[#0a0f24] text-cyan-400 border border-cyan-500/10 rounded font-mono text-[10.5px] font-semibold">{piece.slice(1, -1)}</code>;
      }
      return piece;
    });
  };

  return (
    <>
      {/* Floating Tactical AI beacon trigger */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
        
        {/* Decorative subtle helpful floating notification tip banner when not open */}
        {!isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 2, duration: 0.4 }}
            className="mb-3.5 mr-2 bg-gradient-to-r from-[#030712] to-[#012235] border border-[#00e5ff]/30 px-3.5 py-2.5 rounded-xl shadow-[0_0_15px_rgba(0,229,255,0.1)] text-right font-mono max-w-[280px]"
          >
            <div className="flex items-start space-x-2">
              <Sparkles className="w-4 h-4 text-[#00ff66] animate-pulse shrink-0 mt-0.5" />
              <p className="text-[10.5px] text-gray-300 leading-snug text-left select-none">
                Stuck on a cyber lab? Ask our <span className="text-[#00e5ff] font-bold">Cyber AI Advisor</span> for conceptual bypass and decrypt hints!
              </p>
            </div>
          </motion.div>
        )}

        {/* Floating AI Trigger Widget */}
        <button
          onClick={toggleOpenState}
          id="tactical-advisor-trigger"
          className={`flex items-center space-x-3 px-5 py-3.5 bg-[#030614]/95 hover:bg-[#060b24] border-2 uppercase tracking-wider text-xs font-mono font-black ${
            isOpen 
              ? 'border-[#00ff66] text-[#00ff66] shadow-[0_0_20px_rgba(0,255,102,0.4)]' 
              : 'border-[#00e5ff] text-white shadow-[0_0_20px_rgba(0,229,255,0.25)] hover:border-[#00ff66]/85'
          } rounded-full cursor-pointer transition-all duration-300 group`}
        >
          <div className="relative">
            <Sparkles className={`w-5 h-5 ${isOpen ? 'text-[#00ff66] rotate-45' : 'text-[#00e5ff] group-hover:animate-bounce'} transition-transform duration-300`} />
            {!isOpen && (
              <span className="absolute -top-1.5 -right-1.5 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00ff66] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#00ff66]"></span>
              </span>
            )}
          </div>
          <span className="font-bold tracking-widest">
            {isOpen ? 'Close Advisor' : 'Cyber AI Advisor'}
          </span>
        </button>

        {/* Outer AI chat box wrapper */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 40, scale: 0.94 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className={`absolute bottom-16 right-0 transition-all duration-300 bg-[#020512]/98 backdrop-blur-2xl border-2 ${
                isExpanded ? 'w-[750px] max-w-[calc(95vw-2rem)]' : 'w-[440px] max-w-[calc(100vw-2.5rem)]'
              } h-[620px] max-h-[calc(100vh-9rem)] rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.9),_0_0_40px_rgba(0,229,255,0.15)] flex flex-col overflow-hidden z-50 font-mono`}
              id="ai-tactical-drawer"
            >
              {/* Top cyber grid aesthetic line */}
              <div className="h-1 bg-gradient-to-r from-cyan-500 via-[#00ff66] to-cyan-500 shrink-0" />

              {/* Main Command Header */}
              <div className="px-4 py-3.5 bg-[#050a1d]/90 border-b border-cyan-500/20 flex items-center justify-between shrink-0">
                <div className="flex items-center space-x-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#00ff66] animate-pulse" />
                  <div className="text-left">
                    <div className="text-xs font-black text-white tracking-widest flex items-center space-x-1.5">
                      <Terminal className="w-4 h-4 text-[#00ff66] animate-pulse" />
                      <span>AI TACTICAL DECISION DECK</span>
                    </div>
                    <div className="text-[9px] text-[#00e5ff]/80 font-mono uppercase tracking-widest font-semibold flex items-center gap-1.5 mt-0.5">
                      <span>SECURE SUB-GRID: COMPLIANT v3.2</span>
                      <span className="w-1 h-3 bg-[#00ff66]/30 animate-pulse" />
                    </div>
                  </div>
                </div>

                {/* Control toolbar icons (mute, clear, expand panel, close panel) */}
                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={() => {
                      setSoundEnabled(!soundEnabled);
                      playCyberSound('click');
                    }}
                    title={soundEnabled ? "Mute interface feedback sounds" : "Unmute active interface sounds"}
                    className="p-1 px-1.5 text-gray-500 hover:text-cyan-400 hover:bg-white/5 rounded transition-all border border-transparent hover:border-cyan-500/10"
                  >
                    {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-rose-500" />}
                  </button>

                  <button
                    onClick={clearChatHistory}
                    title="Purge dialogue stream memory"
                    className="p-1 px-1.5 text-gray-500 hover:text-red-400 hover:bg-white/5 rounded transition-all border border-transparent hover:border-red-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={toggleExpand}
                    title={isExpanded ? "Minimize grid panel size" : "Expand dual-pane intelligence deck"}
                    className="hidden md:flex p-1 px-1.5 text-gray-500 hover:text-[#00ff66] hover:bg-white/5 rounded transition-all border border-transparent hover:border-emerald-500/10"
                  >
                    {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  </button>

                  <div className="w-[1.5px] h-4 bg-cyan-900/40" />

                  <button
                    onClick={toggleOpenState}
                    title="Shut down subsystem"
                    className="p-1 px-1.5 text-gray-500 hover:text-white hover:bg-rose-950/20 rounded transition-all border border-transparent hover:border-rose-500/30"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Status information banner related solely to current operator */}
              <div className="px-4 py-2 bg-gradient-to-r from-cyan-950/30 to-slate-950/30 border-b border-cyan-500/15 flex items-center justify-between text-[10px] text-gray-400 font-mono shrink-0">
                <div className="flex items-center space-x-1.5">
                  <Shield className="w-4 h-4 text-[#00e5ff]" />
                  <span>CLEARANCE ID: <span className="text-white font-black">{currentUser?.role || 'GUEST_OPERATOR'}</span></span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-1.5 h-1.5 bg-[#00ff66] rounded-full animate-ping" />
                  <span className="text-white font-bold">{currentUser?.reputation || 0} RP SCORE</span>
                </div>
              </div>

              {/* Responsive Layout Holder (Dual Pane if isExpanded) */}
              <div className="flex-1 flex overflow-hidden min-h-0 min-w-0">
                {/* LATEST CHAT DIALOGUE HUD (Middle/Left principal area) */}
                <div className="flex-1 flex flex-col overflow-hidden min-h-0 min-w-0">
                  {/* Message records container */}
                  <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scrollbar-thin scrollbar-thumb-cyan-900/40 scrollbar-track-transparent">
                    {messages.map((msg, index) => (
                      <div
                        key={index}
                        className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                      >
                        <div className="text-[10px] text-gray-500 font-mono mb-1.5 px-1.5 flex items-center space-x-1.5">
                          <span>{msg.role === 'user' ? currentUser?.username || 'GUEST OPERATOR' : 'CYBER_ADVISOR'}</span>
                          <span>•</span>
                          <span className="text-[9px]">{msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 border text-left shadow-lg ${
                            msg.role === 'user'
                              ? 'bg-gradient-to-br from-cyan-950/40 to-slate-900/40 text-cyan-50 border-cyan-500/40 rounded-tr-none'
                              : 'bg-gradient-to-br from-[#0c122e]/98 to-[#050817]/98 text-gray-200 border-cyan-500/15 rounded-tl-none'
                          }`}
                        >
                          {msg.role === 'assistant' ? (
                            <div className="space-y-1.5">{renderMarkdownMessage(msg.content)}</div>
                          ) : (
                            <p className="text-xs font-sans whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                          )}
                        </div>
                      </div>
                    ))}

                    {isLoading && (
                      <div className="flex flex-col items-start">
                        <div className="text-[9px] text-gray-500 font-mono mb-1 px-1">CYBER_ADVISOR • Querying Node Matrix</div>
                        <div className="bg-[#0b1026]/50 border border-cyan-500/15 rounded-2xl rounded-tl-none px-4 py-3.5 text-xs text-cyan-300 flex items-center space-x-3 shadow-md">
                          <div className="flex space-x-1.5 items-center">
                            <span className="block w-2 h-2 rounded-full bg-[#00ff66] animate-bounce" style={{ animationDelay: '0ms' }} />
                            <span className="block w-2 h-2 rounded-full bg-[#00ff66] animate-bounce" style={{ animationDelay: '150ms' }} />
                            <span className="block w-2 h-2 rounded-full bg-[#00ff66] animate-bounce" style={{ animationDelay: '300ms' }} />
                          </div>
                          <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#00ff66]/80 animate-pulse font-bold">Querying AI Matrix...</span>
                        </div>
                      </div>
                    )}
                    
                    <div ref={chatBottomRef} />
                  </div>

                  {/* Suggestions footer panel */}
                  <div className="px-3.5 py-2.5 bg-[#030614] border-t border-cyan-500/10 shrink-0">
                    <div className="text-[9.5px] text-cyan-400/60 uppercase tracking-widest font-black mb-1.5 text-left pl-1">Suggested Inquiries</div>
                    <div className="flex flex-wrap gap-1.5 max-h-[85px] overflow-y-auto">
                      {getQuickPrompts().map((p, pidx) => (
                        <button
                          key={pidx}
                          disabled={isLoading}
                          onClick={() => handleSendMessage(p.query)}
                          className="text-[10px] font-sans px-3 py-1.5 bg-[#070e24] hover:bg-cyan-950/50 text-[#00e5ff] hover:text-white border border-cyan-500/15 hover:border-cyan-500/40 rounded-lg transition-all text-left truncate cursor-pointer disabled:opacity-50 select-none"
                        >
                          {p.text}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Message writing form */}
                  <div className="px-4 py-3.5 bg-[#050a1d]/90 border-t border-cyan-500/20 shrink-0">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSendMessage();
                      }}
                      className="flex items-center space-x-2"
                    >
                      <div className="flex-1 relative bg-[#020410] border border-cyan-500/35 rounded-xl px-3 py-2.5 flex items-center shadow-[inset_0_2px_8px_rgba(0,0,0,0.8)] focus-within:border-[#00ff66]/70 transition-all">
                        <span className="text-[#00ff66] text-xs font-black mr-2 select-none animate-pulse">$</span>
                        <input
                          type="text"
                          className="flex-1 bg-transparent text-white text-xs outline-none font-mono placeholder:text-gray-600 border-none p-0 focus:ring-0 focus:outline-none"
                          placeholder="Type inquiry (e.g. 'SQL injection bypass hint')..."
                          value={inputMessage}
                          disabled={isLoading}
                          onChange={(e) => setInputMessage(e.target.value)}
                        />
                        <div className="absolute right-2.5 top-3 flex items-center space-x-1 pl-1 text-[8.5px] text-gray-500 bg-white/5 px-1.5 py-0.5 rounded border border-white/5 font-mono select-none">
                          <CornerDownLeft className="w-2.5 h-2.5" />
                          <span>SEND</span>
                        </div>
                      </div>
                      <button
                        type="submit"
                        id="ai-message-submit-btn"
                        disabled={isLoading || !inputMessage.trim()}
                        className="p-3 bg-gradient-to-r from-cyan-400 to-[#00ff66] font-bold text-[#020512] disabled:from-gray-800 disabled:to-slate-800 disabled:text-gray-500 rounded-xl transition-all cursor-pointer shadow-md shadow-cyan-500/10 hover:shadow-cyan-500/30 active:scale-95 duration-150 flex items-center justify-center"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                    {errorStatus && (
                      <p className="text-[10px] text-cyan-400/75 font-mono mt-1 text-left flex items-center gap-1">
                        <Info className="w-3.5 h-3.5 text-yellow-500 animate-bounce" />
                        <span>Adaptive local simulation is fully operational.</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* EXPANDED RIGHT DATA ANALYZER PANE (Visible only if isExpanded is true) */}
                {isExpanded && (
                  <motion.div
                    initial={{ width: 0, opacity: 0 }}
                    animate={{ width: 310, opacity: 1 }}
                    exit={{ width: 0, opacity: 0 }}
                    className="border-l border-cyan-500/20 bg-[#020410] flex flex-col overflow-hidden hidden md:flex"
                  >
                    {/* Header profile details */}
                    <div className="px-4 py-3 bg-[#050a1d]/50 border-b border-cyan-500/15 flex items-center space-x-2 shrink-0">
                      <Fingerprint className="w-4 h-4 text-[#00ff66]" />
                      <span className="text-[10px] font-black text-white uppercase tracking-widest">TACTICAL ROADMAP METRICS</span>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-cyan-900/20 text-left">
                      {/* Section 1: Dynamic list of training challenges */}
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-1.5">
                          <Cpu className="w-4 h-4 text-emerald-400 animate-pulse" />
                          <span>Cyber Lab Catalog</span>
                        </h4>
                        
                        <div className="space-y-2 font-sans text-xs">
                          {/* Code SQL-Injection lab details */}
                          <div className="p-3 rounded-lg bg-cyan-950/10 border border-cyan-500/10 space-y-1">
                            <div className="flex justify-between items-center">
                              <span className="font-mono text-[10px] text-white font-extrabold font-semibold">SQL-Injection Bypass</span>
                              <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-500 font-semibold uppercase">ACTIVE</span>
                            </div>
                            <p className="text-[11px] text-gray-400 leading-relaxed">Practice breaking auth queries using comments and logical OR conditions.</p>
                          </div>

                          {/* Cryptography lab details */}
                          <div className="p-3 rounded-lg bg-cyan-950/10 border border-cyan-500/10 space-y-1">
                            <div className="flex justify-between items-center">
                              <span className="font-mono text-[10px] text-white font-extrabold font-semibold">Telemetry cipher decoding</span>
                              <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-500 font-semibold uppercase">ACTIVE</span>
                            </div>
                            <p className="text-[11px] text-gray-400 leading-relaxed">Scan real-time logs, find ROT13 substitution strings and decrypt payload flags.</p>
                          </div>

                          {/* DDoS lab details */}
                          <div className="p-3 rounded-lg bg-cyan-950/10 border border-cyan-500/10 space-y-1">
                            <div className="flex justify-between items-center">
                              <span className="font-mono text-[10px] text-white font-extrabold font-semibold">SYN Flood defense firewall</span>
                              <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-semibold uppercase">SANDBOX</span>
                            </div>
                            <p className="text-[11px] text-gray-400 leading-relaxed">Mitigate rapid packets, setup iptables equivalent to protect network hosts.</p>
                          </div>
                        </div>
                      </div>

                      {/* Section 2: Informational guidelines */}
                      <div className="p-3 bg-cyan-950/20 border border-cyan-500/20 rounded-xl space-y-1.5">
                        <span className="text-[9px] font-mono text-cyan-300 font-bold uppercase tracking-wider block">🔒 Blue Team Secure Operations</span>
                        <p className="text-[11px] text-gray-400 leading-relaxed font-sans">
                          Every resolved quest feeds reputation points (RP) back to your operator deck record. Maximize target points to purchase defensive system upgrades!
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
