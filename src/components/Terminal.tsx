import React, { useState, useRef, useEffect } from 'react';
import { Terminal as TerminalIcon, ShieldAlert, Cpu, CheckCircle, Flame, RefreshCw } from 'lucide-react';

interface TerminalLine {
  text: string;
  type: 'input' | 'output' | 'success' | 'error' | 'warning' | 'info';
}

export default function Terminal() {
  const [history, setHistory] = useState<TerminalLine[]>([
    { text: 'Hack4Learn CyberTerminal v2.6.1-Secure Initiated...', type: 'info' },
    { text: 'Type "help" for a list of available cybersecurity simulation commands.', type: 'info' },
  ]);
  const [inputVal, setInputVal] = useState('');
  const [isSimulating, setIsSimulating] = useState(false);
  const terminalRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [history]);

  const addLine = (text: string, type: TerminalLine['type'] = 'output') => {
    setHistory((prev) => [...prev, { text, type }]);
  };

  const handleCommand = (cmd: string) => {
    const trimmed = cmd.trim().toLowerCase();
    addLine(`guest@hack4learn:~$ ${cmd}`, 'input');

    if (!trimmed) return;

    if (trimmed === 'help') {
      addLine('Available Security Command Protocol Modules:', 'info');
      addLine('  help      - View current available terminal operations.', 'info');
      addLine('  scan      - Scan virtual port registry layout for target CVSS anomalies.', 'info');
      addLine('  exploit   - Launch simulated stack overflow packet against target sandbox.', 'warning');
      addLine('  decrypt   - Brute-force decrypt cyber hashes via Dragonfly coordination.', 'info');
      addLine('  whoami    - Reveal access status of current terminal host.', 'success');
      addLine('  clear     - Flush terminal logs and reset output screen.', 'info');
    } else if (trimmed === 'scan') {
      setIsSimulating(true);
      addLine('Initializing passive SYN port analysis across target buffer...', 'info');
      
      let step = 0;
      const interval = setInterval(() => {
        if (step === 0) {
          addLine('  [+] Resolving target hostname sandbox: localhost:3000', 'info');
        } else if (step === 1) {
          addLine('  [+] Scanning 1024 registers on remote router...', 'info');
        } else if (step === 2) {
          addLine('  [!] WARNING: Unpatched port 8080 (vulnerable JSON deserializer detected!)', 'warning');
        } else if (step === 3) {
          addLine('  [+] Vulnerability Index: CVSS 10.0 (Remote Code Execution)', 'error');
          addLine('  [+] Scan Completed. Try running "exploit" next!', 'success');
          setIsSimulating(false);
          clearInterval(interval);
        }
        step++;
      }, 900);
    } else if (trimmed === 'exploit') {
      setIsSimulating(true);
      addLine('Preparing customized heap-overflow exploit vector...', 'warning');
      
      let step = 0;
      const interval = setInterval(() => {
        if (step === 0) {
          addLine('  [*] Allocation offset mapped: offset=0xFFFFFFFFEB ...', 'info');
        } else if (step === 1) {
          addLine('  [*] Triggering buffer calculations. Register added with 0x14 wrap...', 'info');
        } else if (step === 2) {
          addLine('  [*] Overwriting critical vtable dispatcher pointers (Feng Shui active)...', 'info');
        } else if (step === 3) {
          addLine('  [⚡] INTRUSION SUCCESSFUL: Root level shell successfully spawned!', 'success');
          addLine('  [⚡] flag{H4ck_For_L34rn_1ntrus1on_Succ3ssful}', 'success');
          setIsSimulating(false);
          clearInterval(interval);
        }
        step++;
      }, 1000);
    } else if (trimmed === 'decrypt') {
      setIsSimulating(true);
      addLine('Acquiring SDR timing side-channel radio files...', 'info');
      
      let step = 0;
      const interval = setInterval(() => {
        if (step === 0) {
          addLine('  [*] Extracting dragonfly coordinate scalars...', 'info');
        } else if (step === 1) {
          addLine('  [*] Decrypting hunting-and-pecking timing variances (Dragonblood v1)...', 'info');
        } else if (step === 2) {
          addLine('  [+] 1,024 cached threads compared. High probability match found.', 'success');
          addLine('  [⚡] DECRYPTED CRITICAL SECRET: "WPA3_Enterprise_Master_Key_2026"', 'success');
          setIsSimulating(false);
          clearInterval(interval);
        }
        step++;
      }, 1100);
    } else if (trimmed === 'whoami') {
      addLine('Host identity status:', 'info');
      addLine('  - User: guest@hack4learn.io', 'success');
      addLine('  - Permission: Pentester (Read-Only Interactive Console)', 'success');
      addLine('  - Target Shell Environment: React 19 Client SPA runtime', 'success');
    } else if (trimmed === 'clear') {
      setHistory([]);
    } else {
      addLine(`Command not recognized: "${cmd}". Type "help" for a list of modules.`, 'error');
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSimulating) return;
    handleCommand(inputVal);
    setInputVal('');
  };

  return (
    <div
      id="terminal-window"
      className="w-full bg-[#030611] rounded-lg border border-[#00ff66]/30 shadow-[0_0_20px_rgba(0,255,102,0.15)] font-mono text-sm overflow-hidden flex flex-col h-96 relative group"
    >
      {/* Terminal Title Bar */}
      <div className="bg-[#070b1e] px-4 py-2 flex items-center justify-between border-b border-[#00ff66]/10 select-none">
        <div className="flex items-center space-x-2">
          <TerminalIcon className="w-4 h-4 text-[#00ff66] animate-pulse" />
          <span className="text-gray-400 font-semibold text-xs tracking-wider">HACK4LEARN_LIVE_SANDBOX</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
          <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
          <div className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
        </div>
      </div>

      {/* Terminal History Output */}
      <div
        ref={terminalRef}
        className="flex-1 p-4 overflow-y-auto space-y-2 select-text scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent"
      >
        {history.map((line, index) => {
          let lineClass = 'text-gray-300';
          if (line.type === 'input') lineClass = 'text-[#00e5ff] font-medium';
          if (line.type === 'success') lineClass = 'text-[#00ff66]';
          if (line.type === 'error') lineClass = 'text-red-400 font-semibold';
          if (line.type === 'warning') lineClass = 'text-amber-400';
          if (line.type === 'info') lineClass = 'text-cyan-400/80';

          return (
            <div key={index} className="leading-relaxed whitespace-pre-wrap">
              {line.text}
            </div>
          );
        })}

        {isSimulating && (
          <div className="flex items-center space-x-2 text-cyan-400 mt-2">
            <RefreshCw className="w-4 h-4 animate-spin text-[#00ff66]" />
            <span className="text-xs text-[#00ff66]/70 italic">Hacking system execution running...</span>
          </div>
        )}
      </div>

      {/* Input section */}
      <form onSubmit={handleFormSubmit} className="bg-[#05091a] p-3 border-t border-[#00ff66]/10 flex items-center">
        <span className="text-[#00ff66] mr-2">guest@hack4learn:~$</span>
        <input
          id="terminal-input-val"
          type="text"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          disabled={isSimulating}
          className="flex-1 bg-transparent text-[#00ff66] focus:outline-none border-none caret-[#00ff66] p-0 font-mono text-sm leading-none"
          autoComplete="off"
          placeholder={isSimulating ? "Please wait for sequence..." : 'Enter command ("help", "scan", "exploit", "decrypt")...'}
        />
        <button
          type="submit"
          disabled={isSimulating || !inputVal.trim()}
          id="terminal-exec-btn"
          className="bg-transparent border border-[#00ff66]/30 text-[#00ff66] hover:bg-[#00ff66]/10 text-xs px-2.5 py-1.5 rounded transition-all ml-2"
        >
          EXEC
        </button>
      </form>
    </div>
  );
}
