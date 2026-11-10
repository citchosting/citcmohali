// apps/admin/src/app/(auth)/layout.tsx
import type { ReactNode } from 'react';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 bg-slate-900 text-slate-100">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center font-bold text-white text-xl shadow-lg shadow-blue-500/30">
            C
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">CITC Sapphire</h1>
            <p className="text-xs text-slate-400 font-medium">Enterprise Web CMS</p>
          </div>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-slate-800/90 backdrop-blur-sm py-8 px-6 shadow-2xl rounded-2xl sm:px-10 border border-slate-700/60">
          {children}
        </div>
      </div>
    </div>
  );
}

