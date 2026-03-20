document.addEventListener('DOMContentLoaded', function() {
  // Load current theme
  chrome.storage.local.get(['selectedTheme'], (result) => {
    const theme = result.selectedTheme || 'theme1';
    document.getElementById('theme-style').href = `styles/${theme}.css`;
    highlightSelectedTheme(theme);
  });
  
  // Tab functionality - Add event listeners to tab buttons
  document.querySelectorAll('.tablinks').forEach(button => {
    button.addEventListener('click', function() {
      const tabName = this.getAttribute('data-tab');
      openTab(tabName);
    });
  });
  
  // Password toggle functionality
  document.getElementById('toggle-password').addEventListener('click', function() {
    togglePasswordVisibility('password-input', this);
  });
  
  document.getElementById('toggle-global-password').addEventListener('click', function() {
    togglePasswordVisibility('global-password-input', this);
  });
  
  document.getElementById('toggle-edit-password').addEventListener('click', function() {
    togglePasswordVisibility('edit-password-input', this);
  });
  
  function togglePasswordVisibility(inputId, button) {
    const input = document.getElementById(inputId);
    if (input.type === 'password') {
      input.type = 'text';
      button.textContent = '🙈';
    } else {
      input.type = 'password';
      button.textContent = '👁️';
    }
  }
  
  function openTab(tabName) {
    const tabcontent = document.getElementsByClassName("tabcontent");
    for (let i = 0; i < tabcontent.length; i++) {
      tabcontent[i].style.display = "none";
    }
    
    const tablinks = document.getElementsByClassName("tablinks");
    for (let i = 0; i < tablinks.length; i++) {
      tablinks[i].className = tablinks[i].className.replace(" active", "");
    }
    
    document.getElementById(tabName).style.display = "block";
    
    // Find and activate the clicked tab button
    document.querySelectorAll('.tablinks').forEach(button => {
      if (button.getAttribute('data-tab') === tabName) {
        button.className += " active";
      }
    });
  }
  
  // Domain management
  document.getElementById('add-domain-btn').addEventListener('click', addDomain);
  document.getElementById('domain-search').addEventListener('input', filterDomains);
  
  // Security questions
  initializeSecurityQuestions();
  document.getElementById('save-questions-btn').addEventListener('click', saveSecurityQuestions);
  
  // Global password
  document.getElementById('save-global-password-btn').addEventListener('click', saveGlobalPassword);
  
  // Theme selection
  document.querySelectorAll('.theme-option').forEach(option => {
    option.addEventListener('click', function() {
      const theme = this.getAttribute('data-theme');
      selectTheme(theme);
    });
  });
  
  // Edit modal functionality
  document.getElementById('cancel-edit-btn').addEventListener('click', closeEditModal);
  document.getElementById('save-edit-btn').addEventListener('click', saveEditedDomain);
  
  // Load domains on startup
  loadDomains();
  
  function addDomain() {
    const domainInput = document.getElementById('domain-input');
    const passwordInput = document.getElementById('password-input');
    
    const domain = domainInput.value.trim();
    const password = passwordInput.value;
    
    if (!domain || !password) {
      alert('Please enter both domain and password');
      return;
    }
    
    // Normalize domain (remove protocol and path)
    let normalizedDomain = domain;
    try {
      const url = new URL(domain.includes('://') ? domain : 'https://' + domain);
      normalizedDomain = url.hostname;
    } catch (e) {
      // If it's not a valid URL, use as is
    }
    
    chrome.storage.local.get(['domainPasswords'], (result) => {
      const domainPasswords = result.domainPasswords || {};
      domainPasswords[normalizedDomain] = password;
      
      chrome.storage.local.set({domainPasswords}, () => {
        domainInput.value = '';
        passwordInput.value = '';
        passwordInput.type = 'password';
        document.getElementById('toggle-password').textContent = '👁️';
        loadDomains();
      });
    });
  }
  
  function loadDomains() {
    chrome.storage.local.get(['domainPasswords'], (result) => {
      const domainPasswords = result.domainPasswords || {};
      const tableBody = document.getElementById('domains-table-body');
      
      if (Object.keys(domainPasswords).length === 0) {
        tableBody.innerHTML = '<tr><td colspan="3" style="text-align: center;">No domains protected yet.</td></tr>';
        return;
      }
      
      tableBody.innerHTML = '';
      
      Object.keys(domainPasswords).forEach(domain => {
        const row = document.createElement('tr');
        row.innerHTML = `
          <td>${domain}</td>
          <td class="password-cell">
            <span class="password-text" data-password="${domainPasswords[domain]}">••••••••</span>
            <button class="eye-toggle" onclick="toggleSavedPassword(this)">👁️</button>
          </td>
          <td class="action-buttons">
            <button class="edit-btn" data-domain="${domain}">Edit</button>
            <button class="delete-btn" data-domain="${domain}">Delete</button>
          </td>
        `;
        tableBody.appendChild(row);
      });
      
      // Add event listeners to action buttons
      document.querySelectorAll('.edit-btn').forEach(button => {
        button.addEventListener('click', function() {
          const domain = this.getAttribute('data-domain');
          openEditModal(domain);
        });
      });
      
      document.querySelectorAll('.delete-btn').forEach(button => {
        button.addEventListener('click', function() {
          const domain = this.getAttribute('data-domain');
          deleteDomain(domain);
        });
      });
    });
  }
  
  function openEditModal(domain) {
    chrome.storage.local.get(['domainPasswords'], (result) => {
      const domainPasswords = result.domainPasswords || {};
      const currentPassword = domainPasswords[domain] || '';
      
      document.getElementById('edit-domain-input').value = domain;
      document.getElementById('edit-password-input').value = currentPassword;
      document.getElementById('edit-password-input').type = 'password';
      document.getElementById('toggle-edit-password').textContent = '👁️';
      document.getElementById('edit-modal').style.display = 'flex';
    });
  }
  
  function closeEditModal() {
    document.getElementById('edit-modal').style.display = 'none';
  }
  
  function saveEditedDomain() {
    const domain = document.getElementById('edit-domain-input').value;
    const newPassword = document.getElementById('edit-password-input').value;
    
    if (!newPassword) {
      alert('Please enter a new password');
      return;
    }
    
    chrome.storage.local.get(['domainPasswords'], (result) => {
      const domainPasswords = result.domainPasswords || {};
      domainPasswords[domain] = newPassword;
      
      chrome.storage.local.set({domainPasswords}, () => {
        closeEditModal();
        loadDomains();
        alert('Password updated successfully!');
      });
    });
  }
  
  function deleteDomain(domain) {
    if (confirm(`Are you sure you want to remove password protection for ${domain}?`)) {
      chrome.storage.local.get(['domainPasswords'], (result) => {
        const domainPasswords = result.domainPasswords || {};
        delete domainPasswords[domain];
        
        chrome.storage.local.set({domainPasswords}, () => {
          loadDomains();
        });
      });
    }
  }
  
  function filterDomains() {
    const searchTerm = document.getElementById('domain-search').value.toLowerCase();
    const tableRows = document.querySelectorAll('#domains-table-body tr');
    
    tableRows.forEach(row => {
      const domain = row.cells[0].textContent.toLowerCase();
      if (domain.includes(searchTerm)) {
        row.style.display = '';
      } else {
        row.style.display = 'none';
      }
    });
  }
  
  function initializeSecurityQuestions() {
    const questionsContainer = document.getElementById('security-questions-container');
    const questions = [
      "What is your mother's maiden name?",
      "What was the name of your first pet?",
      "What city were you born in?",
      "What is your favorite book?",
      "What was your childhood nickname?"
    ];
    
    questionsContainer.innerHTML = '';
    
    questions.forEach(question => {
      const questionItem = document.createElement('div');
      questionItem.className = 'form-group';
      questionItem.innerHTML = `
        <label>${question}</label>
        <input type="text" class="security-answer" data-question="${question}" placeholder="Your answer">
      `;
      questionsContainer.appendChild(questionItem);
    });
    
    // Load existing answers
    chrome.storage.local.get(['securityQuestions'], (result) => {
      const securityQuestions = result.securityQuestions || {};
      
      Object.keys(securityQuestions).forEach(question => {
        const input = document.querySelector(`.security-answer[data-question="${question}"]`);
        if (input) {
          input.value = securityQuestions[question];
        }
      });
    });
  }
  
  function saveSecurityQuestions() {
    const answerInputs = document.querySelectorAll('.security-answer');
    const securityQuestions = {};
    
    answerInputs.forEach(input => {
      const question = input.getAttribute('data-question');
      const answer = input.value.trim();
      
      if (answer) {
        securityQuestions[question] = answer;
      }
    });
    
    chrome.storage.local.set({securityQuestions}, () => {
      alert('Security questions saved successfully!');
    });
  }
  
  function saveGlobalPassword() {
    const globalPasswordInput = document.getElementById('global-password-input');
    const globalPassword = globalPasswordInput.value;
    
    if (!globalPassword) {
      alert('Please enter a global password');
      return;
    }
    
    chrome.storage.local.set({globalPassword}, () => {
      globalPasswordInput.value = '';
      globalPasswordInput.type = 'password';
      document.getElementById('toggle-global-password').textContent = '👁️';
      alert('Global password saved successfully!');
    });
  }
  
  function selectTheme(theme) {
    document.getElementById('theme-style').href = `styles/${theme}.css`;
    chrome.storage.local.set({selectedTheme: theme});
    highlightSelectedTheme(theme);
  }
  
  function highlightSelectedTheme(theme) {
    document.querySelectorAll('.theme-option').forEach(option => {
      option.classList.remove('selected');
    });
    
    document.querySelector(`.theme-option[data-theme="${theme}"]`).classList.add('selected');
  }
});

// Global function for toggling saved password visibility
function toggleSavedPassword(button) {
  const passwordCell = button.parentElement;
  const passwordText = passwordCell.querySelector('.password-text');
  const actualPassword = passwordText.getAttribute('data-password');
  
  if (passwordText.textContent === '••••••••') {
    passwordText.textContent = actualPassword;
    button.textContent = '🙈';
  } else {
    passwordText.textContent = '••••••••';
    button.textContent = '👁️';
  }
}