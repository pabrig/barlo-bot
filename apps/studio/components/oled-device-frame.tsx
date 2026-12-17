import type { ReactNode } from 'react';

type OledDeviceFrameProps = {
  children: ReactNode;
  caption?: string;
  subtitle?: string;
};

export function OledDeviceFrame({ children, caption, subtitle }: OledDeviceFrameProps) {
  return (
    <div className="mx-auto w-full max-w-md">
      <div className="rounded-[2rem] border border-zinc-700/60 bg-gradient-to-b from-zinc-800/95 to-zinc-950 px-4 pb-4 pt-3.5 shadow-[0_16px_48px_rgba(0,0,0,0.55)]">
        <div className="mb-2.5 flex items-center justify-between px-1">
          <span className="font-brand text-xs font-semibold tracking-wide text-zinc-400">Barlo</span>
          <span className="font-mono text-[10px] text-zinc-600">128 × 64</span>
        </div>
        <div className="oled-screen-bezel overflow-hidden rounded-2xl bg-black ring-1 ring-white/[0.06]">
          {children}
        </div>
        {caption ? (
          <p className="mt-3 text-center font-sans text-sm font-medium leading-snug text-zinc-300">
            {caption}
          </p>
        ) : null}
        {subtitle ? (
          <p className="mt-1 text-center font-sans text-xs leading-relaxed text-zinc-500">{subtitle}</p>
        ) : null}
      </div>
    </div>
  );
}