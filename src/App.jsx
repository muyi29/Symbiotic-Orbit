import React, { useState, useEffect, useRef } from 'react';
import { Circle, Square, Triangle } from 'lucide-react';

const SymbioticOrbit = () => {
  const canvasRef = useRef(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [highScore, setHighScore] = useState(0);
  
  const gameState = useRef({
    angle: 0,
    orbitRadius: 120,
    targetOrbitRadius: 120,
    speed: 0.02,
    particles: [],
    lastSpawn: 0,
    organism1: { x: 0, y: 0, size: 20, color: '#7bed9f' },
    organism2: { x: 0, y: 0, size: 20, color: '#70a1ff' },
    center: { x: 0, y: 0 }
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const state = gameState.current;
    
    canvas.width = 600;
    canvas.height = 600;
    state.center = { x: canvas.width / 2, y: canvas.height / 2 };

    let animationId;
    let lastTime = 0;

    const createParticle = () => {
      const angle = Math.random() * Math.PI * 2;
      const distance = 250 + Math.random() * 50;
      const types = ['good', 'bad'];
      const type = types[Math.floor(Math.random() * types.length)];
      
      return {
        x: state.center.x + Math.cos(angle) * distance,
        y: state.center.y + Math.sin(angle) * distance,
        vx: -Math.cos(angle) * 0.5,
        vy: -Math.sin(angle) * 0.5,
        type: type,
        size: type === 'good' ? 8 : 10,
        age: 0
      };
    };

    const checkCollision = (x1, y1, r1, x2, y2, r2) => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const distance = Math.sqrt(dx * dx + dy * dy);
      return distance < r1 + r2;
    };

    const drawOrganism = (x, y, size, color, glow = true) => {
      if (glow) {
        ctx.shadowBlur = 20;
        ctx.shadowColor = color;
      }
      
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
      
      // Inner glow
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, size);
      gradient.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
      gradient.addColorStop(1, color);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.shadowBlur = 0;
    };

    const drawParticle = (particle) => {
      if (particle.type === 'good') {
        ctx.fillStyle = '#00ff88';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#00ff88';
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#ff3366';
        ctx.lineWidth = 3;
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#ff3366';
        ctx.beginPath();
        const size = particle.size;
        ctx.moveTo(particle.x - size, particle.y);
        ctx.lineTo(particle.x + size, particle.y);
        ctx.moveTo(particle.x, particle.y - size);
        ctx.lineTo(particle.x, particle.y + size);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    };

    const gameLoop = (timestamp) => {
      if (!gameStarted || gameOver) {
        animationId = requestAnimationFrame(gameLoop);
        return;
      }

      const deltaTime = timestamp - lastTime;
      lastTime = timestamp;

      // Clear canvas
      ctx.fillStyle = 'rgba(10, 10, 30, 0.3)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw connection line
      ctx.strokeStyle = 'rgba(100, 100, 255, 0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(state.center.x, state.center.y, state.orbitRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Update orbit radius smoothly
      state.orbitRadius += (state.targetOrbitRadius - state.orbitRadius) * 0.1;

      // Update angle
      state.angle += state.speed;
      state.speed = Math.min(0.04, state.speed + 0.00001);

      // Calculate organism positions
      state.organism1.x = state.center.x + Math.cos(state.angle) * state.orbitRadius;
      state.organism1.y = state.center.y + Math.sin(state.angle) * state.orbitRadius;
      
      state.organism2.x = state.center.x + Math.cos(state.angle + Math.PI) * state.orbitRadius;
      state.organism2.y = state.center.y + Math.sin(state.angle + Math.PI) * state.orbitRadius;

      // Draw symbiotic connection
      ctx.strokeStyle = 'rgba(150, 100, 255, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(state.organism1.x, state.organism1.y);
      ctx.lineTo(state.organism2.x, state.organism2.y);
      ctx.stroke();

      // Spawn particles
      if (timestamp - state.lastSpawn > 1200) {
        state.particles.push(createParticle());
        state.lastSpawn = timestamp;
      }

      // Update and draw particles
      state.particles = state.particles.filter(particle => {
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.age++;

        // Check collision with organisms
        const hit1 = checkCollision(
          particle.x, particle.y, particle.size,
          state.organism1.x, state.organism1.y, state.organism1.size
        );
        const hit2 = checkCollision(
          particle.x, particle.y, particle.size,
          state.organism2.x, state.organism2.y, state.organism2.size
        );

        if (hit1 || hit2) {
          if (particle.type === 'good') {
            setScore(s => s + 10);
          } else {
            setGameOver(true);
          }
          return false;
        }

        // Remove if too old or out of bounds
        if (particle.age > 500 || 
            particle.x < -50 || particle.x > canvas.width + 50 ||
            particle.y < -50 || particle.y > canvas.height + 50) {
          return false;
        }

        drawParticle(particle);
        return true;
      });

      // Draw organisms
      drawOrganism(state.organism1.x, state.organism1.y, state.organism1.size, state.organism1.color);
      drawOrganism(state.organism2.x, state.organism2.y, state.organism2.size, state.organism2.color);

      // Draw center
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.beginPath();
      ctx.arc(state.center.x, state.center.y, 5, 0, Math.PI * 2);
      ctx.fill();

      animationId = requestAnimationFrame(gameLoop);
    };

    const handleClick = () => {
      if (gameStarted && !gameOver) {
        state.targetOrbitRadius = state.targetOrbitRadius === 120 ? 80 : 120;
      }
    };

    canvas.addEventListener('click', handleClick);
    animationId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animationId);
      canvas.removeEventListener('click', handleClick);
    };
  }, [gameStarted, gameOver]);

  useEffect(() => {
    if (gameOver && score > highScore) {
      setHighScore(score);
    }
  }, [gameOver, score, highScore]);

  const startGame = () => {
    setGameStarted(true);
    setGameOver(false);
    setScore(0);
    gameState.current.angle = 0;
    gameState.current.orbitRadius = 120;
    gameState.current.targetOrbitRadius = 120;
    gameState.current.speed = 0.02;
    gameState.current.particles = [];
    gameState.current.lastSpawn = 0;
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-8">
      <div className="text-center mb-6">
        <h1 className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-blue-400 mb-2">
          Symbiotic Orbit
        </h1>
        <p className="text-green-300 text-sm">Two organisms, one destiny</p>
      </div>

      <div className="relative">
        <canvas
          ref={canvasRef}
          className="border-4 border-green-500/30 rounded-lg shadow-2xl shadow-green-500/20"
          style={{ background: 'linear-gradient(135deg, #0a1e0a 0%, #0a2e1a 100%)' }}
        />
        
        {!gameStarted && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 rounded-lg backdrop-blur-sm">
            <div className="text-center space-y-6 p-8">
              <h2 className="text-3xl font-bold text-green-400">How to Play</h2>
              <div className="text-white space-y-3 text-lg">
                <p>🎯 Click to change orbit distance</p>
                <p className="text-green-400">● Collect green orbs (+10 points)</p>
                <p className="text-red-400">✕ Avoid red crosses (game over)</p>
                <p className="text-purple-300">Stay in symbiosis to survive!</p>
              </div>
              <button
                onClick={startGame}
                className="mt-6 px-8 py-4 bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-400 hover:to-blue-400 text-white font-bold rounded-full text-xl shadow-lg shadow-green-500/50 transition-all transform hover:scale-105"
              >
                Start Game
              </button>
            </div>
          </div>
        )}

        {gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 rounded-lg backdrop-blur-sm">
            <div className="text-center space-y-4 p-8">
              <h2 className="text-4xl font-bold text-red-400">Symbiosis Broken!</h2>
              <p className="text-3xl text-white">Score: {score}</p>
              {score === highScore && score > 0 && (
                <p className="text-yellow-400 text-xl">🏆 New High Score!</p>
              )}
              {highScore > 0 && (
                <p className="text-purple-300 text-lg">High Score: {highScore}</p>
              )}
              <button
                onClick={startGame}
                className="mt-4 px-8 py-4 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-400 hover:to-pink-400 text-white font-bold rounded-full text-xl shadow-lg shadow-purple-500/50 transition-all transform hover:scale-105"
              >
                Try Again
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 flex gap-8 text-center">
        <div className="bg-purple-900/30 px-6 py-3 rounded-lg border border-purple-500/30">
          <p className="text-cyan-400 text-sm uppercase tracking-wide">Score</p>
          <p className="text-white text-3xl font-bold">{score}</p>
        </div>
        {highScore > 0 && (
          <div className="bg-purple-900/30 px-6 py-3 rounded-lg border border-purple-500/30">
            <p className="text-yellow-400 text-sm uppercase tracking-wide">Best</p>
            <p className="text-white text-3xl font-bold">{highScore}</p>
          </div>
        )}
      </div>

      <div className="mt-4 text-purple-300 text-sm">
        Click anywhere on the canvas to change orbit
      </div>
    </div>
  );
};

export default SymbioticOrbit;