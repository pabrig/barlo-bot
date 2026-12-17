import type { ReactNode } from 'react';

type OledDeviceFrameProps = {
  children: ReactNode;
  caption?: string;
};

export function OledDeviceFrame({ children, caption }: OledDeviceFrameProps) {
  return (
    <div className="mx-auto w-full max-w-sm">
      <div className="rounded-[1.65rem] border border-zinc-600/70 bg-gradient-to-b from-zinc-800/90 to-zinc-900 px-3.5 pb-3.5 pt-3 shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
        <div className="mb-2 flex items-center justify-between px-0.5 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
          <span>Barlo</span>
          <span>128×64</span>
        </div>
        <div className="overflow-hidden rounded-md bg-black ring-1 ring-zinc-700/90">{children}</div>
        {caption ? <p className="mt-2.5 text-center text-xs leading-snug text-zinc-500">{caption}</p> : null}
      </div>
    </div>
  );
}