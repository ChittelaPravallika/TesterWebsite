// modules/security.js
window.SecurityModule = (function() {
  const { apiVerifyEmail, apiVerifyPhone, apiForgotPassword, apiChangePassword } = window.PamApi;

  function init() {
    bindSecurity();
  }

  function bindSecurity() {
    const formVerifyEmail = document.getElementById('formVerifyEmail');
    const formVerifyPhone = document.getElementById('formVerifyPhone');
    const formForgotPassword = document.getElementById('formForgotPassword');
    const formChangePassword = document.getElementById('formChangePassword');

    if (formVerifyEmail) formVerifyEmail.addEventListener('submit', handleVerifyEmail);
    if (formVerifyPhone) formVerifyPhone.addEventListener('submit', handleVerifyPhone);
    if (formForgotPassword) formForgotPassword.addEventListener('submit', handleForgotPassword);
    if (formChangePassword) formChangePassword.addEventListener('submit', handleChangePassword);
  }

  async function handleVerifyEmail(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const code = fd.get('code');
    
    try {
      const res = await apiVerifyEmail(code);
      window.UIModule.createStructuredResponse(res, 'securityResult');
      window.showToast('✅', 'Email Verified', 'Email verification successful');
    } catch (err) {
      showError('securityResult', err);
    }
  }

  async function handleVerifyPhone(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const code = fd.get('code');
    
    try {
      const res = await apiVerifyPhone(code);
      window.UIModule.createStructuredResponse(res, 'securityResult');
      window.showToast('✅', 'Phone Verified', 'Phone verification successful');
    } catch (err) {
      showError('securityResult', err);
    }
  }

  async function handleForgotPassword(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const email = fd.get('email');
    
    try {
      const res = await apiForgotPassword(email);
      window.UIModule.createStructuredResponse(res, 'securityResult');
      window.showToast('📧', 'Reset Instructions Sent', 'Check your email for password reset instructions');
    } catch (err) {
      showError('securityResult', err);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = {
      oldPassword: fd.get('oldPassword'),
      newPassword: fd.get('newPassword'),
      confirmPassword: fd.get('confirmPassword'),
    };
    
    try {
      const res = await apiChangePassword(body);
      window.UIModule.createStructuredResponse(res, 'securityResult');
      window.showToast('🔐', 'Password Changed', 'Password updated successfully');
    } catch (err) {
      showError('securityResult', err);
    }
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
    handleVerifyEmail,
    handleVerifyPhone,
    handleForgotPassword,
    handleChangePassword
  };
})();