interface AdminProjectItem {
  id: string;
  title: string;
  role: string;
  description: string;
  techStack: string[];
  visitUrl: string;
  bannerWidth: number;
  bannerHeight: number;
  bannerBytes: number;
  sortOrder: number;
  published: boolean;
  updatedAtMs: number;
}

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export function initAdminLogin(): void {
  const form = document.getElementById('admin-login-form');
  if (!(form instanceof HTMLFormElement)) return;

  const usernameInput = document.getElementById('login-username') as HTMLInputElement | null;
  const passwordInput = document.getElementById('login-password') as HTMLInputElement | null;
  const submitBtn = document.getElementById('login-submit') as HTMLButtonElement | null;
  const errorBox = document.getElementById('login-error');
  const togglePassBtn = document.getElementById('toggle-password');
  const secretPath = form.dataset.secretPath ?? '';

  togglePassBtn?.addEventListener('click', () => {
    if (!passwordInput) return;
    const nextType = passwordInput.type === 'password' ? 'text' : 'password';
    passwordInput.type = nextType;
    togglePassBtn.setAttribute('aria-pressed', String(nextType === 'text'));
    togglePassBtn.setAttribute(
      'aria-label',
      nextType === 'text' ? 'Hide password' : 'Show password'
    );
    togglePassBtn.querySelector('[data-eye="show"]')?.classList.toggle('hidden', nextType === 'text');
    togglePassBtn.querySelector('[data-eye="hide"]')?.classList.toggle('hidden', nextType !== 'text');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!usernameInput || !passwordInput || !submitBtn || !errorBox) return;

    const username = usernameInput.value.trim();
    const password = passwordInput.value;
    if (!username || !password) {
      errorBox.textContent = 'Enter both username and password.';
      errorBox.hidden = false;
      return;
    }

    errorBox.hidden = true;
    submitBtn.disabled = true;
    const originalText = submitBtn.textContent ?? 'Sign in';
    submitBtn.textContent = 'Signing in...';

    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ username, password, secretPath }),
      });

      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        errorBox.textContent = payload.error ?? 'Sign-in failed.';
        errorBox.hidden = false;
        passwordInput.value = '';
        passwordInput.focus();
        return;
      }

      window.location.reload();
    } catch {
      errorBox.textContent = 'Network error. Please try again.';
      errorBox.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });
}

export function initAdminDashboard(): void {
  const root = document.getElementById('admin-dashboard-root');
  if (!root) return;

  const csrfToken = root.dataset.csrf ?? '';
  const initialJson = document.getElementById('initial-projects-data')?.textContent ?? '[]';
  let projects: AdminProjectItem[] = [];
  try {
    projects = JSON.parse(initialJson) as AdminProjectItem[];
  } catch {
    projects = [];
  }

  const form = document.getElementById('project-form') as HTMLFormElement | null;
  const formHeading = document.getElementById('form-mode-heading');
  const cancelEditBtn = document.getElementById('cancel-edit-btn') as HTMLButtonElement | null;
  const submitBtn = document.getElementById('project-submit-btn') as HTMLButtonElement | null;
  const statusBanner = document.getElementById('dashboard-status');
  const errorBanner = document.getElementById('dashboard-error');
  const logoutBtn = document.getElementById('admin-logout-btn') as HTMLButtonElement | null;

  const idInput = document.getElementById('field-project-id') as HTMLInputElement | null;
  const titleInput = document.getElementById('field-title') as HTMLInputElement | null;
  const roleInput = document.getElementById('field-role') as HTMLInputElement | null;
  const urlInput = document.getElementById('field-visit-url') as HTMLInputElement | null;
  const descInput = document.getElementById('field-description') as HTMLTextAreaElement | null;
  const descCounter = document.getElementById('description-counter');
  const customTechInput = document.getElementById('field-custom-tech') as HTMLInputElement | null;
  const sortInput = document.getElementById('field-sort-order') as HTMLInputElement | null;
  const publishedInput = document.getElementById('field-published') as HTMLInputElement | null;
  const bannerInput = document.getElementById('field-banner') as HTMLInputElement | null;
  const bannerPreviewWrap = document.getElementById('banner-preview-wrap');
  const bannerPreviewImg = document.getElementById('banner-preview-img') as HTMLImageElement | null;
  const bannerMeta = document.getElementById('banner-preview-meta');
  const bannerHint = document.getElementById('banner-required-hint');

  const listEl = document.getElementById('admin-projects-list');
  const emptyEl = document.getElementById('admin-projects-empty');
  const countEl = document.getElementById('admin-projects-count');

  const deleteDialog = document.getElementById('delete-confirm-dialog') as HTMLDialogElement | null;
  const deleteTitleEl = document.getElementById('delete-project-name');
  const confirmDeleteBtn = document.getElementById('confirm-delete-btn') as HTMLButtonElement | null;

  const techButtons = Array.from(
    document.querySelectorAll<HTMLButtonElement>('[data-tech-option]')
  );
  const selectedTech = new Set<string>();
  let pendingDeleteId: string | null = null;
  let objectPreviewUrl: string | null = null;

  function showNotice(message: string, isError = false): void {
    if (errorBanner) errorBanner.hidden = true;
    if (statusBanner) statusBanner.hidden = true;
    const target = isError ? errorBanner : statusBanner;
    if (!target) return;
    target.textContent = message;
    target.hidden = false;
  }

  function syncTechButtons(): void {
    techButtons.forEach((btn) => {
      const slug = btn.dataset.techOption ?? '';
      const active = selectedTech.has(slug);
      btn.setAttribute('aria-pressed', String(active));
      btn.dataset.selected = String(active);
    });
  }

  function updateDescCounter(): void {
    if (!descInput || !descCounter) return;
    descCounter.textContent = `${descInput.value.length} / 600`;
  }

  function clearObjectPreview(): void {
    if (objectPreviewUrl) {
      URL.revokeObjectURL(objectPreviewUrl);
      objectPreviewUrl = null;
    }
  }

  function resetForm(): void {
    if (!form) return;
    form.reset();
    if (idInput) idInput.value = '';
    if (sortInput) sortInput.value = '0';
    if (publishedInput) publishedInput.checked = true;
    selectedTech.clear();
    syncTechButtons();
    clearObjectPreview();
    if (bannerPreviewWrap) bannerPreviewWrap.hidden = true;
    if (bannerPreviewImg) bannerPreviewImg.src = '';
    if (bannerMeta) bannerMeta.textContent = '';
    if (bannerHint) bannerHint.textContent = 'Required for new projects. PNG, JPEG, or WebP up to 5 MB.';
    if (formHeading) formHeading.textContent = 'Add New Project';
    if (submitBtn) submitBtn.textContent = 'Publish project';
    if (cancelEditBtn) cancelEditBtn.hidden = true;
    updateDescCounter();
  }

  function enterEditMode(project: AdminProjectItem): void {
    if (!idInput || !titleInput || !roleInput || !urlInput || !descInput || !sortInput || !publishedInput) {
      return;
    }
    clearObjectPreview();
    if (bannerInput) bannerInput.value = '';
    idInput.value = project.id;
    titleInput.value = project.title;
    roleInput.value = project.role;
    urlInput.value = project.visitUrl;
    descInput.value = project.description;
    sortInput.value = String(project.sortOrder);
    publishedInput.checked = project.published;

    const knownSlugs = new Set(techButtons.map((b) => b.dataset.techOption ?? ''));
    selectedTech.clear();
    const customTags: string[] = [];
    for (const item of project.techStack) {
      if (knownSlugs.has(item.toLowerCase())) {
        selectedTech.add(item.toLowerCase());
      } else {
        customTags.push(item);
      }
    }
    syncTechButtons();
    if (customTechInput) customTechInput.value = customTags.join(', ');

    if (bannerPreviewWrap && bannerPreviewImg && bannerMeta) {
      bannerPreviewImg.src = `/api/projects/${project.id}/image?v=${project.updatedAtMs}`;
      bannerMeta.textContent = `Current banner: ${project.bannerWidth}x${project.bannerHeight} WebP (${Math.max(1, Math.round(project.bannerBytes / 1024))} KB)`;
      bannerPreviewWrap.hidden = false;
    }
    if (bannerHint) {
      bannerHint.textContent = 'Optional when editing. Leave empty to keep current optimized banner.';
    }
    if (formHeading) formHeading.textContent = 'Edit Project';
    if (submitBtn) submitBtn.textContent = 'Save changes';
    if (cancelEditBtn) cancelEditBtn.hidden = false;
    updateDescCounter();
    titleInput.focus();
  }

  function formatKb(bytes: number): string {
    return `${Math.max(1, Math.round(bytes / 1024))} KB WebP`;
  }

  function renderProjectsList(): void {
    if (!listEl || !emptyEl || !countEl) return;
    countEl.textContent = `${projects.length} ${projects.length === 1 ? 'project' : 'projects'}`;

    if (projects.length === 0) {
      listEl.innerHTML = '';
      emptyEl.hidden = false;
      return;
    }

    emptyEl.hidden = true;
    listEl.innerHTML = '';

    for (const item of projects) {
      const li = document.createElement('li');
      li.dataset.spotlightCard = '';
      li.className =
        'spotlight-card flex flex-col gap-4 rounded-md border border-border bg-surface p-4 sm:flex-row sm:items-start';

      const thumbWrap = document.createElement('div');
      thumbWrap.className =
        'aspect-[16/9] w-full shrink-0 overflow-hidden rounded-sm border border-border bg-canvas sm:w-32';
      const img = document.createElement('img');
      img.src = `/api/projects/${item.id}/image?v=${item.updatedAtMs}`;
      img.alt = `${item.title} banner thumbnail`;
      img.width = item.bannerWidth;
      img.height = item.bannerHeight;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.className = 'h-full w-full object-cover';
      thumbWrap.appendChild(img);

      const content = document.createElement('div');
      content.className = 'min-w-0 flex-1 space-y-1.5';

      const topRow = document.createElement('div');
      topRow.className = 'flex flex-wrap items-center gap-2';

      const titleEl = document.createElement('h3');
      titleEl.className = 'font-serif text-lg leading-snug font-normal text-ink';
      titleEl.textContent = item.title;

      const statusBadge = document.createElement('span');
      statusBadge.className = item.published
        ? 'inline-flex items-center rounded-sm border border-forest-border bg-forest-surface px-2 py-0.5 text-[11px] font-medium text-forest-soft'
        : 'inline-flex items-center rounded-sm border border-border bg-surface-hover px-2 py-0.5 text-[11px] font-medium text-ink-muted';
      statusBadge.textContent = item.published ? 'Published' : 'Draft';

      topRow.append(titleEl, statusBadge);

      const roleEl = document.createElement('p');
      roleEl.className = 'text-xs font-medium text-forest';
      roleEl.textContent = item.role;

      const descEl = document.createElement('p');
      descEl.className = 'line-clamp-2 text-xs leading-relaxed text-ink-muted';
      descEl.textContent = item.description;

      const metaEl = document.createElement('p');
      metaEl.className = 'text-[11px] text-ink-muted';
      metaEl.textContent = `${item.techStack.join(', ')} | ${formatKb(item.bannerBytes)} | Order ${item.sortOrder}`;

      const actions = document.createElement('div');
      actions.className = 'flex flex-wrap items-center gap-2 pt-2';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className =
        'inline-flex min-h-[44px] items-center rounded-sm border border-border bg-surface-hover px-3 text-xs font-medium text-ink transition-colors hover:border-forest-border hover:bg-forest-surface hover:text-forest-soft';
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', () => enterEditMode(item));

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className =
        'inline-flex min-h-[44px] items-center rounded-sm border border-border bg-canvas px-3 text-xs font-medium text-ink-muted transition-colors hover:border-border-strong hover:text-ink';
      deleteBtn.textContent = 'Delete';
      deleteBtn.addEventListener('click', () => {
        pendingDeleteId = item.id;
        if (deleteTitleEl) deleteTitleEl.textContent = item.title;
        deleteDialog?.showModal();
      });

      const trimmedUrl = item.visitUrl.trim();
      if (trimmedUrl) {
        const visitLink = document.createElement('a');
        visitLink.href = trimmedUrl;
        visitLink.target = '_blank';
        visitLink.rel = 'noopener noreferrer';
        visitLink.className =
          'inline-flex min-h-[44px] items-center rounded-sm border border-border bg-canvas px-3 text-xs font-medium text-ink-muted transition-colors hover:border-border-strong hover:text-ink';
        visitLink.textContent = 'Visit';
        actions.append(editBtn, visitLink, deleteBtn);
      } else {
        actions.append(editBtn, deleteBtn);
      }
      content.append(topRow, roleEl, descEl, metaEl, actions);
      li.append(thumbWrap, content);
      listEl.appendChild(li);
    }
  }

  async function refreshProjects(): Promise<void> {
    const response = await fetch('/api/admin/projects', { credentials: 'same-origin' });
    if (!response.ok) {
      if (response.status === 404 || response.status === 401) {
        window.location.reload();
      }
      return;
    }
    const payload = (await response.json()) as { items?: AdminProjectItem[] };
    projects = Array.isArray(payload.items) ? payload.items : [];
    renderProjectsList();
  }

  techButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const slug = btn.dataset.techOption ?? '';
      if (!slug) return;
      if (selectedTech.has(slug)) {
        selectedTech.delete(slug);
      } else if (selectedTech.size < 10) {
        selectedTech.add(slug);
      }
      syncTechButtons();
    });
  });

  descInput?.addEventListener('input', updateDescCounter);

  bannerInput?.addEventListener('change', () => {
    clearObjectPreview();
    const file = bannerInput.files?.[0];
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      showNotice('Banner file exceeds 5 MB limit. Choose a smaller PNG, JPEG, or WebP file.', true);
      bannerInput.value = '';
      return;
    }
    objectPreviewUrl = URL.createObjectURL(file);
    if (bannerPreviewWrap && bannerPreviewImg && bannerMeta) {
      bannerPreviewImg.src = objectPreviewUrl;
      bannerMeta.textContent = `Selected: ${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB, will optimize to WebP)`;
      bannerPreviewWrap.hidden = false;
    }
  });

  cancelEditBtn?.addEventListener('click', resetForm);

  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!titleInput || !roleInput || !urlInput || !descInput || !submitBtn) return;

    const customList = (customTechInput?.value ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const mergedTech = Array.from(new Set([...selectedTech, ...customList])).slice(0, 10);

    if (mergedTech.length === 0) {
      showNotice('Select at least one technology from the tech stack list.', true);
      return;
    }

    const editingId = idInput?.value.trim() ?? '';
    const file = bannerInput?.files?.[0];
    if (!editingId && !file) {
      showNotice('Upload a project banner image (PNG, JPEG, or WebP).', true);
      return;
    }

    const fd = new FormData();
    fd.set('title', titleInput.value.trim());
    fd.set('role', roleInput.value.trim());
    fd.set('visitUrl', urlInput.value.trim());
    fd.set('description', descInput.value.trim());
    fd.set('techStack', JSON.stringify(mergedTech));
    fd.set('sortOrder', sortInput?.value.trim() || '0');
    fd.set('published', publishedInput?.checked ? 'true' : 'false');
    if (file) {
      fd.set('banner', file);
    }

    submitBtn.disabled = true;
    const prevLabel = submitBtn.textContent ?? 'Save';
    submitBtn.textContent = 'Optimizing & saving...';

    try {
      const endpoint = editingId
        ? `/api/admin/projects/${encodeURIComponent(editingId)}`
        : '/api/admin/projects';
      const method = editingId ? 'PATCH' : 'POST';
      const response = await fetch(endpoint, {
        method,
        headers: { 'X-CSRF-Token': csrfToken },
        credentials: 'same-origin',
        body: fd,
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        project?: AdminProjectItem;
      };

      if (!response.ok) {
        showNotice(payload.error ?? 'Unable to save project.', true);
        return;
      }

      const savedBytes = payload.project?.bannerBytes ?? 0;
      const savedMsg = editingId
        ? 'Project updated.'
        : `Project saved (${formatKb(savedBytes)}).`;
      resetForm();
      await refreshProjects();
      showNotice(savedMsg, false);
    } catch {
      showNotice('Network error while saving project.', true);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = prevLabel;
    }
  });

  deleteDialog?.querySelectorAll('[data-dialog-close]').forEach((el) => {
    el.addEventListener('click', () => {
      pendingDeleteId = null;
      deleteDialog.close();
    });
  });

  deleteDialog?.addEventListener('click', (event) => {
    if (event.target === deleteDialog) {
      pendingDeleteId = null;
      deleteDialog.close();
    }
  });

  confirmDeleteBtn?.addEventListener('click', async () => {
    if (!pendingDeleteId || !deleteDialog) return;
    const targetId = pendingDeleteId;
    confirmDeleteBtn.disabled = true;
    confirmDeleteBtn.textContent = 'Deleting...';

    try {
      const response = await fetch(`/api/admin/projects/${encodeURIComponent(targetId)}`, {
        method: 'DELETE',
        headers: { 'X-CSRF-Token': csrfToken },
        credentials: 'same-origin',
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        showNotice(payload.error ?? 'Failed to delete project.', true);
        return;
      }
      if (idInput?.value === targetId) {
        resetForm();
      }
      await refreshProjects();
      showNotice('Project deleted.', false);
    } catch {
      showNotice('Network error while deleting project.', true);
    } finally {
      pendingDeleteId = null;
      confirmDeleteBtn.disabled = false;
      confirmDeleteBtn.textContent = 'Delete project';
      deleteDialog.close();
    }
  });

  logoutBtn?.addEventListener('click', async () => {
    logoutBtn.disabled = true;
    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { 'X-CSRF-Token': csrfToken },
        credentials: 'same-origin',
      });
    } finally {
      window.location.reload();
    }
  });

  updateDescCounter();
  renderProjectsList();
}
