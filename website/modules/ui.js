// modules/ui.js
window.UIModule = (function() {
  function init() {
    setupCopyButtons();
    setupFormAnimations();
  }

  function setupCopyButtons() {
    document.addEventListener('click', async (e) => {
      if (e.target.classList.contains('copy-json-button')) {
        const container = e.target.closest('.response-container');
        if (container) {
          const pre = container.querySelector('pre');
          if (pre) {
            try {
              await navigator.clipboard.writeText(pre.textContent);
              e.target.textContent = '✓ Copied!';
              e.target.classList.add('copied');
              setTimeout(() => {
                e.target.textContent = 'Copy JSON';
                e.target.classList.remove('copied');
              }, 2000);
            } catch (err) {
              console.error('Failed to copy:', err);
              e.target.textContent = 'Copy Failed';
              setTimeout(() => {
                e.target.textContent = 'Copy JSON';
              }, 2000);
            }
          }
        }
      }
    });
  }

  function setupFormAnimations() {
    document.querySelectorAll('button').forEach(button => {
      button.addEventListener('click', function() {
        if (this.id.includes('Load') || this.id.includes('btnLoad')) {
          const originalText = this.innerHTML;
          this.innerHTML = `<span class="loader" style="width: 20px; height: 20px; border: 2px solid rgba(255,255,255,0.3); border-top-color: white; border-radius: 50%; animation: spin 1s linear infinite;"></span> Loading...`;
          setTimeout(() => {
            this.innerHTML = originalText;
          }, 1500);
        }
      });
    });
  }

  function createStructuredResponse(data, resultElementId) {
    const container = document.getElementById(resultElementId);
    if (!container) return;
    
    container.innerHTML = '';
    
    if (data && data.error) {
      const errorDiv = document.createElement('div');
      errorDiv.className = 'error-result';
      errorDiv.textContent = window.pretty(data);
      container.appendChild(errorDiv);
      return;
    }
    
    const responseContainer = document.createElement('div');
    responseContainer.className = 'response-container';
    
    const structuredDiv = document.createElement('div');
    structuredDiv.className = 'structured-response';
    structuredDiv.id = `${resultElementId}-structured`;
    
    const rawJsonDiv = document.createElement('div');
    rawJsonDiv.className = 'raw-json-container';
    rawJsonDiv.id = `${resultElementId}-raw`;
    rawJsonDiv.style.display = 'none';
    
    const rawPre = document.createElement('pre');
    rawPre.textContent = window.pretty(data);
    rawJsonDiv.appendChild(rawPre);
    
    // Create text link for toggling raw JSON
    const toggleLink = document.createElement('button');
    toggleLink.className = 'raw-json-toggle-text';
    toggleLink.textContent = 'View Raw JSON';
    toggleLink.addEventListener('click', () => {
      const isVisible = rawJsonDiv.style.display !== 'none';
      rawJsonDiv.style.display = isVisible ? 'none' : 'block';
      toggleLink.textContent = isVisible ? 'View Raw JSON' : 'Hide Raw JSON';
    });
    
    // Create copy button
    const copyButton = document.createElement('button');
    copyButton.className = 'copy-json-button';
    copyButton.textContent = 'Copy JSON';
    
    // Convert data to structured fields
    renderStructuredFields(data, structuredDiv);
    
    responseContainer.appendChild(structuredDiv);
    responseContainer.appendChild(copyButton);
    responseContainer.appendChild(toggleLink);
    responseContainer.appendChild(rawJsonDiv);
    container.appendChild(responseContainer);
  }

  function renderStructuredFields(data, container, depth = 0) {
    if (!data || typeof data !== 'object') {
      const fieldGroup = document.createElement('div');
      fieldGroup.className = 'field-group';
      fieldGroup.innerHTML = `
        <div class="field-label">value</div>
        <div class="field-value">${formatValue(data)}</div>
      `;
      container.appendChild(fieldGroup);
      return;
    }
    
    Object.entries(data).forEach(([key, value]) => {
      const fieldGroup = document.createElement('div');
      fieldGroup.className = 'field-group';
      
      const label = document.createElement('div');
      label.className = 'field-label';
      label.textContent = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
      
      const valueDiv = document.createElement('div');
      valueDiv.className = 'field-value';
      
      if (Array.isArray(value)) {
        if (value.length === 0) {
          valueDiv.textContent = 'Empty array';
        } else if (typeof value[0] === 'object') {
          const toggleBtn = document.createElement('button');
          toggleBtn.className = 'secondary small';
          toggleBtn.textContent = `Show ${value.length} items`;
          toggleBtn.style.marginTop = '0.5rem';
          
          const arrayContainer = document.createElement('div');
          arrayContainer.className = 'array-container';
          arrayContainer.style.display = 'none';
          
          value.forEach((item, index) => {
            const itemDiv = document.createElement('div');
            itemDiv.style.marginBottom = '0.5rem';
            itemDiv.innerHTML = `<strong>Item ${index + 1}:</strong>`;
            
            if (typeof item === 'object') {
              const nestedDiv = document.createElement('div');
              renderStructuredFields(item, nestedDiv, depth + 1);
              itemDiv.appendChild(nestedDiv);
            } else {
              const valDiv = document.createElement('div');
              valDiv.textContent = `${formatValue(item)}`;
              valDiv.style.marginLeft = '1rem';
              itemDiv.appendChild(valDiv);
            }
            arrayContainer.appendChild(itemDiv);
          });
          
          toggleBtn.addEventListener('click', () => {
            if (arrayContainer.style.display === 'none') {
              arrayContainer.style.display = 'block';
              toggleBtn.textContent = `Hide ${value.length} items`;
            } else {
              arrayContainer.style.display = 'none';
              toggleBtn.textContent = `Show ${value.length} items`;
            }
          });
          
          valueDiv.textContent = `Array (${value.length} items)`;
          valueDiv.appendChild(toggleBtn);
          valueDiv.appendChild(arrayContainer);
        } else {
          const simpleArrayDiv = document.createElement('div');
          value.forEach((item, index) => {
            const itemDiv = document.createElement('div');
            itemDiv.textContent = `${index + 1}. ${formatValue(item)}`;
            simpleArrayDiv.appendChild(itemDiv);
          });
          valueDiv.appendChild(simpleArrayDiv);
        }
      } else if (value && typeof value === 'object') {
        const toggleBtn = document.createElement('button');
        toggleBtn.className = 'secondary small';
        toggleBtn.textContent = 'Show nested fields';
        toggleBtn.style.marginTop = '0.5rem';
        
        const nestedDiv = document.createElement('div');
        nestedDiv.className = 'nested-fields';
        nestedDiv.style.display = 'none';
        
        renderStructuredFields(value, nestedDiv, depth + 1);
        
        toggleBtn.addEventListener('click', () => {
          if (nestedDiv.style.display === 'none') {
            nestedDiv.style.display = 'block';
            toggleBtn.textContent = 'Hide nested fields';
          } else {
            nestedDiv.style.display = 'none';
            toggleBtn.textContent = 'Show nested fields';
          }
        });
        
        valueDiv.textContent = 'Object';
        valueDiv.appendChild(toggleBtn);
        valueDiv.appendChild(nestedDiv);
      } else {
        valueDiv.textContent = formatValue(value);
      }
      
      fieldGroup.appendChild(label);
      fieldGroup.appendChild(valueDiv);
      container.appendChild(fieldGroup);
    });
  }

  function formatValue(value) {
    if (value === null) return 'null';
    if (value === undefined) return 'undefined';
    if (typeof value === 'boolean') return value ? '✓ true' : '✗ false';
    if (typeof value === 'number') {
      if (value >= 100 && value % 1 === 0) {
        return `$${(value / 100).toFixed(2)} (${value} cents)`;
      }
      if (value % 1 !== 0) {
        return value.toFixed(2);
      }
      return value.toLocaleString();
    }
    if (typeof value === 'string') {
      if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/.test(value)) {
        try {
          const date = new Date(value);
          return date.toLocaleString();
        } catch (e) {
          return value;
        }
      }
      if (value.trim() === '') return '(empty string)';
      if (value.startsWith('http://') || value.startsWith('https://')) {
        return `<a href="${value}" target="_blank">${value}</a>`;
      }
      return value;
    }
    return String(value);
  }

  return {
    init,
    createStructuredResponse,
    renderStructuredFields,
    formatValue
  };
})();