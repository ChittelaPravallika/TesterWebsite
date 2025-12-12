// modules/profile.js
window.ProfileModule = (function() {
  const { apiGetProfile, apiUpdateProfile } = window.PamApi;

  function init() {
    bindProfile();
  }

  function bindProfile() {
    const btnLoad = document.getElementById('btnLoadProfile');
    const form = document.getElementById('formProfile');

    if (btnLoad) {
      btnLoad.addEventListener('click', loadProfile);
    }

    if (form) {
      form.addEventListener('submit', handleProfileUpdate);
    }
  }

  async function loadProfile() {
    try {
      const profile = await apiGetProfile();
      renderEnhancedProfile(profile);

      // Populate form for editing
      const form = document.getElementById('formProfile');
      if (form) {
        form.displayName.value = profile.displayName || '';
        form.language.value = profile.language || '';
        form.marketingOptIn.checked = !!profile.marketingOptIn;
      }
    } catch (err) {
      showError('profileResult', err);
    }
  }

  async function handleProfileUpdate(e) {
    e.preventDefault();
    const form = e.target;
    const body = {
      displayName: form.displayName.value || null,
      language: form.language.value || null,
      marketingOptIn: form.marketingOptIn.checked,
    };
    
    try {
      const updated = await apiUpdateProfile(body);
      renderEnhancedProfile(updated);
      window.showToast('✅', 'Profile Updated', 'Your profile has been updated successfully');
    } catch (err) {
      showError('profileResult', err);
    }
  }

  function renderEnhancedProfile(data) {
    const container = document.getElementById('profileResult');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (!data || data.error) {
      const errorDiv = document.createElement('div');
      errorDiv.className = 'error-result';
      errorDiv.textContent = window.pretty(data || 'No profile data received');
      container.appendChild(errorDiv);
      return;
    }
    
    // Create profile HTML
    const profileHTML = `
      <div class="profile-container">
        <!-- Sidebar -->
        <div class="profile-sidebar">
          <div class="profile-avatar">
            ${data.displayName?.charAt(0) || data.username?.charAt(0) || 'P'}
          </div>
          <div class="profile-username">@${data.username}</div>
          <div class="profile-displayname">${data.displayName || 'Player'}</div>
          <div class="profile-id">ID: ${data.id}</div>
          
          <div class="profile-badges">
            ${data.country ? `
              <div class="profile-badge profile-badge-country">
                <span class="badge-icon">${getCountryFlag(data.country)}</span>
                <span>${data.country}</span>
              </div>
            ` : ''}
            
            ${data.currency ? `
              <div class="profile-badge profile-badge-currency">
                <span class="badge-icon">💰</span>
                <span>${data.currency}</span>
              </div>
            ` : ''}
            
            ${data.language ? `
              <div class="profile-badge profile-badge-language">
                <span class="badge-icon">💬</span>
                <span>${data.language.toUpperCase()}</span>
              </div>
            ` : ''}
            
            ${data.vipTier ? `
              <div class="profile-badge profile-badge-tier">
                <span class="badge-icon">👑</span>
                <span>${data.vipTier}</span>
              </div>
            ` : ''}
            
            ${data.kycStatus ? `
              <div class="profile-badge profile-badge-kyc">
                <span class="badge-icon">🛡️</span>
                <span>${data.kycStatus}</span>
              </div>
            ` : ''}
          </div>
        </div>
        
        <!-- Main Content -->
        <div class="profile-main">
          <!-- Account Information -->
          <div class="profile-section">
            <div class="profile-section-title">
              <span>👤</span>
              Account Information
            </div>
            <div class="profile-grid">
              <div class="profile-card">
                <div class="profile-card-title">Username</div>
                <div class="profile-card-value">@${data.username}</div>
                <div class="profile-card-subvalue">Your login identifier</div>
              </div>
              
              <div class="profile-card">
                <div class="profile-card-title">Display Name</div>
                <div class="profile-card-value">${data.displayName || 'Not set'}</div>
                <div class="profile-card-subvalue">How others see you</div>
              </div>
              
              <div class="profile-card member-since-card">
                <div class="profile-card-title">Member Since</div>
                <div class="profile-card-value">${formatDateShort(data.createdAt)}</div>
                <div class="profile-card-subvalue">${formatDate(data.createdAt)}</div>
              </div>
              
              <div class="profile-card">
                <div class="profile-card-title">KYC Status</div>
                <div class="profile-kyc-status ${getKycStatusClass(data.kycStatus)}">
                  <span>${getKycIcon(data.kycStatus)}</span>
                  <span>${data.kycStatus || 'UNKNOWN'}</span>
                </div>
                <div class="profile-card-subvalue">Identity verification</div>
              </div>
            </div>
          </div>
          
          <!-- Contact Information -->
          <div class="profile-section">
            <div class="profile-section-title">
              <span>📞</span>
              Contact Information
            </div>
            <div class="profile-grid">
              <div class="profile-card">
                <div class="contact-info-card">
                  <div class="contact-icon">📧</div>
                  <div class="contact-details">
                    <div class="contact-label">Email Address</div>
                    <div class="contact-value">
                      ${data.emailMasked ? data.emailMasked : 'Not provided'}
                    </div>
                    ${data.emailMasked ? `
                      <div class="contact-status unverified">Pending verification</div>
                    ` : ''}
                  </div>
                </div>
              </div>
              
              <div class="profile-card">
                <div class="contact-info-card">
                  <div class="contact-icon">📱</div>
                  <div class="contact-details">
                    <div class="contact-label">Phone Number</div>
                    <div class="contact-value">
                      ${data.phoneMasked ? data.phoneMasked : 'Not provided'}
                    </div>
                    ${data.phoneMasked ? `
                      <div class="contact-status unverified">Pending verification</div>
                    ` : ''}
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- Preferences -->
          <div class="profile-section">
            <div class="profile-section-title">
              <span>⚙️</span>
              Preferences
            </div>
            <div class="profile-grid">
              <div class="profile-card">
                <div class="profile-card-title">Language</div>
                <div class="profile-card-value">
                  ${data.language ? getLanguageName(data.language) : 'English'}
                </div>
                <div class="profile-card-subvalue">
                  ${getLanguageFlag(data.language)} ${getLanguageNativeName(data.language)}
                </div>
              </div>
              
              <div class="profile-card">
                <div class="profile-card-title">Currency</div>
                <div class="profile-card-value">${data.currency || 'EUR'}</div>
                <div class="profile-card-subvalue">
                  ${getCurrencySymbol(data.currency)} ${getCurrencyName(data.currency)}
                </div>
              </div>
              
              <div class="profile-card">
                <div class="profile-card-title">Country</div>
                <div class="profile-card-value">${getCountryName(data.country)}</div>
                <div class="profile-card-subvalue">
                  ${getCountryFlag(data.country)} ${data.country}
                </div>
              </div>
              
              <div class="profile-card">
                <div class="profile-card-title">VIP Tier</div>
                <div class="profile-card-value">${data.vipTier || 'REGULAR'}</div>
                <div class="profile-card-subvalue">
                  ${getVipTierDescription(data.vipTier)}
                </div>
              </div>
            </div>
          </div>
          
          <!-- Quick Actions -->
          <div class="quick-actions">
            <button class="quick-action-btn" id="btnEditProfile">
              <span>✏️</span>
              Edit Profile
            </button>
            <button class="quick-action-btn" id="btnVerifyAccount">
              <span>✅</span>
              Verify Account
            </button>
            <button class="quick-action-btn" id="btnUpgradeTier">
              <span>👑</span>
              Upgrade Tier
            </button>
          </div>
        </div>
      </div>
    `;
    
    container.innerHTML = profileHTML;
    
    // Add event listeners to quick action buttons
    setTimeout(() => {
      document.getElementById('btnEditProfile')?.addEventListener('click', () => {
        const form = document.getElementById('formProfile');
        if (form) {
          form.scrollIntoView({ behavior: 'smooth' });
          form.displayName?.focus();
        }
      });
      
      document.getElementById('btnVerifyAccount')?.addEventListener('click', () => {
        window.App.showView('view-security');
        window.showToast('🛡️', 'Verification Required', 'Navigate to Security tab to verify');
      });
      
      document.getElementById('btnUpgradeTier')?.addEventListener('click', () => {
        window.showToast('👑', 'VIP Upgrade', 'Contact support for tier upgrade');
      });
    }, 100);
    
    // Add copy button and raw JSON toggle
    addCopyButton(container, data, false);
  }

  // Helper functions
  function formatDate(timestamp) {
    if (!timestamp) return 'N/A';
    const date = new Date(typeof timestamp === 'number' ? timestamp * 1000 : timestamp);
    if (isNaN(date.getTime())) return 'Invalid date';
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function formatDateShort(timestamp) {
    if (!timestamp) return 'N/A';
    const date = new Date(timestamp * 1000);
    if (isNaN(date.getTime())) return 'Invalid date';
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  function getCountryFlag(countryCode) {
    if (!countryCode) return '🌐';
    const codePoints = countryCode.toUpperCase().split('').map(char => 127397 + char.charCodeAt());
    return String.fromCodePoint(...codePoints);
  }

  function getKycStatusClass(status) {
    const classes = {
      'PENDING': 'kyc-pending',
      'APPROVED': 'kyc-approved',
      'REJECTED': 'kyc-rejected',
      'VERIFIED': 'kyc-approved',
      'UNVERIFIED': 'kyc-pending'
    };
    return classes[status] || 'kyc-pending';
  }

  function getKycIcon(status) {
    const icons = {
      'PENDING': '⏳',
      'APPROVED': '✅',
      'REJECTED': '❌',
      'VERIFIED': '✅',
      'UNVERIFIED': '⚠️'
    };
    return icons[status] || '❓';
  }

  function getLanguageName(code) {
    const languages = {
      'en': 'English',
      'de': 'German',
      'es': 'Spanish',
      'fr': 'French',
      'it': 'Italian',
      'pt': 'Portuguese',
      'ru': 'Russian',
      'zh': 'Chinese',
      'ja': 'Japanese',
      'ko': 'Korean'
    };
    return languages[code] || code?.toUpperCase() || 'English';
  }

  function getLanguageNativeName(code) {
    const languages = {
      'en': 'English',
      'de': 'Deutsch',
      'es': 'Español',
      'fr': 'Français',
      'it': 'Italiano',
      'pt': 'Português',
      'ru': 'Русский',
      'zh': '中文',
      'ja': '日本語',
      'ko': '한국어'
    };
    return languages[code] || code?.toUpperCase() || 'English';
  }

  function getLanguageFlag(code) {
    const flags = {
      'en': '🇺🇸',
      'de': '🇩🇪',
      'es': '🇪🇸',
      'fr': '🇫🇷',
      'it': '🇮🇹',
      'pt': '🇵🇹',
      'ru': '🇷🇺',
      'zh': '🇨🇳',
      'ja': '🇯🇵',
      'ko': '🇰🇷'
    };
    return flags[code] || '🌐';
  }

  function getCurrencySymbol(currency) {
    const symbols = {
      'EUR': '€',
      'USD': '$',
      'GBP': '£',
      'JPY': '¥',
      'CAD': 'C$',
      'AUD': 'A$',
      'CHF': 'CHF',
      'CNY': '¥',
      'INR': '₹',
      'RUB': '₽'
    };
    return symbols[currency] || currency || '€';
  }

  function getCurrencyName(currency) {
    const names = {
      'EUR': 'Euro',
      'USD': 'US Dollar',
      'GBP': 'British Pound',
      'JPY': 'Japanese Yen',
      'CAD': 'Canadian Dollar',
      'AUD': 'Australian Dollar',
      'CHF': 'Swiss Franc',
      'CNY': 'Chinese Yuan',
      'INR': 'Indian Rupee',
      'RUB': 'Russian Ruble'
    };
    return names[currency] || currency || 'Euro';
  }

  function getCountryName(code) {
    const countries = {
      'DE': 'Germany',
      'US': 'United States',
      'GB': 'United Kingdom',
      'FR': 'France',
      'ES': 'Spain',
      'IT': 'Italy',
      'CA': 'Canada',
      'AU': 'Australia',
      'JP': 'Japan',
      'CN': 'China',
      'IN': 'India',
      'RU': 'Russia',
      'BR': 'Brazil'
    };
    return countries[code] || code || 'Unknown';
  }

  function getVipTierDescription(tier) {
    const descriptions = {
      'BRONZE': 'Basic tier with standard benefits',
      'SILVER': 'Enhanced rewards and support',
      'GOLD': 'Premium benefits and priority',
      'PLATINUM': 'Exclusive offers and VIP treatment',
      'DIAMOND': 'Ultimate luxury experience'
    };
    return descriptions[tier] || 'Standard player benefits';
  }

function addCopyButton(container, data, showInitially = false) {
  // Raw JSON container
  const rawJsonDiv = document.createElement('div');
  rawJsonDiv.className = 'raw-json-container';
  rawJsonDiv.style.display = showInitially ? 'block' : 'none';

  const rawPre = document.createElement('pre');
  rawPre.textContent = window.pretty(data);
  rawJsonDiv.appendChild(rawPre);

  // Controls row (copy + toggle)
  const controlsRow = document.createElement('div');
  controlsRow.className = 'json-controls-row';

  const copyButton = document.createElement('button');
  copyButton.className = 'copy-json-button';
  copyButton.textContent = 'Copy JSON';
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.pretty(data));
      copyButton.textContent = '✓ Copied!';
      copyButton.classList.add('copied');

      setTimeout(() => {
        copyButton.textContent = 'Copy JSON';
        copyButton.classList.remove('copied');
      }, 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
      copyButton.textContent = 'Copy Failed';
      setTimeout(() => {
        copyButton.textContent = 'Copy JSON';
      }, 2000);
    }
  });

  const toggleLink = document.createElement('button');
  toggleLink.className = 'raw-json-toggle-text';
  toggleLink.textContent = showInitially ? 'Hide Raw JSON' : 'View Raw JSON';
  toggleLink.addEventListener('click', () => {
    const isVisible = rawJsonDiv.style.display !== 'none';
    rawJsonDiv.style.display = isVisible ? 'none' : 'block';
    toggleLink.textContent = isVisible ? 'View Raw JSON' : 'Hide Raw JSON';
  });

  // Put buttons side-by-side in the flex row
  controlsRow.appendChild(copyButton);
  controlsRow.appendChild(toggleLink);

  // Append to container (buttons row + JSON block)
  container.appendChild(controlsRow);
  container.appendChild(rawJsonDiv);
}



  function showError(containerId, err) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-result';
    errorDiv.textContent = window.pretty(err);
    container.innerHTML = '';
    container.appendChild(errorDiv);
  }

  return {
    init,
    loadProfile,
    handleProfileUpdate
  };
})();