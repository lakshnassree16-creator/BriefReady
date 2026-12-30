import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  FolderKanban,
  LogOut,
  Menu,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'how-it-works', label: 'How It Works', href: '#how-it-works' },
  { id: 'features', label: 'Features', href: '#features' },
  { id: 'about', label: 'About', href: '#about' },
];

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'U';
}

export default function Navbar({
  activeView,
  onNavigateGenerator,
  onNavigateLanding,
  onNavigateLogin,
  onNavigateRegister,
  onNavigateProjects,
  onLogout,
}) {
  const { user, isAuthenticated } = useAuth();
  const [activeNav, setActiveNav] = useState('home');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleLinkClick = (item) => {
    setActiveNav(item.id);
    setMobileOpen(false);
    if (activeView !== 'landing') {
      onNavigateLanding(item.href);
      return;
    }
    const target = document.querySelector(item.href);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#353139] bg-[#101014]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <button
          type="button"
          onClick={() => onNavigateLanding('#home')}
          className="group flex items-center gap-2.5 text-left focus:outline-none cursor-pointer"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF7900] to-[#E94B00] shadow-lg shadow-[#FF6500]/25 transition-transform duration-200 group-hover:scale-105">
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5 text-[#FFF8F2]"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 6h10l4 4v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
              <path d="M15 6v4h4" />
              <path d="M7.5 13.5l2 2 4.5-4.5" />
            </svg>
          </span>
          <span className="font-display text-lg font-extrabold tracking-tight text-[#FFF8F2]">
            Brief<span className="text-[#FF6500]">Ready</span>
          </span>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === 'landing' && activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item)}
                className={`relative px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                  isActive ? 'text-[#FFF8F2]' : 'text-[#A9A3A0] hover:text-[#FFF8F2]'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="nav-underline"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-[#FF6500]"
                  />
                )}
              </button>
            );
          })}

          {isAuthenticated && (
            <button
              type="button"
              onClick={onNavigateProjects}
              className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                activeView === 'projects'
                  ? 'text-[#FFF8F2]'
                  : 'text-[#A9A3A0] hover:text-[#FFF8F2]'
              }`}
            >
              <FolderKanban className="h-4 w-4 text-[#FF7900]" />
              My Projects
              {activeView === 'projects' && (
                <motion.span
                  layoutId="nav-underline"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-[#FF6500]"
                />
              )}
            </button>
          )}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          {isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={onNavigateGenerator}
                className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-[#FF6500] px-4 py-2 text-sm font-semibold text-[#FFF8F2] shadow-lg shadow-[#FF6500]/25 transition-all duration-200 hover:bg-[#FF7900] hover:-translate-y-0.5 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{activeView === 'generator' ? 'Workspace' : 'New Brief'}</span>
              </button>

              {/* Profile Dropdown */}
              <div className="relative hidden md:block" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#353139] bg-[#19191F] pl-1.5 pr-3 py-1.5 text-sm font-medium text-[#FFF8F2] hover:border-[#FF6500]/70 transition-colors cursor-pointer"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#FF7900] to-[#E94B00] text-xs font-bold text-[#FFF8F2]">
                    {getInitials(user?.full_name)}
                  </span>
                  <span className="max-w-[120px] truncate">{user?.full_name?.split(' ')[0]}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-[#A9A3A0] transition-transform ${
                      menuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {menuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      transition={{ duration: 0.16 }}
                      role="menu"
                      className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-[#353139] bg-[#19191F] shadow-2xl"
                    >
                      <div className="border-b border-[#353139] px-4 py-3">
                        <p className="truncate text-sm font-bold text-[#FFF8F2]">
                          {user?.full_name}
                        </p>
                        <p className="truncate text-xs text-[#A9A3A0]">{user?.email}</p>
                      </div>
                      <div className="p-1.5 space-y-0.5">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuOpen(false);
                            onNavigateProjects();
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-[#FFF8F2] hover:bg-[#101014] transition-colors cursor-pointer"
                        >
                          <FolderKanban className="h-4 w-4 text-[#FF7900]" />
                          My Projects
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuOpen(false);
                            onNavigateGenerator();
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-[#FFF8F2] hover:bg-[#101014] transition-colors cursor-pointer"
                        >
                          <Sparkles className="h-4 w-4 text-[#FF7900]" />
                          Brief Workspace
                        </button>
                      </div>
                      <div className="border-t border-[#353139] p-1.5">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuOpen(false);
                            onLogout();
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-[#D65C55] hover:bg-[#D65C55]/10 transition-colors cursor-pointer"
                        >
                          <LogOut className="h-4 w-4" />
                          Sign Out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onNavigateLogin}
                className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-[#353139] bg-[#19191F] px-3.5 py-2 text-sm font-semibold text-[#FFF8F2] hover:border-[#FF6500] transition-colors cursor-pointer"
              >
                <User className="h-3.5 w-3.5 text-[#FF7900]" />
                Sign In
              </button>
              <button
                type="button"
                onClick={onNavigateGenerator}
                className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-[#FF6500] px-4 py-2 text-sm font-semibold text-[#FFF8F2] shadow-lg shadow-[#FF6500]/25 transition-all duration-200 hover:bg-[#FF7900] hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
              >
                <span>{activeView === 'generator' ? 'Brief Workspace' : 'Try BriefReady'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex md:hidden items-center justify-center rounded-lg border border-[#353139] bg-[#19191F] p-2 text-[#FFF8F2] hover:border-[#FF6500] transition-colors"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-[#353139] bg-[#101014] md:hidden"
          >
            <div className="flex flex-col gap-1 px-4 py-4">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLinkClick(item)}
                  className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#FFF8F2] hover:bg-[#19191F] transition-colors"
                >
                  {item.label}
                </button>
              ))}

              {isAuthenticated ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onNavigateProjects();
                    }}
                    className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-[#FFF8F2] hover:bg-[#19191F]"
                  >
                    <FolderKanban className="h-4 w-4 text-[#FF7900]" />
                    My Projects
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onNavigateGenerator();
                    }}
                    className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6500] px-4 py-3 text-sm font-semibold text-[#FFF8F2]"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Brief Workspace</span>
                  </button>
                  <div className="mt-3 border-t border-[#353139] pt-3 px-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#FFF8F2]">{user?.full_name}</p>
                      <p className="truncate text-[11px] text-[#A9A3A0]">{user?.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        onLogout();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D65C55]/40 px-3 py-1.5 text-xs font-semibold text-[#D65C55]"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        onNavigateLogin();
                      }}
                      className="inline-flex items-center justify-center rounded-xl border border-[#353139] bg-[#19191F] px-3 py-2.5 text-sm font-semibold text-[#FFF8F2]"
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        onNavigateRegister();
                      }}
                      className="inline-flex items-center justify-center rounded-xl border border-[#FF6500]/50 bg-[#FF6500]/15 px-3 py-2.5 text-sm font-semibold text-[#FF7900]"
                    >
                      Register
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onNavigateGenerator();
                    }}
                    className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6500] px-4 py-3 text-sm font-semibold text-[#FFF8F2]"
                  >
                    <span>Try BriefReady</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
