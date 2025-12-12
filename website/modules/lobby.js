// modules/lobby.js
window.LobbyModule = (function() {
  const { apiGetLobbyInfo, apiLaunchGame } = window.PamApi;

  function init() {
    bindLobby();
  }

  function bindLobby() {
    const btn = document.getElementById('btnLoadLobby');
    if (btn) {
      btn.addEventListener('click', loadLobby);
    }
  }

 async function loadLobby() {
  try {
    const res = await apiGetLobbyInfo();
    
    // KEEP this line - it renders the visual games grid
    renderLobbyGames(res);
    
    // REMOVE this line - it creates the raw JSON display
    // window.UIModule.createStructuredResponse(res, 'lobbyRaw');
    
    // Clear the raw JSON container instead
    const rawContainer = document.getElementById('lobbyRaw');
    if (rawContainer) {
      rawContainer.innerHTML = '<em>Visual display only - raw JSON not shown</em>';
    }
  } catch (err) {
    showError('lobbyRaw', err);
  }
}

  function renderLobbyGames(data) {
    const container = document.getElementById('lobbyGames');
    if (!container) return;

    container.innerHTML = '';

    if (!data || !data.games) {
      container.textContent = 'No games found in response.';
      return;
    }

    const gamesByCategory = data.games;
    const categories = Object.keys(gamesByCategory);

    categories.forEach(catKey => {
      const list = gamesByCategory[catKey];
      if (!Array.isArray(list) || !list.length) return;

      const title = document.createElement('div');
      title.className = 'lobby-category-title';
      title.textContent = `${catKey} Games`;
      container.appendChild(title);

      list.forEach(game => {
        const card = document.createElement('div');
        card.className = 'game-card';

        const h3 = document.createElement('h3');
        h3.textContent = game.gameTitle || game.gameName || `Game ${game.gameId}`;
        card.appendChild(h3);

        const meta = document.createElement('div');
        meta.className = 'game-meta';
        meta.textContent = `ID: ${game.gameId} • Name: ${game.gameName} • Volatility: ${game.volatility || 'N/A'}`;
        card.appendChild(meta);

        const tags = document.createElement('div');
        tags.className = 'game-tags';

        if (typeof game.rtp === 'number') {
          const tagRtp = document.createElement('span');
          tagRtp.className = 'tag tag-rtp';
          tagRtp.textContent = `RTP ${game.rtp.toFixed(3)}%`;
          tags.appendChild(tagRtp);
        }

        if (game.volatility) {
          const tagVol = document.createElement('span');
          tagVol.className = 'tag tag-vol';
          tagVol.textContent = game.volatility;
          tags.appendChild(tagVol);
        }

        if (game.gameMetrics) {
          const { min_bet, max_bet, supported_modes } = game.gameMetrics;
          const tagBet = document.createElement('span');
          tagBet.className = 'tag';
          tagBet.textContent = `Bet ${min_bet}–${max_bet}`;
          tags.appendChild(tagBet);

          if (Array.isArray(supported_modes)) {
            supported_modes.forEach(m => {
              const tagMode = document.createElement('span');
              tagMode.className = 'tag tag-mode';
              tagMode.textContent = m;
              tags.appendChild(tagMode);
            });
          }
        }

        card.appendChild(tags);

        const launchBtn = document.createElement('button');
        launchBtn.type = 'button';
        launchBtn.textContent = 'Launch Game';
        launchBtn.dataset.gameId = game.gameId;
        launchBtn.dataset.gameName = game.gameName;
        launchBtn.dataset.category = game.category || catKey;
        launchBtn.addEventListener('click', () => {
          launchGameFromLobby(game);
        });

        card.appendChild(launchBtn);
        container.appendChild(card);
      });
    });
  }

  async function launchGameFromLobby(game) {
  try {
    const body = {
      gameName: game.gameName,
      category: game.category,
      mode: 'real',
      language: 'en',
      device: 'desktop',
    };
    const res = await apiLaunchGame(game.gameId, body);
    
    // Instead of showing raw JSON, show a formatted launch response
    showLaunchResponse(res, game);
    
  } catch (err) {
    showError('lobbyLaunchResult', err);
  }
}

function showLaunchResponse(response, game) {
  const container = document.getElementById('lobbyLaunchResult');
  if (!container) return;
  
  container.innerHTML = '';
  
  // Create a card for the launch response
  const card = document.createElement('div');
  card.className = 'launch-response-card';
  
  // Success indicator
  const successDiv = document.createElement('div');
  successDiv.className = 'launch-success';
  successDiv.innerHTML = `
    <div style="display: flex; align-items: center; gap: 0.75rem;">
      <div style="width: 24px; height: 24px; border-radius: 50%; background: var(--success); display: flex; align-items: center; justify-content: center; color: white; font-weight: bold;">✓</div>
      <span style="font-weight: 600; color: var(--success);">Game Launched Successfully!</span>
    </div>
  `;
  card.appendChild(successDiv);
  
  // Game info
  const gameInfo = document.createElement('div');
  gameInfo.className = 'launch-game-info';
  gameInfo.innerHTML = `
    <h3> ${game.gameTitle || game.gameName}</h3>
    <div style="display: flex; flex-wrap: wrap; gap: 1rem; margin: 1rem 0;">
      <div style="background: rgba(124, 58, 237, 0.1); padding: 0.75rem; border-radius: 8px; min-width: 150px;">
        <div style="font-size: 0.85rem; color: var(--gray);">Game ID</div>
        <div style="font-weight: 600; color: white;">${game.gameId}</div>
      </div>
      <div style="background: rgba(16, 185, 129, 0.1); padding: 0.75rem; border-radius: 8px; min-width: 150px;">
        <div style="font-size: 0.85rem; color: var(--gray);">Category</div>
        <div style="font-weight: 600; color: white;">${game.category || 'N/A'}</div>
      </div>
      <div style="background: rgba(245, 158, 11, 0.1); padding: 0.75rem; border-radius: 8px; min-width: 150px;">
        <div style="font-size: 0.85rem; color: var(--gray);">Volatility</div>
        <div style="font-weight: 600; color: white;">${game.volatility || 'N/A'}</div>
      </div>
    </div>
  `;
  card.appendChild(gameInfo);
  
  // Session IDs
  const sessionInfo = document.createElement('div');
  sessionInfo.className = 'launch-session-info';
  sessionInfo.innerHTML = `
    <h4 style="margin: 1.5rem 0 0.75rem 0; color: var(--gray-light);">Session Information</h4>
    <div style="display: flex; flex-wrap: wrap; gap: 1rem;">
      <div style="flex: 1; min-width: 250px; background: rgba(31, 41, 55, 0.6); padding: 1rem; border-radius: 8px; border: 1px solid rgba(255,255,255,0.1);">
        <div style="font-size: 0.85rem; color: var(--gray); margin-bottom: 0.5rem;">Player Session ID</div>
        <div style="font-family: monospace; font-size: 0.9rem; color: var(--primary); word-break: break-all;">${response.playerSessionId || 'N/A'}</div>
      </div>
      <div style="flex: 1; min-width: 250px; background: rgba(31, 41, 55, 0.6); padding: 1rem; border-radius: 8px; border: 1px solid rgba(255,255,255,0.1);">
        <div style="font-size: 0.85rem; color: var(--gray); margin-bottom: 0.5rem;">Game Session ID</div>
        <div style="font-family: monospace; font-size: 0.9rem; color: var(--primary); word-break: break-all;">${response.gameSessionId || 'N/A'}</div>
      </div>
    </div>
  `;
  card.appendChild(sessionInfo);
  
  // Launch details
  const details = document.createElement('div');
  details.className = 'launch-details';
  details.innerHTML = `
    <h4 style="margin: 1.5rem 0 0.75rem 0; color: var(--gray-light);">Launch Details</h4>
    <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 1rem;">
      <div style="background: rgba(255,255,255,0.05); padding: 0.75rem; border-radius: 6px;">
        <div style="font-size: 0.85rem; color: var(--gray);">Provider</div>
        <div style="font-weight: 500; color: white;">${response.provider || 'N/A'}</div>
      </div>
      <div style="background: rgba(255,255,255,0.05); padding: 0.75rem; border-radius: 6px;">
        <div style="font-size: 0.85rem; color: var(--gray);">Currency</div>
        <div style="font-weight: 500; color: white;">${response.currency || 'N/A'}</div>
      </div>
      <div style="background: rgba(255,255,255,0.05); padding: 0.75rem; border-radius: 6px;">
        <div style="font-size: 0.85rem; color: var(--gray);">Launch Time</div>
        <div style="font-weight: 500; color: white;">${new Date().toLocaleTimeString()}</div>
      </div>
      <div style="background: rgba(255,255,255,0.05); padding: 0.75rem; border-radius: 6px;">
        <div style="font-size: 0.85rem; color: var(--gray);">Status</div>
        <div style="font-weight: 500; color: var(--success);">${response.errorMessage || 'Ready'}</div>
      </div>
    </div>
  `;
  card.appendChild(details);
  
  // Action buttons
  const actions = document.createElement('div');
  actions.className = 'launch-actions';
  actions.style.marginTop = '1.5rem';
  actions.style.display = 'flex';
  actions.style.gap = '1rem';
  
// Assuming you have access to `response` (from apiGetLobbyInfo) and global `state` from PamApi

const copyBtn = document.createElement('button');
copyBtn.type = 'button';
copyBtn.className = 'wallet-btn secondary small'; // or whatever secondary class you use
copyBtn.textContent = 'Copy Session ID';

copyBtn.addEventListener('click', async () => {
  // Try lobby response first, then fallback to loginData
  const sessionId =
    response?.playerSessionId ||
    window.PamApi?.state?.loginData?.playerSessionId ||
    '';

  if (!sessionId) {
    window.showToast?.('⚠️', 'No Session ID', 'Could not find a session ID to copy');
    return;
  }

  try {
    await navigator.clipboard.writeText(sessionId);
    copyBtn.textContent = '✓ Copied!';
    window.showToast?.('📋', 'Copied', 'Session ID copied to clipboard');

    setTimeout(() => {
      copyBtn.textContent = 'Copy Session ID';
    }, 2000);
  } catch (err) {
    console.error('Failed to copy session ID:', err);
    window.showToast?.(
      '❌',
      'Copy Failed',
      'Clipboard access is blocked. Use HTTPS or localhost to enable it.'
    );
  }
});

  const viewRawBtn = document.createElement('button');
  viewRawBtn.className = 'secondary small';
  viewRawBtn.innerHTML = ' View Raw JSON';
  viewRawBtn.onclick = () => {
    // Optionally show raw JSON in a modal or expandable section
    const rawPre = document.createElement('pre');
    rawPre.style.background = 'rgba(0,0,0,0.3)';
    rawPre.style.padding = '1rem';
    rawPre.style.borderRadius = '8px';
    rawPre.style.marginTop = '1rem';
    rawPre.textContent = JSON.stringify(response, null, 2);
    
    if (container.querySelector('pre')) {
      container.querySelector('pre').remove();
    } else {
      card.appendChild(rawPre);
    }
  };
  
  actions.appendChild(copyBtn);
  actions.appendChild(viewRawBtn);
  card.appendChild(actions);
  
  container.appendChild(card);
}

  return {
    init,
    loadLobby,
    launchGameFromLobby
  };
})();