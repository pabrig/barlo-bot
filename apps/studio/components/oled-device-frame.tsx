import type { ReactNode } from 'react';

type OledDeviceFrameProps = {
  children: ReactNode;
  caption?: string;
  subtitle?: string;
};

export function OledDeviceFrame({ children, caption, subtitle }: OledDeviceFrameProps) {
  return (
    <div className="mx-auto w-full max-w-md">
      <div className="studio-device-shell">
        <div className="studio-device-shell-header">
          <span>AUX DISPLAY</span>
          <span className="text-visor-dim">128×64 MONO</span>
        </div>
        <div className="oled-screen-bezel overflow-hidden bg-black">
          {children}
        </div>
        {caption ? (
          <p className="mt-2 text-center font-mono text-xs text-visor-phosphor">{caption}</p>
        ) : null}
        {subtitle ? (
          <p className="mt-1 text-center font-mono text-[10px] uppercase tracking-widest text-visor-dim">
            {subtitle}
          </p>
        ) : null}
      </div>
    </div>
  );
}