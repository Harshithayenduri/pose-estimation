import { Activity, GraduationCap } from 'lucide-react';

// ===== Header with KL University logo placeholder and project title =====
export default function Header() {
  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-slate-200/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left: Logo + Title */}
          <div className="flex items-center gap-3">
            {/* KL University logo placeholder */}
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 shadow-md">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold font-heading text-slate-800 leading-tight">
                Pose Estimation Fitness Analytics
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block">
                KL University · Final Year Project
              </p>
            </div>
          </div>

          {/* Right: Tech badges */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-50 border border-brand-200">
              <Activity className="w-3.5 h-3.5 text-brand-600" />
              <span className="text-xs font-semibold text-brand-700">MediaPipe</span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent-50 border border-accent-200">
              <span className="w-2 h-2 rounded-full bg-accent-500 animate-pulse" />
              <span className="text-xs font-semibold text-accent-700">33 Landmarks</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
