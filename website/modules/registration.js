// registration.js
(function() {
  let registrationFields = [];
  let registrationConfig = null;

  // ===== Registration Functions =====
  async function loadRegistrationFields() {
    try {
      // Call the registration config API
      const response = await apiFetch('/auth/v1/registration', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      registrationConfig = response;
      
      // Extract fields from the API response
      // The structure might vary - adjust based on your actual API response
      if (response.fields && Array.isArray(response.fields)) {
        registrationFields = response.fields;
      } else if (response.registrationFields) {
        registrationFields = response.registrationFields;
      } else if (response.config && response.config.fields) {
        registrationFields = response.config.fields;
      } else {
        // If the API returns the fields directly as an array
        registrationFields = Array.isArray(response) ? response : [];
      }
      
      // Sort fields by display_order if available
      if (registrationFields.some(f => f.display_order !== undefined)) {
        registrationFields.sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
      }
      
      const formContainer = document.getElementById('dynamicFormContainer');
      if (formContainer) {
        generateDynamicForm(registrationFields, formContainer);
        setupFormValidation();
      }
      
      return registrationFields;
    } catch (error) {
      console.error('Failed to load registration fields:', error);
      showRegistrationMessage('error', 'Failed to load registration form. Please try again later.');
      return [];
    }
  }

  function generateDynamicForm(fields, container) {
    container.innerHTML = '';
    
    if (!fields || fields.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div style="font-size: 3rem; margin-bottom: 1rem;"></div>
          <h3 style="color: white; margin-bottom: 0.5rem;">No Registration Fields Available</h3>
          <p style="color: var(--gray);">Unable to load registration form. Please try again later.</p>
        </div>
      `;
      return;
    }
    
    fields.forEach((field, index) => {
      if (field.enabled === false) return;
      
      const formGroup = document.createElement('div');
      formGroup.className = 'form-group';
      
      // Map API field types to HTML input types
      const inputTypeMap = {
        'text': 'text',
        'email': 'email',
        'password': 'password',
        'number': 'number',
        'tel': 'tel',
        'date': 'date',
        'select': 'dropdown',
        'dropdown': 'dropdown',
        'checkbox': 'checkbox',
        'radio': 'radio'
      };
      
      const htmlInputType = inputTypeMap[field.input_type] || 'text';
      
      if (htmlInputType === 'checkbox' || htmlInputType === 'radio') {
        // Checkbox or radio group
        const wrapper = document.createElement('div');
        wrapper.className = `${htmlInputType}-group`;
        
        const label = document.createElement('label');
        label.className = `${htmlInputType}-label`;
        label.htmlFor = field.field_key || field.name || `field-${index}`;
        
        const input = document.createElement('input');
        input.type = htmlInputType;
        input.id = field.field_key || field.name || `field-${index}`;
        input.name = field.field_key || field.name || `field-${index}`;
        input.required = field.mandatory || field.required || false;
        
        const checkmark = document.createElement('span');
        checkmark.className = htmlInputType === 'checkbox' ? 'checkmark' : 'radiomark';
        
        const fieldText = document.createElement('span');
        fieldText.className = 'field-text';
        fieldText.textContent = field.field_label || field.label || field.name;
        
        label.appendChild(input);
        label.appendChild(checkmark);
        label.appendChild(fieldText);
        wrapper.appendChild(label);
        
        formGroup.appendChild(wrapper);
      } else if (htmlInputType === 'dropdown') {
        // Dropdown/select field
        const label = document.createElement('label');
        label.htmlFor = field.field_key || field.name || `field-${index}`;
        label.innerHTML = `
          <span class="label-icon">
            ${getFieldIcon(field.field_key || field.name)}
          </span>
          ${field.field_label || field.label || field.name}${(field.mandatory || field.required) ? ' *' : ''}
        `;
        
        const select = document.createElement('select');
        select.id = field.field_key || field.name || `field-${index}`;
        select.name = field.field_key || field.name || `field-${index}`;
        select.className = 'form-input';
        select.required = field.mandatory || field.required || false;
        
        // Add placeholder option
        const placeholderOption = document.createElement('option');
        placeholderOption.value = '';
        placeholderOption.textContent = field.placeholder || `Select ${field.field_label || field.label || field.name}`;
        placeholderOption.disabled = true;
        placeholderOption.selected = true;
        select.appendChild(placeholderOption);
        
        // Add options from API response
        if (field.options && Array.isArray(field.options)) {
          field.options.forEach(option => {
            const opt = document.createElement('option');
            opt.value = option.value || option.key || option.id;
            opt.textContent = option.label || option.text || option.value;
            select.appendChild(opt);
          });
        } else if (field.values && Array.isArray(field.values)) {
          field.values.forEach(value => {
            const opt = document.createElement('option');
            opt.value = value;
            opt.textContent = value;
            select.appendChild(opt);
          });
        }
        
        formGroup.appendChild(label);
        formGroup.appendChild(select);
      } else {
        // Regular input fields
        const label = document.createElement('label');
        label.htmlFor = field.field_key || field.name || `field-${index}`;
        label.innerHTML = `
          <span class="label-icon">
            ${getFieldIcon(field.field_key || field.name)}
          </span>
          ${field.field_label || field.label || field.name}${(field.mandatory || field.required) ? ' *' : ''}
        `;
        
        const input = document.createElement('input');
        input.type = htmlInputType;
        input.id = field.field_key || field.name || `field-${index}`;
        input.name = field.field_key || field.name || `field-${index}`;
        input.placeholder = field.placeholder || '';
        input.required = field.mandatory || field.required || false;
        input.className = 'form-input';
        
        // Add pattern validation if available
        if (field.pattern || field.regex) {
          input.pattern = field.pattern || field.regex;
        }
        
        // Add min/max for number fields
        if (htmlInputType === 'number') {
          if (field.min !== undefined) input.min = field.min;
          if (field.max !== undefined) input.max = field.max;
        }
        
        // Add title for tooltips
        if (field.description || field.hint) {
          input.title = field.description || field.hint;
        }
        
        formGroup.appendChild(label);
        formGroup.appendChild(input);
        
        // Add description/hint if available
        if (field.description || field.hint) {
          const hint = document.createElement('div');
          hint.className = 'field-hint';
          hint.innerHTML = `<small>${field.description || field.hint}</small>`;
          formGroup.appendChild(hint);
        }
      }
      
      // Error message container
      const errorDiv = document.createElement('div');
      errorDiv.className = 'error-message';
      errorDiv.id = `${field.field_key || field.name || `field-${index}`}Error`;
      formGroup.appendChild(errorDiv);
      
      container.appendChild(formGroup);
    });
  }

  function getFieldIcon(fieldKey) {
    const iconMap = {
      'username': '',
      'displayName': '',
      'email': '',
      'password': '',
      'confirmPassword': '🔒',
      'currency': '',
      'country': '',
      'terms': '📜',
      'marketing': '📧',
      'firstName': '',
      'lastName': '',
      'phone': '',
      'birthdate': '🎂',
      'address': '🏠',
      'city': '🏙️',
      'state': '🗺️',
      'zip': '📮',
      'gender': ''
    };
    
    // Check if fieldKey is in our map
    if (fieldKey && iconMap[fieldKey.toLowerCase()]) {
      return iconMap[fieldKey.toLowerCase()];
    }
    
    // Check for partial matches
    const key = fieldKey || '';
    if (key.includes('name')) return '';
    if (key.includes('email')) return '';
    if (key.includes('pass')) return '';
    if (key.includes('phone')) return '';
    if (key.includes('date')) return '📅';
    if (key.includes('address')) return '🏠';
    if (key.includes('city') || key.includes('state') || key.includes('zip') || key.includes('country')) return '🗺️';
    
    return '';
  }

  function setupFormValidation() {
    const form = document.getElementById('registrationForm');
    if (!form) return;
    
    const inputs = form.querySelectorAll('input, select');
    
    inputs.forEach(input => {
      // Validate on blur
      input.addEventListener('blur', () => validateField(input));
      
      // Clear error on input
      input.addEventListener('input', () => {
        const errorElement = document.getElementById(`${input.name}Error`);
        if (errorElement) {
          errorElement.textContent = '';
             errorElement.style.display = 'none';   // HIDE ON INPUT
          input.classList.remove('error');
        }
        
        // Special validation for confirm password
        if (input.name.toLowerCase().includes('confirm') && input.type === 'password') {
          const passwordField = registrationFields.find(f => 
            f.input_type === 'password' && 
            !f.field_key?.toLowerCase().includes('confirm')
          );
          if (passwordField) {
            const password = form.querySelector(`[name="${passwordField.field_key || passwordField.name}"]`);
            if (password && password.value) {
              validateField(input);
            }
          }
        }
      });
    });
  }

  function validateField(input) {
    const field = registrationFields.find(f => 
      (f.field_key === input.name) || (f.name === input.name)
    );
    if (!field) return true;
    
    const errorElement = document.getElementById(`${input.name}Error`);
    if (!errorElement) return true;
    
    let value;
    let isValid = true;
    let errorMessage = '';
    
    if (input.type === 'checkbox' || input.type === 'radio') {
      value = input.checked;
      if ((field.mandatory || field.required) && !value) {
        isValid = false;
        errorMessage = field.errorMessage || 'This field is required';
      }
    } else if (input.type === 'select-one') {
      value = input.value;
      if ((field.mandatory || field.required) && !value) {
        isValid = false;
        errorMessage = field.errorMessage || 'Please select an option';
      }
    } else {
      value = input.value.trim();
      
      // Check if required
      if ((field.mandatory || field.required) && !value) {
        isValid = false;
        errorMessage = field.errorMessage || 'This field is required';
      }
      
      // Check pattern validation
      else if (value && (field.pattern || field.regex)) {
        const pattern = new RegExp(field.pattern || field.regex);
        if (!pattern.test(value)) {
          isValid = false;
          errorMessage = field.validationMessage || 'Invalid format';
        }
      }
      
      // Check min/max for numbers
      else if (input.type === 'number' && value) {
        const numValue = parseFloat(value);
        if (field.min !== undefined && numValue < field.min) {
          isValid = false;
          errorMessage = `Minimum value is ${field.min}`;
        }
        if (field.max !== undefined && numValue > field.max) {
          isValid = false;
          errorMessage = `Maximum value is ${field.max}`;
        }
      }
      
      // Special validation for email
      else if (input.type === 'email' && value) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) {
          isValid = false;
          errorMessage = 'Please enter a valid email address';
        }
      }
      
      // Special validation for confirm password
      else if (input.type === 'password' && input.name.toLowerCase().includes('confirm')) {
        const passwordField = registrationFields.find(f => 
          f.input_type === 'password' && 
          !f.field_key?.toLowerCase().includes('confirm')
        );
        if (passwordField) {
          const password = document.querySelector(`[name="${passwordField.field_key || passwordField.name}"]`);
          if (password && value !== password.value) {
            isValid = false;
            errorMessage = 'Passwords do not match';
          }
        }
      }
    }
    
   if (!isValid) {
  errorElement.textContent = errorMessage;
  errorElement.style.display = 'block';   // SHOW
  input.classList.add('error');
  input.classList.remove('valid');
  return false;
} else {
  errorElement.textContent = '';
  errorElement.style.display = 'none';    // HIDE
  input.classList.remove('error');
  input.classList.add('valid');
  return true;
}

  }

  function validateAllFields() {
    const form = document.getElementById('registrationForm');
    if (!form) return false;
    
    let isValid = true;
    const inputs = form.querySelectorAll('input, select');
    
    inputs.forEach(input => {
      if (!validateField(input)) {
        isValid = false;
      }
    });
    
    return isValid;
  }

  function clearFormErrors() {
    const form = document.getElementById('registrationForm');
    if (!form) return;
    
    const errorMessages = form.querySelectorAll('.error-message');
    errorMessages.forEach(el => el.textContent = '');
    
    const inputs = form.querySelectorAll('input, select');
    inputs.forEach(input => {
      input.classList.remove('error', 'valid');
    });
  }

  function showRegistrationMessage(type, content) {
    const messageContainer = document.getElementById('registrationMessage');
    if (!messageContainer) return;
    
    messageContainer.className = `message-container ${type}`;
    messageContainer.innerHTML = `
      <div class="message-header">
        <span>${type === 'success' ? '✅' : '❌'}</span>
        <strong>${type === 'success' ? 'Success' : 'Error'}</strong>
      </div>
      <div class="message-content">${content}</div>
    `;
    messageContainer.style.display = 'block';
  }

  function hideRegistrationMessage() {
    const messageContainer = document.getElementById('registrationMessage');
    if (messageContainer) {
      messageContainer.style.display = 'none';
    }
  }

  function showRegistrationLoading() {
    const registerBtn = document.getElementById('btnRegisterSubmit');
    if (registerBtn) {
      registerBtn.disabled = true;
      registerBtn.classList.add('loading');
      registerBtn.innerHTML = `
        <span class="btn-icon">⏳</span>
        <span class="btn-text">Creating Account...</span>
      `;
    }
  }

  function hideRegistrationLoading() {
    const registerBtn = document.getElementById('btnRegisterSubmit');
    if (registerBtn) {
      registerBtn.disabled = false;
      registerBtn.classList.remove('loading');
      registerBtn.innerHTML = `
        <span class="btn-icon"></span>
        <span class="btn-text">Create Account</span>
        <div class="btn-shine"></div>
      `;
    }
  }

  async function handleRegistrationSubmit(e) {
    e.preventDefault();
    
    // Clear previous errors and messages
    clearFormErrors();
    hideRegistrationMessage();
    
    // Validate all fields
    if (!validateAllFields()) {
      showRegistrationMessage('error', 'Please correct the errors in the form.');
      return;
    }
    
    // Build payload from form fields
    const form = document.getElementById('registrationForm');
    const formData = new FormData(form);
    const payload = {};
    
    // Convert FormData to object
    for (let [key, value] of formData.entries()) {
      // Handle checkbox values
      if (form.querySelector(`[name="${key}"]`).type === 'checkbox') {
        payload[key] = form.querySelector(`[name="${key}"]`).checked;
      } else {
        payload[key] = value;
      }
    }
    
    // Show loading state
    showRegistrationLoading();
    
    try {
      // Call the registration API with POST method
      const result = await apiFetch('/api/pam/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      
      // Success
      showRegistrationMessage('success', 'Registration successful! You can now log in.');
      
      // Close modal after delay and redirect to login
      setTimeout(() => {
        closeRegistrationModal();
        if (window.App && window.App.showView) {
          window.App.showView('view-login');
        } else {
          // Fallback to direct navigation
          document.querySelector('[data-view="view-login"]')?.click();
        }
      }, 2000);
      
    } catch (error) {
      console.error('Registration error:', error);
      
      // Handle API errors
      let errorMessage = 'Registration failed. Please try again.';
      
      // Try to extract error message from various response formats
      if (error.body) {
        try {
          const errorData = typeof error.body === 'string' ? JSON.parse(error.body) : error.body;
          
          if (errorData.message) {
            errorMessage = errorData.message;
          } else if (errorData.error) {
            errorMessage = errorData.error;
          } else if (errorData.errors) {
            // Handle field-specific errors
            Object.keys(errorData.errors).forEach(fieldKey => {
              const errorElement = document.getElementById(`${fieldKey}Error`);
              if (errorElement) {
                errorElement.textContent = Array.isArray(errorData.errors[fieldKey]) 
                  ? errorData.errors[fieldKey].join(', ') 
                  : errorData.errors[fieldKey];
                const input = document.querySelector(`[name="${fieldKey}"]`);
                if (input) input.classList.add('error');
              }
            });
            errorMessage = 'Please correct the errors above.';
          }
        } catch (parseError) {
          // If we can't parse the error body, use the raw text
          if (typeof error.body === 'string') {
            errorMessage = error.body;
          }
        }
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      showRegistrationMessage('error', errorMessage);
      
    } finally {
      // Hide loading state
      hideRegistrationLoading();
    }
  }

  function openRegistrationModal() {
    const modal = document.getElementById('registrationModal');
    if (modal) {
      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
      
      // Load fields from API when modal opens
      loadRegistrationFields();
    }
  }

  function closeRegistrationModal() {
    const modal = document.getElementById('registrationModal');
    if (modal) {
      modal.classList.remove('active');
      document.body.style.overflow = 'auto';
      
      // Clear form
      const form = document.getElementById('registrationForm');
      if (form) {
        form.reset();
        clearFormErrors();
        hideRegistrationMessage();
      }
    }
  }

  // Initialize registration when DOM is loaded
  document.addEventListener('DOMContentLoaded', function() {
    // Check if modal exists, if not create it
    if (!document.getElementById('registrationModal')) {
      createRegistrationModal();
    }
    
    setupRegistrationModal();
  });

  // Create registration modal HTML (only if it doesn't exist)
function createRegistrationModal() {
  const modalHTML = `
    <div id="registrationModal" class="registration-modal">
      <div class="registration-modal-content">
        <div class="registration-modal-header">
          <h2>Create Account</h2>
          <button class="close-modal-btn">&times;</button>
        </div>
        <div class="registration-modal-body">
          <div class="registration-layout">
            <!-- Left Column: Registration Form -->
            <div class="registration-form-container">
              <div id="registrationLoading" style="text-align: center; padding: 2rem; display: none;">
                <div style="font-size: 2rem; margin-bottom: 1rem;">⏳</div>
                <p>Loading registration form...</p>
              </div>
              
              <form id="registrationForm" style="display: none;">
                <div id="dynamicFormContainer"></div>
                
                <div id="registrationMessage" class="message-container" style="display: none;"></div>
                
                <div class="form-actions">
                  <button type="submit" id="btnRegisterSubmit" class="register-btn">
                    <span class="btn-icon"></span>
                    <span class="btn-text">Create Account</span>
                    <div class="btn-shine"></div>
                  </button>
                </div>
                
                <div class="login-prompt">
                  Already have an account? 
                  <a href="#" id="backToLoginFromModal" class="login-link">Log in here</a>
                </div>
              </form>
            </div>
            
            <!-- Right Column: Benefits Section -->
            <div class="benefits-section">
              <div class="benefits-header">
                <h3> Why Join Us?</h3>
                <p style="color: #9ca3af; margin-top: 0.5rem; font-size: 0.9rem;">Discover the advantages of being a member</p>
              </div>
              
              <ul class="benefits-list">
                <li class="benefit-item">
                  <div class="benefit-icon"></div>
                  <div class="benefit-content">
                    <h4>Exclusive Premium Content</h4>
                    <p>Access member-only resources, tutorials, and premium features unavailable to free users.</p>
                  </div>
                </li>
                
                <li class="benefit-item">
                  <div class="benefit-icon"></div>
                  <div class="benefit-content">
                    <h4>Welcome Bonus & Rewards</h4>
                    <p>Get instant access to bonus credits and start earning rewards from day one.</p>
                  </div>
                </li>
                
                <li class="benefit-item">
                  <div class="benefit-icon"></div>
                  <div class="benefit-content">
                    <h4>Priority Support</h4>
                    <p>Get faster response times and dedicated support for all your questions and issues.</p>
                  </div>
                </li>
                
                <li class="benefit-item">
                  <div class="benefit-icon"></div>
                  <div class="benefit-content">
                    <h4>Advanced Analytics</h4>
                    <p>Track your progress with detailed insights and personalized recommendations.</p>
                  </div>
                </li>
                
                <li class="benefit-item">
                  <div class="benefit-icon"></div>
                  <div class="benefit-content">
                    <h4>Community Access</h4>
                    <p>Join our exclusive community forums and network with like-minded individuals.</p>
                  </div>
                </li>
                
                <li class="benefit-item">
                  <div class="benefit-icon"></div>
                  <div class="benefit-content">
                    <h4>Enhanced Security</h4>
                    <p>Enjoy advanced security features and peace of mind with our protection measures.</p>
                  </div>
                </li>
              </ul>
              
              <div class="benefits-stats">
                <div class="stat-item">
                  <span class="stat-number">10K+</span>
                  <span class="stat-label">Active Members</span>
                </div>
                <div class="stat-item">
                  <span class="stat-number">99.8%</span>
                  <span class="stat-label">Satisfaction Rate</span>
                </div>
                <div class="stat-item">
                  <span class="stat-number">24/7</span>
                  <span class="stat-label">Support</span>
                </div>
                <div class="stat-item">
                  <span class="stat-number">50+</span>
                  <span class="stat-label">Countries</span>
                </div>
              </div>
              
              <div class="benefits-testimonial">
                <p class="testimonial-text">
                  "Joining this platform transformed how I work. The community and resources are invaluable!"
                </p>
                <p class="testimonial-author">— Alex Johnson, Premium Member</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  
  document.body.insertAdjacentHTML('beforeend', modalHTML);
}
  // Setup event listeners for registration modal
  function setupRegistrationModal() {
    const modal = document.getElementById('registrationModal');
    if (!modal) return;

    const openButtons = [];
    const btnSignUp = document.getElementById('btnSignUp');
    const linkFromLogin = document.getElementById('openRegisterFromLogin');
    const backToLogin = document.getElementById('backToLoginFromModal');
    const closeBtn = modal.querySelector('.close-modal-btn');
    const registrationForm = document.getElementById('registrationForm');

    if (btnSignUp) openButtons.push(btnSignUp);
    if (linkFromLogin) openButtons.push(linkFromLogin);

    function openModal(e) {
      if (e) e.preventDefault();
      openRegistrationModal();
    }

    function closeModal(e) {
      if (e) e.preventDefault();
      closeRegistrationModal();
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
        if (window.App && window.App.showView) {
          window.App.showView('view-login');
        }
      });
    }

    // Handle form submission
    if (registrationForm) {
      registrationForm.addEventListener('submit', handleRegistrationSubmit);
    }
  }

  // Expose functions globally
  window.RegistrationModule = {
    init: function(state) {
      // Initialize registration module
      console.log('Registration module initialized');
    },
    
    openRegistrationModal,
    closeRegistrationModal,
    loadRegistrationFields
  };
})();