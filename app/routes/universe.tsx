import type { Route } from "./+types/universe";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Button } from "~/components/ui/button";
import { ThemeToggle } from "~/components/theme-toggle";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "The Universe — Mind Break" },
    {
      name: "description",
      content: "A peaceful space where thoughts float freely in the universe",
    },
  ];
}

type UniverseThought = {
  id: string;
  text: string;
  x: number;
  y: number;
  rotation: number;
  scale: number;
  opacity: number;
  sentAt: number;
};

const UNIVERSE_STORAGE_KEY = "mind-break-universe";

function useUniverseThoughts() {
  const [thoughts, setThoughts] = useState<UniverseThought[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(UNIVERSE_STORAGE_KEY);
      if (raw) setThoughts(JSON.parse(raw));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(UNIVERSE_STORAGE_KEY, JSON.stringify(thoughts));
    } catch {}
  }, [thoughts]);

  return thoughts;
}

export default function Universe() {
  const thoughts = useUniverseThoughts();
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setIsLoaded(true);
  }, []);

  return (
    <div className="min-h-dvh flex flex-col relative overflow-hidden">
      {/* Ethereal background */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950 via-indigo-950/50 to-slate-950" />
      
      {/* Stars */}
      <div className="absolute inset-0">
        {[...Array(100)].map((_, i) => (
          <div
            key={i}
            className="absolute w-0.5 h-0.5 bg-white rounded-full animate-pulse"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 5}s`,
              animationDuration: `${3 + Math.random() * 4}s`,
              opacity: Math.random() * 0.8 + 0.2,
            }}
          />
        ))}
      </div>

      {/* Navigation */}
      <header className="relative z-10 px-6 pt-12 pb-6 flex items-center justify-between">
        <Link to="/">
          <Button variant="ghost" className="text-white/70 hover:text-white">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="mr-2"
            >
              <path d="m12 19-7-7 7-7" />
              <path d="M19 12H5" />
            </svg>
            Back to your space
          </Button>
        </Link>
        <h1 className="text-2xl font-medium tracking-wide font-display text-white/90">
          The Universe
        </h1>
        <ThemeToggle />
      </header>

      {/* Floating thoughts */}
      <main className="flex-1 relative">
        {thoughts.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-white/50 font-sans text-sm">
              The universe is waiting for your thoughts...
            </p>
          </div>
        ) : (
          <div className="absolute inset-0">
            {thoughts.map((thought, index) => (
              <div
                key={thought.id}
                className={`absolute p-4 rounded-lg bg-white/5 backdrop-blur-sm border border-white/10 
                  font-typewriter text-sm text-white/80 max-w-xs transition-all duration-1000
                  ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
                style={{
                  left: `${thought.x}%`,
                  top: `${thought.y}%`,
                  transform: `rotate(${thought.rotation}deg) scale(${thought.scale})`,
                  opacity: thought.opacity,
                  animation: `float ${20 + index * 2}s infinite ease-in-out`,
                  animationDelay: `${index * 0.5}s`,
                  '--rotation': `${thought.rotation}deg`,
                } as React.CSSProperties}
              >
                {thought.text}
                <time className="block mt-2 text-xs text-white/40 font-sans">
                  {new Date(thought.sentAt).toLocaleDateString()}
                </time>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
