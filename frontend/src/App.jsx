import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import Navbar from './components/Navbar';
import Toast from './components/Toast';
import AuthPromptModal from './components/AuthPromptModal';
import LandingPage from './pages/LandingPage';
import GeneratorPage from './pages/GeneratorPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProjectsPage from './pages/ProjectsPage';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useBriefWorkspace } from './hooks/useBriefWorkspace';
import { getProject } from './services/api';

function parseRoute(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  if (clean === '/generate' || clean === '/workspace') {
    return { view: 'generator', projectId: null };
  }
  if (clean === '/login') {
    return { view: 'login', projectId: null };
  }
  if (clean === '/register' || clean === '/signup') {
    return { view: 'register', projectId: null };
  }
  if (clean === '/projects') {
    return { view: 'projects', projectId: null };
  }
  const projectMatch = clean.match(/^\/projects\/([0-9a-fA-F-]{8,})$/);
  if (projectMatch) {
    return { view: 'generator', projectId: projectMatch[1] };
  }
  return { view: 'landing', projectId: null };
}

function BriefReadyShell() {
  const { isAuthenticated, authChecked, logout } = useAuth();
  const workspace = useBriefWorkspace();

  const initialRoute = parseRoute(window.location.pathname);
  const [activeView, setActiveView] = useState(initialRoute.view);
  const [routeProjectId, setRouteProjectId] = useState(initialRoute.projectId);
  const [loadingProject, setLoadingProject] = useState(false);

  const [toast, setToast] = useState(null);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  const [returnToPath, setReturnToPath] = useState(null);
  const [returnNotice, setReturnNotice] = useState('');

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3400);
  }, []);

  const pushPath = useCallback((path, replace = false) => {
    if (window.location.pathname !== path) {
      if (replace) {
        window.history.replaceState({}, '', path);
      } else {
        window.history.pushState({}, '', path);
      }
    }
    const parsed = parseRoute(path);
    setActiveView(parsed.view);
    setRouteProjectId(parsed.projectId);
  }, []);

  // Support browser back/forward buttons
  useEffect(() => {
    const onPopState = () => {
      const parsed = parseRoute(window.location.pathname);
      setActiveView(parsed.view);
      setRouteProjectId(parsed.projectId);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Protect /projects and /projects/:id routes
  useEffect(() => {
    if (!authChecked) return;
    if ((activeView === 'projects' || routeProjectId) && !isAuthenticated) {
      const targetPath = routeProjectId ? `/projects/${routeProjectId}` : '/projects';
      setReturnToPath(targetPath);
      setReturnNotice('Please sign in to access your saved projects.');
      pushPath('/login', true);
    }
  }, [authChecked, activeView, routeProjectId, isAuthenticated, pushPath]);

  // Fetch saved project when navigating directly to /projects/:id while authenticated
  useEffect(() => {
    if (!authChecked || !isAuthenticated || !routeProjectId) return;
    if (workspace.activeProject?.id === routeProjectId && workspace.brief) return;

    let cancelled = false;
    setLoadingProject(true);
    getProject(routeProjectId)
      .then((detail) => {
        if (cancelled) return;
        workspace.loadSavedProject(detail);
      })
      .catch((err) => {
        if (cancelled) return;
        showToast(err.message || 'Could not open that saved project.', 'error');
        pushPath('/projects', true);
      })
      .finally(() => {
        if (!cancelled) setLoadingProject(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authChecked, isAuthenticated, routeProjectId]);

  const navigateToLanding = useCallback(
    (sectionHash = '#home') => {
      pushPath('/');
      setTimeout(() => {
        if (sectionHash && sectionHash !== '#home') {
          const el = document.querySelector(sectionHash);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
            return;
          }
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 60);
    },
    [pushPath]
  );

  const navigateToGenerator = useCallback(
    (preloadDemo = false) => {
      if (preloadDemo && !workspace.rawRequest.trim()) {
        workspace.loadDemoRequest();
      }
      pushPath('/generate');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [pushPath, workspace]
  );

  const navigateToNewProject = useCallback(() => {
    workspace.clearAll();
    pushPath('/generate');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pushPath, workspace]);

  const navigateToProjects = useCallback(() => {
    if (!isAuthenticated) {
      setReturnToPath('/projects');
      setReturnNotice('Sign in to open your My Projects dashboard.');
      pushPath('/login');
      return;
    }
    pushPath('/projects');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [isAuthenticated, pushPath]);

  const navigateToLogin = useCallback(
    (preserveReturn = false) => {
      if (!preserveReturn && activeView !== 'login' && activeView !== 'register') {
        setReturnToPath(null);
        setReturnNotice('');
      }
      pushPath('/login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeView, pushPath]
  );

  const navigateToRegister = useCallback(
    (preserveReturn = false) => {
      if (!preserveReturn && activeView !== 'login' && activeView !== 'register') {
        setReturnToPath(null);
        setReturnNotice('');
      }
      pushPath('/register');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeView, pushPath]
  );

  const handleRequireAuthForSave = useCallback(() => {
    setShowAuthPrompt(true);
  }, []);

  const handleAuthPromptSignIn = useCallback(() => {
    setShowAuthPrompt(false);
    setReturnToPath('/generate');
    setReturnNotice(
      'Your generated brief is safely preserved. Sign in to save it directly to My Projects.'
    );
    pushPath('/login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pushPath]);

  const handleAuthPromptRegister = useCallback(() => {
    setShowAuthPrompt(false);
    setReturnToPath('/generate');
    setReturnNotice(
      'Your generated brief is safely preserved. Create an account to save it directly to My Projects.'
    );
    pushPath('/register');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pushPath]);

  const handleAuthSuccess = useCallback(
    (user) => {
      showToast(`Welcome, ${user.full_name.split(' ')[0]}!`);
      const destination = returnToPath || (workspace.brief ? '/generate' : '/projects');
      setReturnToPath(null);
      setReturnNotice('');
      pushPath(destination, true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [pushPath, returnToPath, showToast, workspace.brief]
  );

  const handleOpenSavedProject = useCallback(
    async (projectId) => {
      setLoadingProject(true);
      pushPath(`/projects/${projectId}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      try {
        const detail = await getProject(projectId);
        workspace.loadSavedProject(detail);
      } catch (err) {
        showToast(err.message || 'Could not open saved project.', 'error');
        pushPath('/projects', true);
      } finally {
        setLoadingProject(false);
      }
    },
    [pushPath, showToast, workspace]
  );

  const handleProjectSaved = useCallback(
    (savedProject) => {
      if (savedProject?.id && window.location.pathname !== `/projects/${savedProject.id}`) {
        window.history.replaceState({}, '', `/projects/${savedProject.id}`);
        setRouteProjectId(savedProject.id);
      }
    },
    []
  );

  const handleLogout = useCallback(async () => {
    try {
      await logout();
      // Clear any loaded private saved project from workspace on logout
      if (workspace.activeProject?.id) {
        workspace.clearAll();
      }
      setReturnToPath(null);
      setReturnNotice('');
      pushPath('/', true);
      showToast('You have been signed out.');
    } catch {
      showToast('Signed out locally.', 'success');
      pushPath('/', true);
    }
  }, [logout, pushPath, showToast, workspace]);

  const renderMainContent = () => {
    if ((activeView === 'projects' || routeProjectId) && !authChecked) {
      return (
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="flex items-center gap-3 text-sm text-[#A9A3A0]">
            <Loader2 className="h-5 w-5 animate-spin text-[#FF7900]" />
            <span>Verifying your session...</span>
          </div>
        </div>
      );
    }

    if (activeView === 'login') {
      return (
        <motion.div
          key="login"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <LoginPage
            onSuccess={handleAuthSuccess}
            onNavigateRegister={() => navigateToRegister(true)}
            onNavigateLanding={navigateToLanding}
            hasUnsavedBrief={Boolean(workspace.brief && !workspace.activeProject?.id)}
            returnNotice={returnNotice}
          />
        </motion.div>
      );
    }

    if (activeView === 'register') {
      return (
        <motion.div
          key="register"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <RegisterPage
            onSuccess={handleAuthSuccess}
            onNavigateLogin={() => navigateToLogin(true)}
            onNavigateLanding={navigateToLanding}
            hasUnsavedBrief={Boolean(workspace.brief && !workspace.activeProject?.id)}
            returnNotice={returnNotice}
          />
        </motion.div>
      );
    }

    if (activeView === 'projects') {
      return (
        <motion.div
          key="projects"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <ProjectsPage
            onOpenProject={handleOpenSavedProject}
            onCreateNew={navigateToNewProject}
            showToast={showToast}
          />
        </motion.div>
      );
    }

    if (activeView === 'generator') {
      return (
        <motion.div
          key="generator"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <GeneratorPage
            workspace={workspace}
            onNavigateLanding={navigateToLanding}
            onNavigateProjects={navigateToProjects}
            onRequireAuthForSave={handleRequireAuthForSave}
            onProjectSaved={handleProjectSaved}
            showToast={showToast}
            loadingProject={loadingProject}
          />
        </motion.div>
      );
    }

    return (
      <motion.div
        key="landing"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
      >
        <LandingPage
          onNavigateGenerator={navigateToGenerator}
          onNavigateLanding={navigateToLanding}
        />
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen bg-[#101014] text-[#FFF8F2] flex flex-col">
      <Navbar
        activeView={activeView}
        onNavigateGenerator={() => navigateToGenerator(false)}
        onNavigateLanding={navigateToLanding}
        onNavigateLogin={() => navigateToLogin(false)}
        onNavigateRegister={() => navigateToRegister(false)}
        onNavigateProjects={navigateToProjects}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        <AnimatePresence mode="wait">{renderMainContent()}</AnimatePresence>
      </main>

      <AuthPromptModal
        isOpen={showAuthPrompt}
        projectTitle={workspace.brief?.project_title}
        onClose={() => setShowAuthPrompt(false)}
        onSignIn={handleAuthPromptSignIn}
        onRegister={handleAuthPromptRegister}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BriefReadyShell />
      </AuthProvider>
    </MotionConfig>
  );
}
