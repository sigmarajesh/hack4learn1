import React, { useEffect, useRef } from 'react';

export default function MatrixBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const resizeCanvas = () => {
      canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
      canvas.height = canvas.parentElement?.clientHeight || window.innerHeight;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Characters from hacker movies/unicode
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789$#@%&*+=?¥⚡☢☠☣';
    const fontSize = 14;
    const columns = Math.ceil(canvas.width / fontSize);

    const rainDrops: number[] = [];
    for (let x = 0; x < columns; x++) {
      rainDrops[x] = Math.random() * -100; // staggered start
    }

    const draw = () => {
      ctx.fillStyle = 'rgba(6, 8, 20, 0.08)'; // Deep dark background fade
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.font = '700 ' + fontSize + 'px monospace';

      for (let i = 0; i < rainDrops.length; i++) {
        const text = alphabet.charAt(Math.floor(Math.random() * alphabet.length));
        
        // Randomly color green, neon green, or cyan for extra depth
        const colorVal = Math.random();
        if (colorVal > 0.98) {
          ctx.fillStyle = '#00e5ff'; // Accent cyan highlight
        } else if (colorVal > 0.8) {
          ctx.fillStyle = '#ffffff'; // Exploding hacker highlight
        } else {
          ctx.fillStyle = '#00ff66'; // Core hacker green
        }

        ctx.fillText(text, i * fontSize, rainDrops[i] * fontSize);

        if (rainDrops[i] * fontSize > canvas.height && Math.random() > 0.975) {
          rainDrops[i] = 0;
        }
        rainDrops[i] += 0.75;
      }

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      id="matrix-canvas"
      className="absolute inset-0 w-full h-full pointer-events-none opacity-40 mix-blend-screen"
    />
  );
}
