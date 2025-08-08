import type { Route } from "./+types/universe";
import { useEffect, useState } from "react";
import { Link, useLoaderData, useFetcher } from "react-router";
import { Button } from "~/components/ui/button";
import { ThemeToggle } from "~/components/theme-toggle";
import type { SharedThought } from "~/lib/ipfs";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "The Universe — Mind Break" },
    {
      name: "description",
      content: "A peaceful space where thoughts float freely in the universe",
    },
  ];
}

export async function loader() {
  try {
    const response = await fetch("/api/universe");
    const data = await response.json();
    return { sharedThoughts: data.thoughts || [], authorId: data.authorId };
  } catch (error) {
    console.error("Failed to load shared universe:", error);
    return { sharedThoughts: [], authorId: null };
  }
}

export default function Universe() {
  const { sharedThoughts: initialThoughts, authorId } = useLoaderData<typeof loader>();
  const [thoughts, setThoughts] = useState(initialThoughts);
  const [isLoaded, setIsLoaded] = useState(false);
  const fetcher = useFetcher();

  // Convert shared thoughts to display format
  const displayThoughts = thoughts.map(t => ({
    id: t.id,
    text: t.text,
    x: t.position.x,
    y: t.position.y,
    rotation: t.position.rotation,
    scale: t.position.scale,
    opacity: t.position.opacity,
    sentAt: t.timestamp,
    authorId: t.authorId,
  }));

  useEffect(() => {
    setIsLoaded(true);
    
    // Poll for new thoughts every 5 seconds for real-time updates
    const interval = setInterval(async () => {
      try {
        const response = await fetch("/api/universe");
        const data = await response.json();
        if (data.thoughts) {
          setThoughts(data.thoughts);
        }
      } catch (error) {
        console.error("Failed to poll universe:", error);
      }
    }, 5000);
    
    return () => clearInterval(interval);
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
        {displayThoughts.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-white/50 font-sans text-sm">
              The universe is waiting for thoughts to be shared...
            </p>
          </div>
        ) : (
          <div className="absolute inset-0">
            {displayThoughts.map((thought, index) => (
              <div
                key={thought.id}
                className={`absolute p-4 rounded-lg backdrop-blur-sm border
                  font-typewriter text-sm max-w-xs transition-all duration-1000
                  bg-white/5 border-white/10 text-white/80
                  ${thought.authorId === authorId ? 'ring-2 ring-purple/30' : ''}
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
                <div className="mt-2 flex items-center justify-between">
                  <time className="text-xs opacity-60 font-sans">
                    {new Date(thought.sentAt).toLocaleDateString()}
                  </time>
                  <span className="text-xs opacity-40 font-sans">
                    {thought.authorId === authorId ? 'You' : 'Anonymous'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      
      {/* Info */}
      <div className="absolute bottom-20 left-6 text-xs font-sans text-white/50">
        <p>Thoughts shared via IPFS</p>
        <p className="mt-1 opacity-70">Updates every 5 seconds</p>
      </div>
    </div>
  );
}
