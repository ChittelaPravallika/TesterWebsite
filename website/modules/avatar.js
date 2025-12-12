window.AvatarModule = (function() {
  const { apiGetAvatar, apiSelectAvatar } = window.PamApi;

  // Base URL for avatar images
  const AVATAR_BASE = "https://be.play-studios.ai/api/bo/v1/system/avatars/file/";

  let currentAvatars = [];
  
  // Define CSS variable fallbacks for robust inline styling
  const CSS_FALLBACKS = {
    '--text-primary': 'white',
    '--text-secondary': '#a0a0a0',
    '--bg-tertiary': 'rgba(0, 0, 0, 0.2)',
    '--border-color': 'rgba(255, 255, 255, 0.1)',
    '--card-bg': 'rgba(31, 41, 55, 0.8)',
    '--bg-secondary': 'rgba(31, 41, 55, 0.8)',
    '--primary-light': 'rgba(124, 58, 237, 0.15)',
    '--danger': 'red'
  };
  
  const getCssVar = (varName, fallback = 'inherit') => {
    const rootStyle = getComputedStyle(document.documentElement);
    return rootStyle.getPropertyValue(varName)?.trim() || CSS_FALLBACKS[varName] || fallback;
  }

  function init() {
    bindAvatar();
    bindSelectAvatar();
    bindTabNavigation();
    loadAvatar(); // Auto-load on init
  }

  function bindAvatar() {
    const btn = document.getElementById('btnLoadAvatar');
    if (btn) {
      btn.addEventListener('click', loadAvatar);
    }
  }

  function bindSelectAvatar() {
    const btn = document.getElementById('btnSelectAvatar');
    if (btn) {
      btn.addEventListener('click', handleSelectAvatar);
    }
  }

  function bindTabNavigation() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tabId = btn.getAttribute('data-tab');
        switchTab(tabId);
      });
    });
  }

  function switchTab(tabId) {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
    });

    document.querySelectorAll('.tab-pane').forEach(pane => {
      pane.style.display = 'none';
    });

    document.getElementById(tabId).style.display = 'block';
  }

  async function loadAvatar() {
    const display = document.getElementById('avatarDisplay');
    const grid = document.getElementById('avatarGrid');
    const loading = document.getElementById('avatarLoading');
    const empty = document.getElementById('avatarEmpty');
    const count = document.getElementById('avatarCount');

    if (loading) loading.style.display = 'flex';
    if (grid) grid.style.display = 'none';
    if (empty) empty.style.display = 'none';

    try {
      const res = await apiGetAvatar();

      // FIX: Target the new dedicated gallery container
      createDetailedDataView(res, 'avatarApiResultGallery');
      window.UIModule.createStructuredResponse(res, 'avatarResult');

      // Normalize array
      let avatars = [];
      if (Array.isArray(res)) avatars = res;
      else if (res?.available) avatars = res.available;
      else if (res?.avatars) avatars = res.avatars;
      else if (res?.items) avatars = res.items;

      // Attach full image URLs
      avatars = avatars.map(a => ({
        ...a,
        fullUrl: a.imageUrl ? AVATAR_BASE + a.imageUrl : null
      }));

      currentAvatars = avatars;

      if (count) count.textContent = avatars.length;

      if (!avatars.length) {
        display.innerHTML = '<div class="avatar-placeholder" style="font-size: 4rem;">👤</div>';
        loading.style.display = 'none';
        empty.style.display = 'block';
        updateCurrentAvatarInfo(null);
        updateAvatarStats([]);
        return;
      }

      const selected = avatars.find(a => a.selected || a.isSelected) || avatars[0];

      updateCurrentAvatarDisplay(selected);
      updateCurrentAvatarInfo(selected);
      renderAvatarGrid(avatars, selected);
      updateQuickSelect(avatars);
      updateAvatarStats(avatars);

    } catch (err) {
      // If apiGetAvatar fails, show the error in the default result tabs
      showError('avatarApiResultGallery', err); 
      showError('avatarResult', err); 
      updateCurrentAvatarInfo(null);
      if (empty) empty.style.display = 'block';
    } finally {
      if (loading) loading.style.display = 'none';
    }
  }

  // Function to create detailed data view with avatar images gallery
 function createDetailedDataView(data, containerId) {
  const container = document.getElementById(containerId);
  if (!container) {
    console.error(`Container ${containerId} not found in the DOM`);
    return; // Early return if container doesn't exist
  }
  
  try {
    // Rest of your existing code...
  } catch (error) {
    console.error('Error creating detailed data view:', error);
    // Fallback to raw error display
    if (container) {
      container.innerHTML = `
        <div class="error-result" style="color: ${getCssVar('--danger', 'red')};">
          <strong>Rendering Error:</strong> Failed to generate the detailed gallery view.
          <pre style="white-space: pre-wrap; word-break: break-all; font-family: monospace;">${error.message || 'Unknown error.'}</pre>
        </div>
      `;
    }
  }
}
  // Function to update the main avatar display
  function updateCurrentAvatarDisplay(avatar) {
    const display = document.getElementById('avatarDisplay');
    if (!display) return;

    if (avatar && avatar.fullUrl) {
      display.innerHTML = `
        <img src="${avatar.fullUrl}"
             alt="${avatar.name || 'Avatar'}"
             style="max-width: 100%; height: auto; border-radius: 12px;"
             onerror="this.onerror=null; this.parentElement.innerHTML='<div class=\\'avatar-placeholder\\' style=\\'font-size: 4rem;\\'>👤</div>'">
      `;
    } else {
      display.innerHTML = '<div class="avatar-placeholder" style="font-size: 4rem;">👤</div>';
    }
  }

  function updateCurrentAvatarInfo(avatar) {
    const nameEl = document.getElementById('currentAvatarName');
    const idEl = document.getElementById('currentAvatarId');
    const metaEl = document.getElementById('currentAvatarMeta');
    const badge = document.getElementById('currentAvatarBadge');

    if (!avatar) {
      if (nameEl) nameEl.textContent = 'No Avatar Selected';
      if (idEl) idEl.textContent = 'ID: ---';
      if (metaEl) metaEl.innerHTML = '';
      if (badge) badge.style.display = 'none';
      return;
    }

    if (nameEl) nameEl.textContent = avatar.name || 'Unnamed Avatar';
    if (idEl) idEl.textContent = `ID: ${avatar.id || avatar.avatarId}`;

    if (metaEl) {
      const meta = [];
      if (avatar.createdAt) meta.push(`Created: ${new Date(avatar.createdAt).toLocaleDateString()}`);
      if (avatar.updatedAt) meta.push(`Updated: ${new Date(avatar.updatedAt).toLocaleDateString()}`);
      metaEl.innerHTML = meta.map(m => `<div class="meta-item">${m}</div>`).join('');
    }

    if (badge) badge.style.display = 'block';
  }

  // Function to render the scrollable avatar grid
  function renderAvatarGrid(avatars, selectedAvatar) {
    const grid = document.getElementById('avatarGrid');
    const empty = document.getElementById('avatarEmpty');

    if (!avatars.length) {
      if (grid) grid.style.display = 'none';
      if (empty) empty.style.display = 'block';
      return;
    }

    grid.innerHTML = avatars.map(avatar => {
      const isSelected = selectedAvatar && selectedAvatar.id === avatar.id;
      return `
        <div class="avatar-item ${isSelected ? 'selected' : ''}" 
             data-avatar-id="${avatar.id}"
             onclick="window.AvatarModule.selectAvatarFromGrid('${avatar.id}')">
          ${avatar.fullUrl ?
            `<img src="${avatar.fullUrl}" class="avatar-item-img" 
                 onerror="this.onerror=null; this.style.display='none'; this.parentElement.querySelector('.avatar-item-img-fallback').style.display='flex';">` 
            : ''
          }
          ${!avatar.fullUrl ? `<div class="avatar-item-img avatar-item-img-fallback">👤</div>` : ''}
          <div class="avatar-item-name">${avatar.name}</div>
          <div class="avatar-item-id">${String(avatar.id).substring(0, 8) + (String(avatar.id).length > 8 ? '...' : '')}</div>
          ${isSelected ? '<div class="selected-indicator">✓</div>' : ''}
        </div>
      `;
    }).join('');

    grid.style.display = 'grid';
    if (empty) empty.style.display = 'none';
  }

  // Function to update quick select buttons
  function updateQuickSelect(avatars) {
    const container = document.getElementById('quickSelectButtons');
    if (!container) return;

    const quick = avatars.slice(0, 4);

    container.innerHTML = quick.map(a => `
      <button class="quick-avatar-btn" onclick="window.AvatarModule.quickSelectAvatar('${a.id}')">
        ${a.fullUrl
          ? `<img src="${a.fullUrl}" style="width:24px;height:24px;border-radius:50%;object-fit:cover;">`
          : '👤'}
        ${a.name}
      </button>
    `).join('');
  }

  function updateAvatarStats(avatars) {
    const stats = document.getElementById('avatarStats');
    if (!stats) return;

    stats.innerHTML = `
      <div class="stat-card"><div class="stat-value">${avatars.length}</div> <div class="stat-label">Total</div></div>
      <div class="stat-card"><div class="stat-value">${avatars.filter(a => a.selected).length}</div> <div class="stat-label">Selected</div></div>
      <div class="stat-card"><div class="stat-value">${avatars.filter(a => a.fullUrl).length}</div> <div class="stat-label">With Images</div></div>
      <div class="stat-card"><div class="stat-value">${avatars.filter(a => !a.fullUrl).length}</div> <div class="stat-label">No Image</div></div>
    `;
  }

  function selectAvatarFromGrid(avatarId) {
    const input = document.getElementById('avatarIdInput');
    if (input) input.value = avatarId;

    const selected = currentAvatars.find(a => a.id === avatarId);

    const nameInput = document.getElementById('nameInput');
    if (nameInput && selected) nameInput.value = selected.name || '';
    
    updateCurrentAvatarDisplay(selected);
    updateCurrentAvatarInfo(selected);
  }

  function quickSelectAvatar(avatarId) {
    selectAvatarFromGrid(avatarId);
    setTimeout(() => {
      const btn = document.getElementById('btnSelectAvatar');
      if (btn) btn.click();
    }, 500);
  }

  async function handleSelectAvatar() {
    const inputAvatarId = document.getElementById('avatarIdInput');
    const inputName = document.getElementById('nameInput');

    if (!inputAvatarId) return;

    const avatarId = inputAvatarId.value.trim();
    const name = inputName?.value?.trim();
    const playerId = window.App?.state?.playerId;

    if (!avatarId) {
      showError('selectAvatarResult', 'Avatar ID is required');
      return;
    }

    const payload = { playerId, avatarId, name };

    try {
      const res = await apiSelectAvatar(payload);

      window.UIModule.createStructuredResponse(res, 'selectAvatarResult');

      switchTab('selectionResult');
      await loadAvatar();
      window.showToast('✅', 'Avatar Selected', 'Avatar updated successfully');

      if (inputName) inputName.value = '';
    } catch (err) {
      showError('selectAvatarResult', err);
      switchTab('selectionResult');
    }
  }

  // FIX: Robust Error Display
 function showError(containerId, err) {
  const c = document.getElementById(containerId);
  if (!c) {
    console.error(`Container ${containerId} not found. Error:`, err);
    
    // Try to find alternative container or create a temporary one
    const mainContainer = document.getElementById('view-avatar');
    if (mainContainer) {
      mainContainer.insertAdjacentHTML('beforeend', 
        `<div class="error-banner" style="background: red; color: white; padding: 1rem; margin: 1rem 0; border-radius: 8px;">
          <strong>Error:</strong> ${typeof err === 'string' ? err : err.message || 'Unknown error'}
        </div>`);
    }
    return;
  }
  
  // Rest of your existing error display code...
}

  return {
    init,
    loadAvatar,
    handleSelectAvatar,
    selectAvatarFromGrid,
    quickSelectAvatar,
    createDetailedDataView
  };
})();