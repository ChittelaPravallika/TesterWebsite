// app.js / main.js - Entry point
(function () {
  const { state, loadTokensFromStorage, clearTokens, submitRegistration, getFieldErrorMessage } = window.PamApi;

  let modules = {};
  let registrationFields = [];
  // Variable to store the response from the last game launch API call
  let currentLaunchData = null; 

  // ===== Utility functions =====
  window.pretty = function (obj) {
    if (typeof obj === 'string') return obj;
    return JSON.stringify(obj, null, 2);
  };

  window.showToast = function (icon, title, message = '') {
    const toast = document.createElement('div');
    toast.className = 'toast success';
    toast.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: rgba(31, 41, 55, 0.95);
      border: 1px solid rgba(124, 58, 237, 0.3);
      border-radius: 8px;
      padding: 1rem;
      display: flex;
      align-items: center;
      gap: 0.75rem;
      z-index: 10000;
      animation: slideIn 0.3s ease;
      max-width: 350px;
    `;

    toast.innerHTML = `
      <span style="font-size: 1.2rem;">${icon}</span>
      <div>
        <strong style="color: white; display: block; margin-bottom: 0.25rem;">${title}</strong>
        ${message ? `<div style="font-size: 0.9rem; color: var(--gray);">${message}</div>` : ''}
      </div>
    `;

    document.body.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'slideIn 0.3s ease reverse';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  };

  // ===== Game Launch Module Integration =====
  window.GameLaunchModule = (function() {
    const { apiLaunchGame } = window.PamApi || {};
    
    function init() {
      bindGameLaunch();
    }
    
    function bindGameLaunch() {
      const form = document.getElementById('formGameLaunch');
      if (form) {
        form.addEventListener('submit', handleGameLaunch);
      }
    }
    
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
        const res = apiLaunchGame ? await apiLaunchGame(gameId, body) : getMockLaunchResponse(gameId, body);
        currentLaunchData = res; // Store for JSON view
        displayLaunchResponse(res);
        
        if (window.showToast) {
          window.showToast('🚀', 'Game Launched', 'Game launch successful');
        }
      } catch (err) {
        showError('launchResult', err);
      }
    }
    
    function getMockLaunchResponse(gameId, params) {
      // Mock response for testing
      return {
        errorCode: 0,
        errorMessage: "Game launched successfully",
        playerSessionId: "PS-" + Date.now() + "-" + Math.random().toString(36).substr(2, 9),
        gameSessionId: "GS-" + Date.now() + "-" + Math.random().toString(36).substr(2, 9),
        gameId: gameId || 117,
        category: params.category || 'SLOT',
        provider: "PlayStudios",
        currency: "USD",
        launchParams: {
          mode: params.mode || 'real',
          language: params.language || 'en',
          device: params.device || 'desktop',
          timestamp: new Date().toISOString(),
          gameName: params.gameName || 'piratesfortune'
        }
      };
    }
    
    function displayLaunchResponse(data) {
      const container = document.getElementById('launchResult');
      
      const html = `
        <div class="launch-response-card">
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
          
          <div class="launch-response-body">
            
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
                    <div class="param-value">${typeof value === 'object' ? JSON.stringify(value) : value}</div>
                  </div>
                `).join('')}
              </div>
            </div>
            ` : ''}
            
            <div class="launch-actions">
              <button class="launch-action-btn primary" onclick="GameLaunchModule.openGame('${data.gameSessionId}')">
                <span class="btn-icon">▶️</span>
                <span class="btn-text">Open Game</span>
                <div class="btn-shine"></div>
              </button>
              <button class="launch-action-btn secondary" onclick="GameLaunchModule.showRawJSON()">
                <span class="btn-icon">{ }</span>
                <span class="btn-text">View Raw JSON</span>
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
    
    function showRawJSON() {
      if (!currentLaunchData) {
        alert('No launch data available. Please launch a game first.');
        return;
      }
      
      const container = document.getElementById('launchResult');
      if (!container) return;
      
      const formattedJSON = JSON.stringify(currentLaunchData, null, 2);
      
      const html = `
        <div class="launch-response-card">
          <div class="launch-response-header">
            <div class="launch-status-section">
              <div class="launch-status-icon-wrapper">
                <div class="launch-status-icon">{ }</div>
                <div class="launch-status-pulse"></div>
              </div>
              <div class="launch-status-text">
                <h3>Raw JSON Response</h3>
                <p>Complete API response data</p>
              </div>
            </div>
            <div class="launch-error-code-badge">
              <span class="error-code-label">Status</span>
              <span class="error-code-value">${currentLaunchData.errorCode}</span>
            </div>
          </div>
          
          <div class="launch-response-body">
            <div class="json-display-section">
              <div class="json-header">
                <h4><span class="section-icon">📄</span> Complete Response</h4>
              </div>
              <pre class="json-content"><code>${formattedJSON}</code></pre>
            </div>
            
            <div class="launch-actions">
              <button class="launch-action-btn secondary" onclick="GameLaunchModule.showFormattedView()">
                <span class="btn-icon">✨</span>
                <span class="btn-text">Back to Formatted View</span>
              </button>
              <button class="launch-action-btn secondary" onclick='GameLaunchModule.copyToClipboard(${JSON.stringify(formattedJSON).replace(/'/g, "&#39;")}, this)'>
                <span class="btn-icon">📋</span>
                <span class="btn-text">Copy JSON</span>
              </button>
            </div>
          </div>
        </div>
      `;
      
      container.innerHTML = html;
    }
    
    function showFormattedView() {
      if (currentLaunchData) {
        displayLaunchResponse(currentLaunchData);
      }
    }
    
    function copyToClipboard(text, button) {
      navigator.clipboard.writeText(text).then(() => {
        const copyText = button.querySelector('.copy-text') || button.querySelector('.btn-text');
        const originalText = copyText.textContent;
        const copyIcon = button.querySelector('.copy-icon') || button.querySelector('.btn-icon');
        const originalIcon = copyIcon ? copyIcon.textContent : null;
        
        if(copyIcon) copyIcon.textContent = '✅';
        copyText.textContent = 'Copied!';
        button.classList.add('copied');
        
        setTimeout(() => {
          if(copyIcon && originalIcon) copyIcon.textContent = originalIcon;
          copyText.textContent = originalText;
          button.classList.remove('copied');
        }, 2000);
      }).catch(err => {
        console.error('Failed to copy:', err);
        alert('Copy failed. Please try again.');
      });
    }
    
    function openGame(gameSessionId) {
      console.log('Opening game with session:', gameSessionId);
      
      // We rely on currentLaunchData being set by handleGameLaunch
      if (!currentLaunchData) {
          alert('Error: Launch data not available. Please launch the game first.');
          return;
      }
      
      const gameId = currentLaunchData.gameId; 
      // Safely access nested property
      const gameName = currentLaunchData.launchParams ? currentLaunchData.launchParams.gameName : 'default'; 
      const mode = currentLaunchData.launchParams ? currentLaunchData.launchParams.mode : 'real';

      // Pass essential parameters via query string to ingame.html
      window.open(`ingame.html?session=${gameSessionId}&gameId=${gameId}&gameName=${gameName}&mode=${mode}`, '_blank');
    }
    
    return {
      init,
      handleGameLaunch,
      copyToClipboard,
      showRawJSON,
      showFormattedView,
      openGame
    };
  })();

  // ===== Header Manager Integration =====
  class HeaderManager {
    constructor() {
      this.playerInfo = document.getElementById('playerInfo');
      this.playerAvatar = document.getElementById('playerAvatar');
      this.playerName = document.getElementById('playerName');
      this.playerBalance = document.getElementById('playerBalance');
      this.authUserLabel = document.getElementById('authUserLabel');
      this.btnSignUp = document.getElementById('btnSignUp');
      this.btnLogin = document.getElementById('btnLogin');
      this.btnLogout = document.getElementById('btnLogout');
      
      this.init();
    }
    
    init() {
      // Check initial auth state
      this.checkAuthState();
      
      // Bind events (Sign Up already handled in setupRegistrationModal)
      this.btnLogin?.addEventListener('click', () => this.showLoginView());
      this.btnLogout?.addEventListener('click', () => this.handleLogout());
      
      // Listen for auth state changes
      document.addEventListener('authStateChanged', () => this.checkAuthState());
      document.addEventListener('playerDataUpdated', () => this.updatePlayerInfoFromState());
    }
    
    checkAuthState() {
      const token = window.PamApi?.state?.accessToken || localStorage.getItem('authToken');
      if (token) {
        this.showLoggedInState();
      } else {
        this.showLoggedOutState();
      }
    }
    
    showLoggedInState() {
      // Hide Sign Up and Login, show player info and logout
      if (this.btnSignUp) this.btnSignUp.style.display = 'none';
      if (this.btnLogin) this.btnLogin.style.display = 'none';
      if (this.btnLogout) this.btnLogout.style.display = 'inline-block';
      if (this.playerInfo) this.playerInfo.style.display = 'flex';
      if (this.authUserLabel) {
        this.authUserLabel.textContent = '';
        this.authUserLabel.style.display = 'none';
      }
      
      // Fetch and update player data from app state
      this.updatePlayerInfoFromState();
    }
    
    showLoggedOutState() {
      // Show Sign Up and Login, hide player info and logout
      if (this.btnSignUp) this.btnSignUp.style.display = 'inline-block';
      if (this.btnLogin) this.btnLogin.style.display = 'inline-block';
      if (this.btnLogout) this.btnLogout.style.display = 'none';
      if (this.playerInfo) this.playerInfo.style.display = 'none';
      if (this.authUserLabel) {
        this.authUserLabel.textContent = '';
        this.authUserLabel.style.display = 'none';
      }
    }
    
    updatePlayerInfoFromState() {
      // Get player data from app state
      const data = window.PamApi?.state?.loginData;
      if (!data || !data.wallets || !data.wallets.length) {
        return;
      }

      const w = data.wallets[0];
      const nick = w.nickName || '';
      const currency = w.currency || '';
      // Ensure AuthModule is available before calling its method
      const formattedBalance = window.AuthModule && typeof window.AuthModule.formatCurrency === 'function' 
                             ? window.AuthModule.formatCurrency(w) 
                             : `${w.balance} ${currency}`;

      if (this.playerName) {
        this.playerName.textContent = nick || '';
      }
      
      if (this.playerBalance) {
        this.playerBalance.textContent = formattedBalance;
      }
      
      if (this.playerAvatar) {
        this.playerAvatar.textContent = nick ? nick.charAt(0).toUpperCase() : 'P';
      }
    }
    
    showLoginView() {
      // Switch to login view using existing app function (showView)
      showView('view-login');
    }
    
    handleLogout() {
      // Clear tokens using existing function
      if (typeof clearTokens === 'function') {
        clearTokens();
      } else {
        // Fallback
        localStorage.removeItem('authToken');
        localStorage.removeItem('playerData');
      }
      
      // Update UI
      this.showLoggedOutState();
      
      // Switch to login view
      this.showLoginView();
      
      // Dispatch event for other components
      document.dispatchEvent(new Event('authStateChanged'));
      
      console.log('User logged out successfully');
    }
  }

  // ===== Module init =====
  function initModules() {
    modules = {
      auth: window.AuthModule,
      lobby: window.LobbyModule,
      overview: window.OverviewModule,
      profile: window.ProfileModule,
      limits: window.LimitsModule,
      wallet: window.WalletModule,
      history: window.HistoryModule,
      gamelaunch: window.GameLaunchModule,
      avatar: window.AvatarModule,
      security: window.SecurityModule,
      ui: window.UIModule,
      registration: window.RegistrationModule
    };

    Object.values(modules).forEach((module) => {
      if (module && typeof module.init === 'function') {
        module.init(state);
      }
    });
  }

  // ===== Navigation =====
  function bindNav() {
    document.querySelectorAll('.nav button[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.getAttribute('data-view');
        showView(view);
      });
    });
  }

  function showView(id) {
    document.querySelectorAll('.view').forEach((v) =>
      v.classList.remove('active')
    );
    document.querySelectorAll('.nav button').forEach((btn) =>
      btn.classList.remove('tab-active')
    );

    const button = document.querySelector(`[data-view="${id}"]`);
    const view = document.getElementById(id);

    if (button) button.classList.add('tab-active');
    if (view) view.classList.add('active');

    const moduleName = id.replace('view-', '');
    if (
      modules[moduleName] &&
      typeof modules[moduleName].viewActivated === 'function'
    ) {
      modules[moduleName].viewActivated();
    }
  }
  window.showView = showView; // Expose showView globally for HeaderManager

  // ===== Player / Auth status (Legacy/Redundant due to HeaderManager) =====
  function updatePlayerInfo() {
    // This is largely handled by HeaderManager now via events, but kept for compatibility
    const container = document.getElementById('playerInfo');
    const avatar = document.getElementById('playerAvatar');
    const nameEl = document.getElementById('playerName');
    const balEl = document.getElementById('playerBalance');

    const data = state.loginData;
    if (!data || !data.wallets || !data.wallets.length) {
      if (container) container.style.display = 'none';
      if (nameEl) nameEl.textContent = '';
      if (balEl) balEl.textContent = '';
      if (avatar) avatar.textContent = 'P';
      return;
    }

    const w = data.wallets[0];
    const nick = w.nickName || '';
    const currency = w.currency || '';
    const formattedBalance = window.AuthModule.formatCurrency(w);

    if (container) container.style.display = 'flex';
    if (nameEl) nameEl.textContent = nick || '';
    if (balEl) balEl.textContent = formattedBalance;
    if (avatar) avatar.textContent = nick ? nick.charAt(0).toUpperCase() : 'P';
  }

  function updateAuthStatus() {
    // This is largely handled by HeaderManager now via events, but kept for compatibility
    const label = document.getElementById('authUserLabel');
    const logoutBtn = document.getElementById('btnLogout');
    const tokenStatus = document.getElementById('tokenStatus');

    if (state.accessToken) {
      if (label) {
        label.textContent = '';
        label.style.display = 'none';
      }
      if (logoutBtn) logoutBtn.style.display = 'inline-block';
      if (tokenStatus) {
        tokenStatus.textContent = 'Access token available';
        tokenStatus.classList.remove('status-inactive');
        tokenStatus.classList.add('status-active');
      }
    } else {
      if (label) {
        label.textContent = '';
        label.style.display = 'none';
      }
      if (logoutBtn) logoutBtn.style.display = 'none';
      if (tokenStatus) {
        tokenStatus.textContent = 'No token';
        tokenStatus.classList.remove('status-active');
        tokenStatus.classList.add('status-inactive');
      }
    }
    updatePlayerInfo();
    
    // Trigger header manager update
    document.dispatchEvent(new Event('authStateChanged'));
    document.dispatchEvent(new Event('playerDataUpdated'));
  }

  // ===== Global events =====
  function bindGlobalEvents() {
    // Demo player info when not logged in - Modified to work with HeaderManager
    setTimeout(() => {
      if (!state.accessToken && window.location.href.includes('localhost')) {
        // Only for demo/testing purposes
        const playerInfo = document.getElementById('playerInfo');
        const playerName = document.getElementById('playerName');
        const playerBalance = document.getElementById('playerBalance');

        if (playerInfo && playerName && playerBalance) {
          playerInfo.style.display = 'flex';
          playerName.textContent = 'Demo Player';
          playerBalance.textContent = '$1,234.56';
        }
      }
    }, 1000);
  }

  // ===== Registration modal wiring =====
  function setupRegistrationModal() {
    const modal = document.getElementById('registrationModal');
    if (!modal) return;

    const openButtons = [];
    const btnSignUp = document.getElementById('btnSignUp');
    const linkFromLogin = document.getElementById('openRegisterFromLogin');
    const backToLogin = document.getElementById('backToLoginFromModal');
    const closeBtn = modal.querySelector('.close-modal-btn') || modal.querySelector('.close');
    const registrationForm = document.getElementById('registrationForm');

    if (btnSignUp) openButtons.push(btnSignUp);
    if (linkFromLogin) openButtons.push(linkFromLogin);

    function openModal(e) {
      if (e) e.preventDefault();
      window.RegistrationModule.openRegistrationModal();
    }

    function closeModal(e) {
      if (e) e.preventDefault();
      window.RegistrationModule.closeRegistrationModal();
    }

    openButtons.forEach((btn) => {
      btn.addEventListener('click', openModal);
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', closeModal);
    }

    // Close when clicking outside the content
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal(e);
      }
    });

    // Optional: from modal "Log in" link, close modal and show login view
    if (backToLogin) {
      backToLogin.addEventListener('click', (e) => {
        e.preventDefault();
        closeModal();
        showView('view-login');
      });
    }

    // Handle form submission is already in registration.js
  }

  // ===== Init =====
  function init() {
    loadTokensFromStorage();
    bindNav();
    bindGlobalEvents();
    initModules();
    
    // Initialize HeaderManager AFTER other setup
    const headerManager = new HeaderManager();
    
    // Update auth status which will trigger HeaderManager via events
    updateAuthStatus();
    setupRegistrationModal();

    // Default view
    if (!state.accessToken) {
      showView('view-login');
    } else {
      showView('view-lobby');
    }
  }

  // Expose to window
  window.App = {
    init,
    showView,
    updateAuthStatus,
    updatePlayerInfo,
    getState: () => state,
    openRegistrationModal: () => window.RegistrationModule?.openRegistrationModal(),
    closeRegistrationModal: () => window.RegistrationModule?.closeRegistrationModal()
  };

  window.addEventListener('DOMContentLoaded', init);
})();


 