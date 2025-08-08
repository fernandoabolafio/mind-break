import type { Route } from "./+types/home";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTypewriterSounds } from "../hooks/useTypewriterSounds";
import { Card, CardContent } from "~/components/ui/card";
import { Textarea } from "~/components/ui/textarea";
import { Button } from "~/components/ui/button";
import { ThemeToggle } from "~/components/theme-toggle";
import { Link } from "react-router";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "~/components/ui/tooltip";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Mind Break — A Peaceful Notebook" },
    {
      name: "description",
      content:
        "Unwind in a minimalist, calming space. Type your thoughts with gentle typewriter sounds, and press Enter to store them.",
    },
  ];
}

type Thought = {
  id: string;
  text: string;
  createdAt: number;
};

const STORAGE_KEY = "mind-break-thoughts";
const UNIVERSE_STORAGE_KEY = "mind-break-universe";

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

function useThoughts() {
  const [thoughts, setThoughts] = useState<Thought[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setThoughts(JSON.parse(raw));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(thoughts));
    } catch {}
  }, [thoughts]);

  function addThought(text: string) {
    const newThought: Thought = {
      id: crypto.randomUUID(),
      text: text.trim(),
      createdAt: Date.now(),
    };
    setThoughts((prev) => [newThought, ...prev]);
  }

  function deleteThought(id: string) {
    setThoughts((prev) => prev.filter((t) => t.id !== id));
  }

  async function sendToUniverse(thought: Thought, shareGlobally: boolean = false) {
    const universeThought: UniverseThought = {
      id: thought.id,
      text: thought.text,
      x: 10 + Math.random() * 70, // Keep within 10-80% to avoid edges
      y: 10 + Math.random() * 70,
      rotation: -10 + Math.random() * 20,
      scale: 0.9 + Math.random() * 0.3,
      opacity: 0.6 + Math.random() * 0.4,
      sentAt: Date.now(),
    };

    if (shareGlobally) {
      // Share to IPFS (global universe)
      try {
        const response = await fetch('/api/universe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: thought.text,
            x: universeThought.x,
            y: universeThought.y,
            rotation: universeThought.rotation,
            scale: universeThought.scale,
            opacity: universeThought.opacity,
          }),
        });
        
        if (!response.ok) {
          throw new Error('Failed to share thought');
        }
      } catch (e) {
        console.error("Failed to share to global universe:", e);
        // Fall back to local universe
        shareGlobally = false;
      }
    }
    
    if (!shareGlobally) {
      // Add to local universe only
      try {
        const universeRaw = localStorage.getItem(UNIVERSE_STORAGE_KEY);
        const universe: UniverseThought[] = universeRaw ? JSON.parse(universeRaw) : [];
        universe.push(universeThought);
        localStorage.setItem(UNIVERSE_STORAGE_KEY, JSON.stringify(universe));
      } catch (e) {
        console.error("Failed to send to local universe:", e);
      }
    }
    
    // Remove from personal thoughts
    deleteThought(thought.id);
  }

  return { thoughts, addThought, deleteThought, sendToUniverse };
}

export default function Home() {
  const { thoughts, addThought, deleteThought, sendToUniverse } = useThoughts();
  const [draft, setDraft] = useState("");
  const { handleKeyDown } = useTypewriterSounds();
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const placeholder = useMemo(
    () =>
      "Drop a thought and press Enter to store it. This is your peaceful page.",
    []
  );

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    handleKeyDown(e);
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (draft.trim().length === 0) return;
      addThought(draft);
      setDraft("");
    }
  }

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <TooltipProvider>
      <div className="min-h-dvh flex flex-col">
      <header className="px-6 pt-12 pb-6 flex items-center justify-between">
        <Link to="/universe">
          <Button variant="ghost" className="text-muted-foreground hover:text-foreground">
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
              <circle cx="12" cy="12" r="2" />
              <circle cx="12" cy="12" r="8" />
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v6" />
              <path d="M12 16v6" />
              <path d="m4.93 4.93 4.24 4.24" />
              <path d="m14.83 14.83 4.24 4.24" />
              <path d="M2 12h6" />
              <path d="M16 12h6" />
              <path d="m4.93 19.07 4.24-4.24" />
              <path d="m14.83 9.17 4.24-4.24" />
            </svg>
            Enter Universe
          </Button>
        </Link>
        <h1 className="text-3xl font-medium tracking-wide font-display">
          mind break
        </h1>
        <ThemeToggle />
      </header>

      <main className="flex-1 grid place-items-start px-4 sm:px-6">
        <div className="w-full max-w-2xl mx-auto">
          <Card className="shadow-lg border-border/50">
            <CardContent className="p-6 sm:p-8">
              <div className="mb-5 text-sm text-muted-foreground font-sans">
                A quiet place to write — press Enter to store a thought
              </div>

              <Textarea
                ref={inputRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder={placeholder}
                rows={4}
                className="resize-none font-typewriter text-base leading-relaxed tracking-wide bg-transparent border-muted focus:border-primary/50 min-h-[120px]"
              />
            </CardContent>
          </Card>

          {thoughts.length > 0 && (
            <section className="mt-8 space-y-4">
              <div className="text-sm text-muted-foreground font-sans mb-4">
                Your thoughts ({thoughts.length})
              </div>
              {thoughts.map((t) => (
                <Card
                  key={t.id}
                  className="group shadow-sm hover:shadow-md transition-shadow duration-300 border-border/40"
                >
                  <CardContent className="p-5 sm:p-6">
                    <div className="flex items-start gap-4">
                      <p className="flex-1 whitespace-pre-wrap font-typewriter text-base leading-relaxed tracking-wide">
                        {t.text}
                      </p>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Send to personal universe"
                              onClick={() => sendToUniverse(t, false)}
                              className="h-8 w-8 text-muted-foreground hover:text-primary"
                            >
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
                              >
                                <path d="M12 2v6" />
                                <path d="M12 16v6" />
                                <path d="m4.93 4.93 4.24 4.24" />
                                <path d="m14.83 14.83 4.24 4.24" />
                                <path d="M2 12h6" />
                                <path d="M16 12h6" />
                                <path d="m4.93 19.07 4.24-4.24" />
                                <path d="m14.83 9.17 4.24-4.24" />
                                <circle cx="12" cy="12" r="2" />
                              </svg>
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Send to your universe</p>
                          </TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Share with the world"
                              onClick={() => sendToUniverse(t, true)}
                              className="h-8 w-8 text-muted-foreground hover:text-purple"
                            >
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
                              >
                                <circle cx="12" cy="12" r="10" />
                                <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
                                <path d="M2 12h20" />
                              </svg>
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Share with the world</p>
                          </TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Delete thought"
                              onClick={() => deleteThought(t.id)}
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            >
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
                              >
                                <path d="M18 6 6 18" />
                                <path d="m6 6 12 12" />
                              </svg>
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Delete thought</p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <time className="text-xs text-muted-foreground font-sans">
                        {new Date(t.createdAt).toLocaleString("en-US", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </time>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </section>
          )}
        </div>
      </main>

      <footer className="py-10 text-center text-xs text-muted-foreground font-sans">
        <p>Breathe. Write. Let it go.</p>
      </footer>
    </div>
    </TooltipProvider>
  );
}

