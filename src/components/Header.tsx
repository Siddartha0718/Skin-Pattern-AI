interface HeaderProps {
  isAuthenticated: boolean;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onNavigate: (target: 'analyze' | 'history' | 'guide') => void;
}

export function Header({
  isAuthenticated,
  authBusy,
  onSignIn,
  onSignOut,
  onNavigate,
}: HeaderProps) {
  return (
    <header className="w-full bg-[#FFFFFF] border-b border-[#DCE4E8]">
      <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('analyze');
          }}
          className="font-display text-lg font-bold tracking-tight text-[#14232B] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F766E] rounded-sm"
        >
          Skin Pattern AI
        </a>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#52646E]"
        >
          <button
            type="button"
            onClick={() => onNavigate('analyze')}
            className="hover:text-[#14232B] transition-colors whitespace-nowrap shrink-0 cursor-pointer hover:underline underline-offset-4"
          >
            Analyze
          </button>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="hover:text-[#14232B] transition-colors whitespace-nowrap shrink-0 cursor-pointer hover:underline underline-offset-4"
          >
            History
          </button>
          <button
            type="button"
            onClick={() => onNavigate('guide')}
            className="hover:text-[#14232B] transition-colors whitespace-nowrap shrink-0 cursor-pointer hover:underline underline-offset-4"
          >
            Guide
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={onSignOut}
              disabled={authBusy}
              className="px-4 py-2 text-sm font-medium text-[#14232B] bg-[#EFF3F5] hover:bg-[#E2E8EC] border border-[#DCE4E8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="px-4 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#0D625C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
            >
              {authBusy ? 'Signing In...' : 'Sign In'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
