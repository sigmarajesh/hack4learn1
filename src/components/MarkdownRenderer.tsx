import React from 'react';
import { Copy, Check, Terminal } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
}

export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const [copiedIndex, setCopiedIndex] = React.useState<number | null>(null);

  const handleCopyCode = (codeText: string, index: number) => {
    navigator.clipboard.writeText(codeText);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  // Safe manual markdown parser for precise React 19 outputs
  const parseMarkdown = (rawText: string) => {
    const lines = rawText.split('\n');
    const elements: React.ReactNode[] = [];
    
    let currentParagraph: string[] = [];
    let insideCodeBlock = false;
    let codeLanguage = '';
    let codeLinesToAccumulate: string[] = [];
    let codeBlockIdx = 0;

    const flushParagraph = (key: string) => {
      if (currentParagraph.length > 0) {
        elements.push(
          <p key={key} className="text-gray-300 font-sans leading-relaxed text-sm md:text-base mb-4 font-normal">
            {currentParagraph.join(' ')}
          </p>
        );
        currentParagraph = [];
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Handle Code Blocks (e.g. ```assembly)
      if (line.trim().startsWith('```')) {
        if (insideCodeBlock) {
          // Close block
          const codeText = codeLinesToAccumulate.join('\n');
          const currentIdx = codeBlockIdx++;
          elements.push(
            <div
              key={`code-${currentIdx}`}
              className="bg-[#030611] rounded-lg border border-cyan-500/20 font-mono text-xs md:text-sm my-5 overflow-hidden shadow-lg relative group"
            >
              {/* Header block bar */}
              <div className="bg-[#070b1e] border-b border-[#16224f] px-4 py-2 flex items-center justify-between select-none">
                <div className="flex items-center space-x-2 text-cyan-400">
                  <Terminal className="w-3.5 h-3.5" />
                  <span className="text-[10px] uppercase font-semibold tracking-wider font-mono">
                    {codeLanguage || 'terminal'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyCode(codeText, currentIdx)}
                  className="text-gray-400 hover:text-cyan-400 p-1 rounded hover:bg-slate-800 transition"
                >
                  {copiedIndex === currentIdx ? (
                    <span className="text-[10px] text-emerald-400 font-mono flex items-center space-x-1">
                      <Check className="w-3.5 h-3.5 text-emerald-400 inline" />
                      <span>COPIED</span>
                    </span>
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              {/* Code lines container */}
              <pre className="p-4 overflow-x-auto text-emerald-400/90 leading-relaxed font-mono select-text">
                <code>{codeText}</code>
              </pre>
            </div>
          );
          codeLinesToAccumulate = [];
          insideCodeBlock = false;
        } else {
          // Open block
          flushParagraph(`p-before-code-${i}`);
          insideCodeBlock = true;
          codeLanguage = line.trim().substring(3) || 'bash';
        }
        continue;
      }

      if (insideCodeBlock) {
        codeLinesToAccumulate.push(line);
        continue;
      }

      // Handle Headers
      if (line.startsWith('## ')) {
        flushParagraph(`p-before-h2-${i}`);
        elements.push(
          <h2 key={`h2-${i}`} className="text-xl md:text-2xl font-bold font-sans tracking-tight text-white mt-6 mb-3 flex items-center space-x-2 border-l-4 border-cyan-500 pl-3">
            <span>{line.substring(3)}</span>
          </h2>
        );
        continue;
      }

      if (line.startsWith('### ')) {
        flushParagraph(`p-before-h3-${i}`);
        elements.push(
          <h3 key={`h3-${i}`} className="text-lg md:text-xl font-bold font-sans text-cyan-300 mt-5 mb-2.5">
            {line.substring(4)}
          </h3>
        );
        continue;
      }

      // Handle Blockquotes / Horizontal Rules / Lists
      if (line.startsWith('> ')) {
        flushParagraph(`p-before-blockquote-${i}`);
        elements.push(
          <blockquote key={`quote-${i}`} className="border-l-4 border-[#00ff66] bg-[#00ff66]/5 rounded-r p-4 my-4 text-sm text-gray-300 italic font-sans">
            {line.substring(2)}
          </blockquote>
        );
        continue;
      }

      if (line.trim() === '---') {
        flushParagraph(`p-before-hr-${i}`);
        elements.push(<hr key={`hr-${i}`} className="border-[#16224f]/60 my-6" />);
        continue;
      }

      if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
        flushParagraph(`p-before-li-${i}`);
        elements.push(
          <li key={`list-item-${i}`} className="ml-5 list-disc text-sm md:text-base text-gray-300 mb-2 font-sans pl-1.5 leading-relaxed">
            {line.trim().substring(2)}
          </li>
        );
        continue;
      }

      // Check for numeric listings (e.g. "1. ")
      const numericMatch = line.trim().match(/^(\d+)\.\s(.*)/);
      if (numericMatch) {
        flushParagraph(`p-before-num-${i}`);
        elements.push(
          <div key={`num-item-${i}`} className="flex items-start space-x-2 mb-2 ml-2">
            <span className="font-mono text-cyan-400 font-bold text-xs md:text-sm mt-0.5">{numericMatch[1]}.</span>
            <span className="text-sm md:text-base text-gray-300 font-sans leading-relaxed">{numericMatch[2]}</span>
          </div>
        );
        continue;
      }

      // Empty Line
      if (!line.trim()) {
        flushParagraph(`p-empty-${i}`);
        continue;
      }

      // Normal paragraph line accumulation
      currentParagraph.push(line);
    }

    flushParagraph('p-final');
    return elements;
  };

  return <div className="space-y-1">{parseMarkdown(content)}</div>;
}
