// modules/auth.js
window.AuthModule = (function() {
  const { apiLogin, apiRefreshToken } = window.PamApi;
  let state;
  let expiryInterval = null;

  function init(appState) {
    state = appState;
    bindAuthControls();
  }

  function bindAuthControls() {
    const formLogin = document.getElementById('formLogin');
    if (formLogin) {
      formLogin.addEventListener('submit', handleLogin);
    }

    const btnRefreshToken = document.getElementById('btnRefreshToken');
    if (btnRefreshToken) {
      btnRefreshToken.addEventListener('click', handleRefreshToken);
    }

    const btnCopyJSON = document.getElementById('btnCopyJSON');
    if (btnCopyJSON) {
      btnCopyJSON.addEventListener('click', handleCopyJSON);
    }

    const btnLogout = document.getElementById('btnLogout');
    if (btnLogout) {
      btnLogout.addEventListener('click', handleLogout);
    }
    
    // Add event listener for the new token copy button (assuming you want to keep this, though handleCopyJSON is present)
    const btnCopyToken = document.getElementById('btnCopyToken'); 
    if (btnCopyToken) {
        btnCopyToken.addEventListener('click', handleCopyToken);
    }
  }
  
  // 💰 UPDATED FUNCTION: Currency Formatting based on backend response
  function formatCurrency(wallet) {
    if (!wallet) return 'N/A';

    // Handle new format from login response
    if (typeof wallet.cashAvailable === 'number' && typeof wallet.display_fmt === 'string') {
      const amount = (wallet.cashAvailable / 100).toFixed(2);
      return wallet.display_fmt.replace('{amount}', amount);
    }
    
    // Fallback for other wallet structures (like from getBalances)
    if (typeof wallet.amount === 'number' && typeof wallet.currency === 'string') {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: wallet.currency,
            minimumFractionDigits: 2,
        }).format(wallet.amount);
    }

    // Fallback for the old structure seen in original auth.js
    if (typeof wallet.balance === 'number' && typeof wallet.currency === 'string') {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: wallet.currency,
        minimumFractionDigits: 2,
      }).format(wallet.balance);
    }

    // Fallback for the original function signature if a raw number is passed
    if (typeof wallet === 'number' && arguments.length > 1) {
        const amount = wallet;
        const currencyCode = arguments[1] || 'USD';
        try {
            return new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: currencyCode,
                minimumFractionDigits: 2,
            }).format(amount);
        } catch (e) {
            console.error('Currency formatting error:', e);
            return amount.toFixed(2);
        }
    }

    return 'N/A';
  }

  async function handleLogin(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    const body = {
      username: form.get('username'),
      password: form.get('password'),
    };
    
    updateStatus('Logging in...', false);
    
    try {
      const res = await apiLogin(body);
      
      // Assume the login response (res) is automatically updating the state object (state)
      // For demonstration, we'll assume state.loginData.wallets exists and has a balance/currency.
      
      updateTokenDisplay(res);
      window.showToast('✅', 'Login Successful', 'Welcome back!');
      window.App.updateAuthStatus();
      window.App.showView('view-lobby');
      
      // Optionally show the main wallet balance in a toast upon login
      if (state.loginData?.wallets?.[0]) {
          const wallet = state.loginData.wallets[0];
          window.showToast('💸', 'Balance Loaded', `Current Balance: ${formatCurrency(wallet)}`);
      }
      
    } catch (err) {
      showError(err);
      updateStatus('Login failed', false);
    }
  }

  async function handleRefreshToken() {
    updateStatus('Refreshing token...', false);
    
    try {
      const res = await apiRefreshToken();
      updateTokenDisplay(res);
      window.showToast('🔄', 'Token Refreshed', 'Token successfully renewed');
      window.App.updateAuthStatus();
    } catch (err) {
      showError(err);
      updateStatus('Refresh failed', false);
    }
  }

  function handleCopyToken() {
    if (state.accessToken) {
      navigator.clipboard.writeText(state.accessToken).then(() => {
        window.showToast('📋', 'Copied!', 'Access token copied to clipboard');
      }).catch(err => {
        console.error('Failed to copy token:', err);
        window.showToast('❌', 'Copy Failed', 'Could not copy token');
      });
    } else {
      window.showToast('⚠️', 'No Token', 'Please login first');
    }
  }

  function handleLogout() {
    // Clear state
    state.accessToken = null;
    state.refreshToken = null;
    state.tokenType = null;
    state.loginData = null;
    
    // Clear expiry timer
    if (expiryInterval) {
      clearInterval(expiryInterval);
      expiryInterval = null;
    }
    
    // Update UI
    updateStatus('No active token', false);
    clearTokenDisplay();
    
    window.showToast( '👋', 'Logged Out', 'Tokens cleared successfully');
    window.App.updateAuthStatus();
  }

  function updateStatus(text, isActive) {
    const statusEl = document.getElementById('tokenStatus');
    const badgeEl = statusEl?.parentElement;
    
    if (statusEl) {
      statusEl.textContent = text;
      
      if (isActive) {
        statusEl.classList.add('status-active');
        badgeEl?.classList.add('active');
      } else {
        statusEl.classList.remove('status-active');
        badgeEl?.classList.remove('active');
      }
    }
  }

  function updateTokenDisplay(data) {
    // Update token type
    const tokenTypeEl = document.getElementById('tokenTypeValue');
    if (tokenTypeEl) {
      tokenTypeEl.textContent = state.tokenType || 'Bearer';
    }
    
    // Update access token
    const accessTokenEl = document.getElementById('accessTokenValue');
    if (accessTokenEl) {
      accessTokenEl.textContent = state.accessToken 
        ? `${state.accessToken.substring(0, 20)}...` 
        : 'N/A';
    }
    
    // Update refresh token
    const refreshTokenEl = document.getElementById('refreshTokenValue');
    if (refreshTokenEl) {
      refreshTokenEl.textContent = state.refreshToken 
        ? `${state.refreshToken.substring(0, 20)}...` 
        : 'N/A';
    }
    
    // Update expiry timer
    if (state.loginData?.expires_in) {
      updateExpiryTimer(state.loginData.expires_in);
    }
    
    // Update status
    updateStatus('Active', true);
    
    // Update full token details
    updateFullTokenDetails();
  }

  function updateExpiryTimer(seconds) {
    const expiryEl = document.getElementById('tokenExpiry');
    if (!expiryEl) return;
    
    // Clear existing interval
    if (expiryInterval) {
      clearInterval(expiryInterval);
    }
    
    let timeLeft = seconds;
    
    const updateDisplay = () => {
      const minutes = Math.floor(timeLeft / 60);
      const secs = timeLeft % 60;
      expiryEl.textContent = `${minutes.toString().padStart(2, '0')} : ${secs.toString().padStart(2, '0')}`;
      
      if (timeLeft <= 0) {
        clearInterval(expiryInterval);
        expiryEl.textContent = '-- : --';
        updateStatus('Token expired', false);
      }
      
      timeLeft--;
    };
    
    updateDisplay();
    expiryInterval = setInterval(updateDisplay, 1000);
  }

  function updateFullTokenDetails() {
    const tokenDump = document.getElementById('tokenDump');
    if (!tokenDump) return;
    
    if (!state.accessToken) {
      tokenDump.innerHTML = `
        <div class="login-prompt">
          <span>ℹ️</span>
          <span>Login to view token details</span>
        </div>
      `;
      return;
    }
    
    // 💡 UPDATED: Format wallet balance for display
    let formattedWallets = [];
    if (state.loginData?.wallets) {
        formattedWallets = state.loginData.wallets.map(wallet => ({
            nickName: wallet.nickName,
            currency: wallet.currency,
            balance: formatCurrency(wallet),
        }));
    }
    
    const displayData = {
      tokenType: state.tokenType || 'Bearer',
      accessToken: state.accessToken ? `${state.accessToken.substring(0, 40)}...` : 'N/A',
      refreshToken: state.refreshToken ? `${state.refreshToken.substring(0, 40)}...` : 'N/A',
      loginExcerpt: state.loginData ? {
        wallets: formattedWallets, // Use formatted wallet list
        playerSessionId: state.loginData.playerSessionId,
        expires_in: state.loginData.expires_in,
      } : null,
    };
    
    // Create formatted display
    let html = '';
    html += `<pre class="token-json-display">`;
    html += JSON.stringify(displayData, null, 2);
    html += `</pre>`;
    
    tokenDump.innerHTML = html;
  }
  
  function clearTokenDisplay() {
    // Reset token type
    const tokenTypeEl = document.getElementById('tokenTypeValue');
    if (tokenTypeEl) tokenTypeEl.textContent = 'N/A';
    
    // Reset access token
    const accessTokenEl = document.getElementById('accessTokenValue');
    if (accessTokenEl) accessTokenEl.textContent = 'Login to view';
    
    // Reset refresh token
    const refreshTokenEl = document.getElementById('refreshTokenValue');
    if (refreshTokenEl) refreshTokenEl.textContent = 'Login to view';
    
    // Reset expiry
    const expiryEl = document.getElementById('tokenExpiry');
    if (expiryEl) expiryEl.textContent = '-- : --';
    
    // Reset full details
    const tokenDump = document.getElementById('tokenDump');
    if (tokenDump) {
      tokenDump.innerHTML = `
        <div class="login-prompt">
          <span>ℹ️</span>
          <span>Login to view token details</span>
          <span>(Wallets will appear here with formatted balances)</span>
        </div>
      `;
    }
  }

  function showError(err) {
    const tokenDump = document.getElementById('tokenDump');
    if (!tokenDump) return;
    
    tokenDump.innerHTML = `
      <div class="data-row" style="color: #ef4444;">
        <span class="data-key">Error:</span>
        <span class="data-value">${window.pretty ? window.pretty(err) : JSON.stringify(err)}</span>
      </div>
    `;
  }
  
  function handleCopyJSON() {
    if (!state.accessToken) {
      window.showToast('⚠️', 'No Token', 'Please login first');
      return;
    }

    // Wallets are copied in their raw format (not formatted currency) for utility
    const tokenData = {
      tokenType: state.tokenType || 'Bearer',
      accessToken: state.accessToken,
      refreshToken: state.refreshToken,
      expires_in: state.loginData?.expires_in,
      playerSessionId: state.loginData?.playerSessionId,
      wallets: state.loginData?.wallets || []
    };

    const jsonString = JSON.stringify(tokenData, null, 2);
    
    navigator.clipboard.writeText(jsonString).then(() => {
      // Show success animation
      const copyBtn = document.getElementById('btnCopyJSON');
      if (copyBtn) {
        copyBtn.classList.add('copied');
        setTimeout(() => {
          copyBtn.classList.remove('copied');
        }, 2000);
      }
      
      window.showToast( 'Copied!', 'Full token details copied to clipboard');
    }).catch(err => {
      console.error('Failed to copy token details:', err);
      window.showToast( 'Copy Failed', 'Could not copy token details');
    });
  }
  
  return {
    init,
    handleLogin,
    handleRefreshToken,
    handleCopyJSON,
    updateTokenDisplay,
    clearTokenDisplay,
    formatCurrency
  };
})();