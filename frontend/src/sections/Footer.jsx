export default function Footer({ onNavigateGenerator, onNavigateLanding }) {
  return (
    <footer className="border-t border-[#353139] bg-[#101014] py-12 text-[#A9A3A0]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-sm bg-[#FF6500]" />
              <span className="font-display text-lg font-extrabold text-[#FFF8F2]">
                Brief<span className="text-[#FF6500]">Ready</span>
              </span>
            </div>
            <p className="mt-2 max-w-md text-sm leading-relaxed">
              AI-Powered Project Requirement Analysis & Brief Generation Platform. Built with React, Vite, Tailwind CSS, FastAPI, Pydantic, and Gemini AI.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm">
            <button
              type="button"
              onClick={() => onNavigateLanding('#home')}
              className="hover:text-[#FFF8F2] transition-colors cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => onNavigateLanding('#how-it-works')}
              className="hover:text-[#FFF8F2] transition-colors cursor-pointer"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => onNavigateLanding('#features')}
              className="hover:text-[#FFF8F2] transition-colors cursor-pointer"
            >
              Features
            </button>
            <button
              type="button"
              onClick={onNavigateGenerator}
              className="font-semibold text-[#FF7900] hover:text-[#FF6500] transition-colors cursor-pointer"
            >
              Open Brief Generator →
            </button>
          </div>
        </div>

        <div className="mt-8 border-t border-[#353139] pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <span>BriefReady Round 2 Implementation</span>
          <span>Evidence-backed • Zero fabricated requirements</span>
        </div>
      </div>
    </footer>
  );
}
