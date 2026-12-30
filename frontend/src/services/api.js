const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

function buildUrl(path) {
  return API_BASE ? `${API_BASE}${path}` : path;
}

async function parseApiError(response, fallbackMessage) {
  let detail = null;
  try {
    const payload = await response.json();
    detail = payload?.detail ?? payload;
  } catch {
    detail = { message: `Request failed with status ${response.status}` };
  }

  let message = fallbackMessage;
  let code = 'API_ERROR';
  let canUseDemo = false;

  if (typeof detail === 'string') {
    message = detail;
  } else if (Array.isArray(detail) && detail.length > 0) {
    // FastAPI Pydantic validation error array
    const first = detail[0];
    const cleanMsg = (first?.msg || '').replace(/^Value error,\s*/i, '');
    message = cleanMsg || fallbackMessage;
    code = 'VALIDATION_ERROR';
  } else if (detail && typeof detail === 'object') {
    message = detail.message || fallbackMessage;
    code = detail.code || 'API_ERROR';
    canUseDemo = Boolean(detail.can_use_demo);
  }

  const error = new Error(message);
  error.code = code;
  error.canUseDemo = canUseDemo;
  error.status = response.status;
  return error;
}

async function apiFetch(path, options = {}, fallbackMessage = 'Request failed.') {
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(buildUrl(path), {
    ...options,
    headers,
    credentials: 'include', // Send & receive secure HTTP-only session cookies
  });

  if (!response.ok) {
    throw await parseApiError(response, fallbackMessage);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export async function checkBackendHealth() {
  return apiFetch('/api/health', { method: 'GET' }, 'Backend health check failed.');
}

// ==========================================
// Brief Generation & Export API (Guest + Auth)
// ==========================================

export async function analyzeProjectRequest(rawRequest, mode = 'gemini') {
  return apiFetch(
    '/api/briefs/analyze',
    {
      method: 'POST',
      body: JSON.stringify({ raw_request: rawRequest, mode }),
    },
    'Unable to analyze project request.'
  );
}

async function downloadExportFile(endpoint, brief, extension) {
  const response = await fetch(buildUrl(endpoint), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(brief),
  });

  if (!response.ok) {
    throw await parseApiError(
      response,
      `Failed to export ${extension.toUpperCase()} document.`
    );
  }

  const blob = await response.blob();
  const slug = (brief.project_title || 'briefready-brief')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  const filename = `${slug || 'briefready-brief'}.${extension}`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function exportBriefAsPdf(brief) {
  return downloadExportFile('/api/briefs/export/pdf', brief, 'pdf');
}

export function exportBriefAsDocx(brief) {
  return downloadExportFile('/api/briefs/export/docx', brief, 'docx');
}

// ==========================================
// Authentication API (HTTP-Only Cookie Sessions)
// ==========================================

export async function registerUser({ fullName, email, password, confirmPassword }) {
  return apiFetch(
    '/api/auth/register',
    {
      method: 'POST',
      body: JSON.stringify({
        full_name: fullName,
        email,
        password,
        confirm_password: confirmPassword,
      }),
    },
    'Unable to create your account.'
  );
}

export async function loginUser({ email, password }) {
  return apiFetch(
    '/api/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    },
    'Unable to sign in.'
  );
}

export async function logoutUser() {
  return apiFetch('/api/auth/logout', { method: 'POST' }, 'Unable to sign out.');
}

export async function fetchCurrentUser() {
  return apiFetch('/api/auth/me', { method: 'GET' }, 'Not authenticated.');
}

// ==========================================
// Saved Projects API (Authenticated, User-Isolated)
// ==========================================

export async function listProjects({ search = '', status = '', sort = 'updated_desc' } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (status && status !== 'all') params.set('status', status);
  if (sort) params.set('sort', sort);
  const query = params.toString();
  return apiFetch(
    `/api/projects${query ? `?${query}` : ''}`,
    { method: 'GET' },
    'Unable to load your saved projects.'
  );
}

export async function createProject({ title, originalRequest, briefData, status = 'draft' }) {
  return apiFetch(
    '/api/projects',
    {
      method: 'POST',
      body: JSON.stringify({
        title,
        original_request: originalRequest,
        brief_data: briefData,
        status,
      }),
    },
    'Unable to save project.'
  );
}

export async function getProject(projectId) {
  return apiFetch(
    `/api/projects/${encodeURIComponent(projectId)}`,
    { method: 'GET' },
    'Unable to open saved project.'
  );
}

export async function updateProject(projectId, updates) {
  const payload = {};
  if (updates.title !== undefined) payload.title = updates.title;
  if (updates.originalRequest !== undefined) payload.original_request = updates.originalRequest;
  if (updates.briefData !== undefined) payload.brief_data = updates.briefData;
  if (updates.status !== undefined) payload.status = updates.status;

  return apiFetch(
    `/api/projects/${encodeURIComponent(projectId)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    'Unable to update project.'
  );
}

export async function deleteProject(projectId) {
  return apiFetch(
    `/api/projects/${encodeURIComponent(projectId)}`,
    { method: 'DELETE' },
    'Unable to delete project.'
  );
}

// ==========================================
// Clipboard Text Formatters
// ==========================================

export function formatSectionAsText(sectionKey, brief) {
  if (!brief) return '';

  switch (sectionKey) {
    case 'overview':
      return [
        `# 1. Project Overview — ${brief.project_title}`,
        `Purpose: ${brief.project_purpose}`,
        `Summary: ${brief.overview}`,
        brief.objectives?.length
          ? `Objectives:\n${brief.objectives.map((o) => `- ${o}`).join('\n')}`
          : '',
        brief.target_users?.length
          ? `Intended Users: ${brief.target_users.join(', ')}`
          : '',
      ]
        .filter(Boolean)
        .join('\n\n');

    case 'confirmed_requirements':
      return [
        '# 2. Confirmed Requirements (Evidence-Backed)',
        ...(brief.confirmed_requirements?.length
          ? brief.confirmed_requirements.map(
              (r, i) =>
                `${i + 1}. [${r.category}] ${r.description}\n   Supporting quote: "${r.source_quote}" (Status: ${r.status})`
            )
          : ['No explicitly confirmed requirements extracted.']),
      ].join('\n\n');

    case 'unclear_wording':
      return [
        '# 3. Unclear Wording',
        ...(brief.unclear_wording?.length
          ? brief.unclear_wording.map(
              (u, i) =>
                `${i + 1}. "${u.original_quote}"\n   Why unclear: ${u.reason}\n   Clarification needed: ${u.clarification_needed}`
            )
          : ['No ambiguous phrases flagged.']),
      ].join('\n\n');

    case 'missing_decisions':
      return [
        '# 4. Missing Decisions',
        ...(brief.missing_decisions?.length
          ? brief.missing_decisions.map(
              (m, i) => `${i + 1}. [${m.priority.toUpperCase()}] ${m.decision}\n   Why it matters: ${m.reason}`
            )
          : ['No missing decisions listed.']),
      ].join('\n\n');

    case 'original_request':
      return `# 5. Original Request\n\n"${brief.original_request}"`;

    case 'deliverables':
      return [
        '# 6. Deliverables Checklist',
        ...(brief.deliverables?.length
          ? brief.deliverables.map(
              (d) => `- [${d.completed ? 'x' : ' '}] [${d.category}] ${d.title}`
            )
          : ['No deliverables listed.']),
      ].join('\n');

    case 'clarification_questions':
      return [
        '# 7. Client Clarification Questions',
        ...(brief.clarification_questions?.length
          ? brief.clarification_questions.map(
              (q, i) => `${i + 1}. [${q.priority.toUpperCase()} | ${q.focus_area}] ${q.question}`
            )
          : ['No clarification questions listed.']),
      ].join('\n\n');

    case 'potential_conflicts':
      return [
        '# 8. Potential Conflicts',
        ...(brief.potential_conflicts?.length
          ? brief.potential_conflicts.map(
              (c, i) =>
                `${i + 1}. ${c.summary}\n   Quote A: "${c.quote_a}"\n   Quote B: "${c.quote_b}"${
                  c.impact ? `\n   Impact: ${c.impact}` : ''
                }`
            )
          : ['No conflicts detected in the supplied request.']),
      ].join('\n\n');

    case 'custom_notes':
      return `# Team Notes\n\n${brief.custom_notes || '(No custom notes added)'}`;

    default:
      return '';
  }
}

export function formatCompleteBriefAsText(brief) {
  if (!brief) return '';
  const sections = [
    `${brief.project_title}\nGenerated via BriefReady (${brief.analysis_mode?.toUpperCase() || 'GEMINI'}${
      brief.model_used ? ` • ${brief.model_used}` : ''
    })`,
    formatSectionAsText('overview', brief),
    formatSectionAsText('confirmed_requirements', brief),
    formatSectionAsText('unclear_wording', brief),
    formatSectionAsText('missing_decisions', brief),
    formatSectionAsText('deliverables', brief),
    formatSectionAsText('clarification_questions', brief),
    formatSectionAsText('potential_conflicts', brief),
    formatSectionAsText('original_request', brief),
  ];

  if (brief.custom_notes?.trim()) {
    sections.push(formatSectionAsText('custom_notes', brief));
  }

  return sections.join('\n\n---\n\n');
}
