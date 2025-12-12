window.GameLaunchModule = (function() {
  const { apiLaunchGame } = window.PamApi;
  
  function init() {
    bindGameLaunch();
  }
  
  function bindGameLaunch() {
    const form = document.getElementById('formGameLaunch');
    if (form) {
      form.addEventListener('submit', handleGameLaunch);
    }
  }
let currentLaunchData = null;

  
async function handleGameLaunch(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const gameId = fd.get('gameId');
  const gameName = fd.get('gameName');
  const category = fd.get('category') || 'SLOT';
  const mode = fd.get('mode') || 'real';
  const language = fd.get('language') || 'en';
  const device = fd.get('device') || 'desktop';
  
  if (!gameId) {
    showError('launchResult', 'Please enter Game ID.');
    return;
  }
  
  showLoading('launchResult');
  
  const body = { gameName, category, mode, language, device };
  
  try {
    const res = await apiLaunchGame(gameId, body);
    
    // Store the launch data
    currentLaunchData = {
      ...res,
      launchParams: {
        gameName: res.launchParams?.gameName || gameName,
        mode: res.launchParams?.mode || mode,
        language: res.launchParams?.language || language,
        device: res.launchParams?.device || device
      }
    };
    
    displayLaunchResponse(currentLaunchData);
    
    if (window.showToast) {
      window.showToast('🚀', 'Game Launched', 'Game launch successful');
    }
  } catch (err) {
    showError('launchResult', err);
  }
}

// Update openGame to use the stored data
function openGame(gameSessionId) {
  console.log('Opening game with session:', gameSessionId);
  
  if (!currentLaunchData) {
    console.error('No launch data available');
    alert('Please launch a game first');
    return;
  }
  
  const gameId = currentLaunchData.gameId;
  const gameName = currentLaunchData.launchParams?.gameName || 'piratesfortune';
  const mode = currentLaunchData.launchParams?.mode || 'real';
  
  // Open the game with all parameters
  window.open(`ingame.html?session=${gameSessionId}&gameId=${gameId}&gameName=${gameName}&mode=${mode}`, '_blank');
}
  
  function displayLaunchResponse(data) {
    console.log('displayLaunchResponse called with data:', data);
    const container = document.getElementById('launchResult');
    
    const html = `
      <div class="launch-response-card">
        <!-- Header with Status -->
        <div class="launch-response-header">
          <div class="launch-status-section">
            <div class="launch-status-icon-wrapper">
              <div class="launch-status-icon">🚀</div>
              <div class="launch-status-pulse"></div>
            </div>
            <div class="launch-status-text">
              <h3>Game Launched Successfully</h3>
              <p>${data.errorMessage || 'Ready to play'}</p>
            </div>
          </div>
          <div class="launch-error-code-badge">
            <span class="error-code-label">Status Code</span>
            <span class="error-code-value">${data.errorCode}</span>
          </div>
        </div>
        
        <!-- Body Content -->
        <div class="launch-response-body">
          
          <!-- Session IDs Section -->
          <div class="launch-section">
            <div class="launch-section-header">
              <span class="section-icon">🎯</span>
              <h3>Session Information</h3>
            </div>
            
            <div class="launch-session-grid">
              <div class="launch-session-card player-session">
                <div class="session-card-header">
                  <div class="session-card-icon">👤</div>
                  <div class="session-card-title">
                    <h4>Player Session ID</h4>
                    <p>Your unique player identifier</p>
                  </div>
                </div>
                <div class="session-card-body">
                  <div class="session-id-display">${data.playerSessionId}</div>
                  <button class="copy-session-btn" onclick="GameLaunchModule.copyToClipboard('${data.playerSessionId}', this)">
                    <span class="copy-icon">📋</span>
                    <span class="copy-text">Copy</span>
                  </button>
                </div>
              </div>
              
              <div class="launch-session-card game-session">
                <div class="session-card-header">
                  <div class="session-card-icon">🎮</div>
                  <div class="session-card-title">
                    <h4>Game Session ID</h4>
                    <p>Active game instance identifier</p>
                  </div>
                </div>
                <div class="session-card-body">
                  <div class="session-id-display">${data.gameSessionId}</div>
                  <button class="copy-session-btn" onclick="GameLaunchModule.copyToClipboard('${data.gameSessionId}', this)">
                    <span class="copy-icon">📋</span>
                    <span class="copy-text">Copy</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
          
          <!-- Game Information Section -->
          <div class="launch-section">
            <div class="launch-section-header">
              <span class="section-icon">🎰</span>
              <h3>Game Information</h3>
            </div>
            
            <div class="launch-info-grid">
              <div class="launch-info-item">
                <div class="info-item-icon">🆔</div>
                <div class="info-item-content">
                  <div class="info-item-label">Game ID</div>
                  <div class="info-item-value">${data.gameId}</div>
                </div>
              </div>
              
              <div class="launch-info-item">
                <div class="info-item-icon">📂</div>
                <div class="info-item-content">
                  <div class="info-item-label">Category</div>
                  <div class="info-item-value">${data.category}</div>
                </div>
              </div>
              
              <div class="launch-info-item">
                <div class="info-item-icon">🏢</div>
                <div class="info-item-content">
                  <div class="info-item-label">Provider</div>
                  <div class="info-item-value">${data.provider}</div>
                </div>
              </div>
              
              <div class="launch-info-item">
                <div class="info-item-icon">💰</div>
                <div class="info-item-content">
                  <div class="info-item-label">Currency</div>
                  <div class="info-item-value">${data.currency}</div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- Launch Parameters Section -->
          ${data.launchParams && Object.keys(data.launchParams).length > 0 ? `
          <div class="launch-section">
            <div class="launch-section-header">
              <span class="section-icon">⚙️</span>
              <h3>Launch Parameters</h3>
            </div>
            
            <div class="launch-params-grid">
              ${Object.entries(data.launchParams).map(([key, value]) => `
                <div class="launch-param-item">
                  <div class="param-key">
                    <span class="param-bullet">▸</span>
                    ${key}
                  </div>
                  <div class="param-value">${value}</div>
                </div>
              `).join('')}
            </div>
          </div>
          ` : ''}
          
          <!-- Action Buttons -->
          <div class="launch-actions">
            <button class="launch-action-btn primary" onclick="GameLaunchModule.openGame('${data.gameSessionId}')">
              <span class="btn-icon">▶️</span>
              <span class="btn-text">Open Game</span>
              <div class="btn-shine"></div>
            </button>
            <button class="launch-action-btn secondary" onclick='GameLaunchModule.copyResponseJSON(${JSON.stringify(data).replace(/'/g, "&#39;")})'>
              <span class="btn-icon">📋</span>
              <span class="btn-text">Copy Full Response</span>
            </button>
          </div>
        </div>
      </div>
    `;
    
    container.innerHTML = html;
  }
  
  function showLoading(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    container.innerHTML = `
      <div class="launch-loading">
        <div class="launch-loading-animation">
          <div class="loading-spinner">
            <div class="spinner-ring"></div>
            <div class="spinner-ring"></div>
            <div class="spinner-ring"></div>
          </div>
          <div class="loading-icon">🚀</div>
        </div>
        <div class="launch-loading-text">
          <h3>Launching Game...</h3>
          <p>Please wait while we prepare your gaming experience</p>
        </div>
      </div>
    `;
  }
  
  function showError(containerId, err) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    const errorMessage = typeof err === 'string' ? err : (err.message || JSON.stringify(err));
    
    const html = `
      <div class="launch-error-card">
        <div class="launch-error-header">
          <div class="launch-error-icon-wrapper">
            <div class="launch-error-icon"></div>
            <div class="error-pulse"></div>
          </div>
          <div class="launch-error-text">
            <h3>Launch Failed</h3>
            <p>Unable to launch the game. Please check the details below.</p>
          </div>
        </div>
        <div class="launch-error-body">
          <div class="error-details">
            <div class="error-details-header">
              <span class="error-icon">⚠️</span>
              <span>Error Details</span>
            </div>
            <div class="error-message">${errorMessage}</div>
          </div>
          <button class="error-retry-btn" onclick="document.getElementById('formGameLaunch').dispatchEvent(new Event('submit'))">
            <span class="btn-icon">🔄</span>
            <span class="btn-text">Try Again</span>
          </button>
        </div>
      </div>
    `;
    
    container.innerHTML = html;
  }
  
  function copyToClipboard(text, button) {
    navigator.clipboard.writeText(text).then(() => {
      const copyText = button.querySelector('.copy-text');
      const copyIcon = button.querySelector('.copy-icon');
      
      copyIcon.textContent = '✅';
      copyText.textContent = 'Copied!';
      button.classList.add('copied');
      
      setTimeout(() => {
        copyIcon.textContent = '📋';
        copyText.textContent = 'Copy';
        button.classList.remove('copied');
      }, 2000);
    }).catch(err => {
      console.error('Failed to copy:', err);
      alert('Copy failed. Please try again.');
    });
  }
  
  function copyResponseJSON(data) {
    const jsonString = JSON.stringify(data, null, 2);
    navigator.clipboard.writeText(jsonString).then(() => {
      alert('✅ Full response copied to clipboard!');
    }).catch(err => {
      console.error('Failed to copy:', err);
      alert('❌ Copy failed. Please try again.');
    });
  }
  
function openGame(gameSessionId) {
  console.log('Opening game with session:', gameSessionId);
  // Get the latest launch data which contains the other parameters
  const gameId = currentLaunchData.gameId; // currentLaunchData is set in handleGameLaunch in app.js
  const gameName = currentLaunchData.launchParams.gameName;
  const mode = currentLaunchData.launchParams.mode;

  // Pass session ID, game ID, game name, and mode to the ingame.html page
  window.open(`ingame.html?session=${gameSessionId}&gameId=${gameId}&gameName=${gameName}&mode=${mode}`, '_blank');
}
  return {
    init,
    handleGameLaunch,
    copyToClipboard,
    copyResponseJSON,
    openGame
  };
})();