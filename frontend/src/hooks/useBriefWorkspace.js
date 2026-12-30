import { useCallback, useEffect, useState } from 'react';
import { analyzeProjectRequest, checkBackendHealth } from '../services/api';

const STORAGE_KEY = 'briefready_workspace_v2';

export const DEMO_REQUEST =
  "I need a responsive college management website for our institution. Students should be able to log in and view their attendance, internal marks, and academic announcements. Faculty members should be able to update attendance and marks. The administrator should manage student and faculty accounts. The website must work on mobile phones and desktops. We need the first version ready as soon as possible, preferably within two months. We haven't finalized the technology stack, hosting provider, budget, or exact number of users yet.";

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function useBriefWorkspace() {
  const saved = loadPersistedState();

  const [rawRequest, setRawRequest] = useState(saved?.rawRequest ?? '');
  const [brief, setBrief] = useState(saved?.brief ?? null);
  const [activeProject, setActiveProject] = useState(saved?.activeProject ?? null);
  const [isDirty, setIsDirty] = useState(Boolean(saved?.isDirty));
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0);
  const [errorState, setErrorState] = useState(null);
  const [backendStatus, setBackendStatus] = useState({
    checked: false,
    online: false,
    geminiConfigured: false,
    databaseConfigured: false,
    model: '',
  });

  useEffect(() => {
    let mounted = true;
    checkBackendHealth()
      .then((data) => {
        if (!mounted) return;
        setBackendStatus({
          checked: true,
          online: true,
          geminiConfigured: Boolean(data.gemini_configured),
          databaseConfigured: Boolean(data.database_configured),
          model: data.gemini_model || '',
        });
      })
      .catch(() => {
        if (!mounted) return;
        setBackendStatus({
          checked: true,
          online: false,
          geminiConfigured: false,
          databaseConfigured: false,
          model: '',
        });
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ rawRequest, brief, activeProject, isDirty })
      );
    } catch {
      // Ignore quota errors in private browsing
    }
  }, [rawRequest, brief, activeProject, isDirty]);

  useEffect(() => {
    if (!isAnalyzing) {
      setAnalysisStep(0);
      return;
    }
    const timer1 = setTimeout(() => setAnalysisStep(1), 600);
    const timer2 = setTimeout(() => setAnalysisStep(2), 1400);
    const timer3 = setTimeout(() => setAnalysisStep(3), 2300);
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, [isAnalyzing]);

  const validateInput = useCallback((text) => {
    const trimmed = text.trim();
    if (!trimmed) {
      return 'Please paste or enter a project request before generating a brief.';
    }
    if (trimmed.length < 10) {
      return 'Please provide at least 10 characters so BriefReady can extract meaningful requirements.';
    }
    if (trimmed.length > 15000) {
      return 'Request exceeds the 15,000-character limit. Please shorten the input.';
    }
    return null;
  }, []);

  const runAnalysis = useCallback(
    async (mode = 'gemini') => {
      const validationMessage = validateInput(rawRequest);
      if (validationMessage) {
        setErrorState({
          code: 'VALIDATION_ERROR',
          message: validationMessage,
          canUseDemo: false,
        });
        return false;
      }

      setErrorState(null);
      setIsAnalyzing(true);
      try {
        const result = await analyzeProjectRequest(rawRequest.trim(), mode);
        setBrief(result);
        setActiveProject(null); // New generation is a fresh unsaved brief until explicitly saved
        setIsDirty(true);
        return true;
      } catch (err) {
        setErrorState({
          code: err.code || 'API_ERROR',
          message:
            err.message || 'Analysis failed. Please verify backend connectivity and try again.',
          canUseDemo: err.canUseDemo ?? true,
        });
        return false;
      } finally {
        setIsAnalyzing(false);
      }
    },
    [rawRequest, validateInput]
  );

  const loadDemoRequest = useCallback(() => {
    setRawRequest(DEMO_REQUEST);
    setErrorState(null);
  }, []);

  const clearAll = useCallback(() => {
    setRawRequest('');
    setBrief(null);
    setActiveProject(null);
    setIsDirty(false);
    setErrorState(null);
  }, []);

  const clearInputOnly = useCallback(() => {
    setRawRequest('');
    setErrorState(null);
  }, []);

  const clearSavedLink = useCallback(() => {
    setActiveProject(null);
    setIsDirty(Boolean(brief));
  }, [brief]);

  const updateBrief = useCallback((updater) => {
    setBrief((prev) => {
      if (!prev) return prev;
      return typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
    });
    setIsDirty(true);
  }, []);

  const loadSavedProject = useCallback((projectDetail) => {
    if (!projectDetail) return;
    const loadedBrief = projectDetail.brief_data
      ? {
          ...projectDetail.brief_data,
          project_title: projectDetail.title || projectDetail.brief_data.project_title,
          original_request:
            projectDetail.original_request || projectDetail.brief_data.original_request || '',
        }
      : null;
    setRawRequest(projectDetail.original_request || '');
    setBrief(loadedBrief);
    setActiveProject({
      id: projectDetail.id,
      title: projectDetail.title,
      status: projectDetail.status || 'draft',
      created_at: projectDetail.created_at,
      updated_at: projectDetail.updated_at,
    });
    setIsDirty(false);
    setErrorState(null);
  }, []);

  const markProjectSaved = useCallback((projectDetail) => {
    if (!projectDetail) return;
    setActiveProject({
      id: projectDetail.id,
      title: projectDetail.title,
      status: projectDetail.status || 'draft',
      created_at: projectDetail.created_at,
      updated_at: projectDetail.updated_at,
    });
    setBrief((prev) =>
      prev ? { ...prev, project_title: projectDetail.title } : prev
    );
    setIsDirty(false);
  }, []);

  return {
    rawRequest,
    setRawRequest,
    brief,
    setBrief,
    updateBrief,
    activeProject,
    isDirty,
    loadSavedProject,
    markProjectSaved,
    clearSavedLink,
    isAnalyzing,
    analysisStep,
    errorState,
    setErrorState,
    backendStatus,
    runAnalysis,
    loadDemoRequest,
    clearAll,
    clearInputOnly,
  };
}
