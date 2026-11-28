"use client";

import { useEffect, useRef, useState } from "react";

interface BrandedRubiksCubeProps {
  className?: string;
  playIntro?: boolean;
  onIntroComplete?: () => void;
  variant?: "landing" | "login";
  scrollTriggerEl?: HTMLElement | null;
}

const tileDelays = [110, 40, 170, 10, 90, 140, 190, 70, 150];

export default function BrandedRubiksCube({
  className = "",
  playIntro = true,
  onIntroComplete,
  variant = "landing",
  scrollTriggerEl,
}: BrandedRubiksCubeProps) {
  const [assembled, setAssembled] = useState(!playIntro);
  const [scrollProgress, setScrollProgress] = useState(0);
  const completionSent = useRef(false);

  useEffect(() => {
    if (!playIntro) {
      setAssembled(true);
      return;
    }

    const assembleTimer = window.setTimeout(() => setAssembled(true), 80);
    const completeTimer = window.setTimeout(() => {
      if (!completionSent.current) {
        completionSent.current = true;
        onIntroComplete?.();
      }
    }, variant === "login" ? 1450 : 1050);

    return () => {
      window.clearTimeout(assembleTimer);
      window.clearTimeout(completeTimer);
    };
  }, [onIntroComplete, playIntro, variant]);

  useEffect(() => {
    if (variant !== "landing" || !scrollTriggerEl) return;

    const updateProgress = () => {
      const rect = scrollTriggerEl.getBoundingClientRect();
      const height = Math.max(scrollTriggerEl.offsetHeight, 1);
      setScrollProgress(Math.min(1, Math.max(0, -rect.top / height)));
    };

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    return () => window.removeEventListener("scroll", updateProgress);
  }, [scrollTriggerEl, variant]);

  return (
    <div className={`relative grid place-items-center ${className}`} aria-label="KhataLens animated mark">
      <div className="absolute h-[58%] w-[58%] rounded-full bg-primary/20 blur-[70px]" />
      <div
        className="khata-cube relative aspect-square w-[52%] max-w-64"
        style={{ transform: `perspective(900px) rotateX(${12 - scrollProgress * 8}deg) rotateY(${-14 + scrollProgress * 34}deg)` }}
      >
        <div className="grid h-full w-full grid-cols-3 gap-[5%] rounded-[24%] bg-[#1a1013] p-[7%] shadow-[0_30px_80px_rgba(91,0,12,0.3)]">
          {tileDelays.map((delay, index) => {
            const row = Math.floor(index / 3) - 1;
            const column = (index % 3) - 1;
            return (
              <div
                key={index}
                className={`grid place-items-center rounded-[22%] border border-white/10 bg-gradient-to-br shadow-inner transition-all duration-700 ease-out ${index === 4 ? "from-[#b20a20] to-[#7c0010]" : "from-[#a50017] to-[#74000d]"} ${assembled ? "scale-100 rotate-0 opacity-100" : "opacity-0"}`}
                style={{
                  transitionDelay: `${delay}ms`,
                  transform: assembled ? "translate3d(0,0,0) rotate(0deg) scale(1)" : `translate3d(${column * 105}px, ${row * 105}px, 0) rotate(${(index - 4) * 13}deg) scale(.45)`,
                }}
              >
                {index === 4 && <span className="font-display text-[clamp(1.6rem,5vw,3.7rem)] font-black leading-none text-white">K</span>}
              </div>
            );
          })}
        </div>
        <div className="pointer-events-none absolute inset-[7%] rounded-[18%] ring-1 ring-white/10" />
      </div>

      <style jsx>{`
        .khata-cube {
          transform-style: preserve-3d;
          animation: khata-float 4.8s ease-in-out infinite;
          transition: transform 180ms ease-out;
        }
        @keyframes khata-float {
          0%, 100% { margin-top: 0; }
          50% { margin-top: -14px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .khata-cube { animation: none; }
        }
      `}</style>
    </div>
  );
}
