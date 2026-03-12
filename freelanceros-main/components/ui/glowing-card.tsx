import { GlowingEffect } from "@/components/ui/glowing-effect";
import { cn } from "@/lib/utils";

export function GlowingCard({ children, className }: { children: React.ReactNode, className?: string }) {
  return (
    <div className={cn("relative h-full rounded-2xl border-[0.75px] border-gray-800/40 p-1 md:p-1.5", className)}>
      <GlowingEffect
        spread={40}
        glow={true}
        disabled={false}
        proximity={64}
        inactiveZone={0.01}
        borderWidth={2}
      />
      <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-xl border border-gray-800/60 bg-[#161b22]/80 backdrop-blur-md p-5 shadow-sm">
        {children}
      </div>
    </div>
  );
}