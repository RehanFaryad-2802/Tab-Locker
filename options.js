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
        loadDomains();
      });
    });
  }
  
  function loadDomains() {
    chrome.storage.local.get(['domainPasswords'], (result) => {
      const domainPasswords = result.domainPasswords || {};
      const domainsContainer = document.getElementById('domains-container');
      
      if (Object.keys(domainPasswords).length === 0) {
        domainsContainer.innerHTML = '<p>No domains protected yet.</p>';
        return;
      }
      
      domainsContainer.innerHTML = '';
      
      Object.keys(domainPasswords).forEach(domain => {
        const domainItem = document.createElement('div');
        domainItem.className = 'domain-item';
        domainItem.innerHTML = `
          <span>${domain}</span>
          <button class="delete-btn" data-domain="${domain}">Delete</button>
        `;
        domainsContainer.appendChild(domainItem);
      });
      
      // Add event listeners to delete buttons
      document.querySelectorAll('.delete-btn').forEach(button => {
        button.addEventListener('click', function() {
          const domain = this.getAttribute('data-domain');
          deleteDomain(domain);
        });
      });
    });
  }
  
  function deleteDomain(domain) {
    chrome.storage.local.get(['domainPasswords'], (result) => {
      const domainPasswords = result.domainPasswords || {};
      delete domainPasswords[domain];
      
      chrome.storage.local.set({domainPasswords}, () => {
        loadDomains();
      });
    });
  }
  
  function filterDomains() {
    const searchTerm = document.getElementById('domain-search').value.toLowerCase();
    const domainItems = document.querySelectorAll('.domain-item');
    
    domainItems.forEach(item => {
      const domain = item.querySelector('span').textContent.toLowerCase();
      if (domain.includes(searchTerm)) {
        item.style.display = 'flex';
      } else {
        item.style.display = 'none';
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