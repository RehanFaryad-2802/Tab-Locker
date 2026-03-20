document.addEventListener('DOMContentLoaded', function() {
  // Get current domain from URL parameters
  const urlParams = new URLSearchParams(window.location.search);
  const domain = urlParams.get('domain');
  
  if (domain) {
    document.getElementById('domain-name').textContent = domain;
  }
  
  // Load theme
  chrome.storage.local.get(['selectedTheme'], (result) => {
    const theme = result.selectedTheme || 'theme1';
    document.getElementById('theme-style').href = `styles/${theme}.css`;
  });
  
  // Unlock button event
  document.getElementById('unlock-btn').addEventListener('click', attemptUnlock);
  
  // Enter key event for password input
  document.getElementById('password-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') attemptUnlock();
  });
  
  // Forgot password event
  document.getElementById('forgot-password').addEventListener('click', showSecurityQuestions);
  
  function attemptUnlock() {
    const passwordInput = document.getElementById('password-input');
    const password = passwordInput.value;
    const errorMessage = document.getElementById('error-message');
    
    chrome.storage.local.get(['domainPasswords', 'globalPassword'], (result) => {
      const domainPasswords = result.domainPasswords || {};
      const globalPassword = result.globalPassword || 'HAMIZUSE</2802>';
      
      // Check domain password or global password
      if (password === domainPasswords[domain] || password === globalPassword) {
        // Mark domain as unlocked
        chrome.storage.local.get(['unlockedDomains'], (result) => {
          const unlockedDomains = result.unlockedDomains || {};
          unlockedDomains[domain] = true;
          chrome.storage.local.set({unlockedDomains}, () => {
            // Close this tab and refresh the original tab
            chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
              chrome.tabs.remove(tabs[0].id);
            });
          });
        });
      } else {
        errorMessage.textContent = 'Incorrect password. Please try again.';
        passwordInput.value = '';
        passwordInput.focus();
      }
    });
  }
  
  function showSecurityQuestions() {
    chrome.storage.local.get(['securityQuestions'], (result) => {
      const securityQuestions = result.securityQuestions || {};
      
      // Create modal for security questions
      const modal = document.createElement('div');
      modal.className = 'modal-overlay';
      modal.innerHTML = `
        <div class="modal-content">
          <h3>Security Questions</h3>
          <p>Answer at least one question correctly to unlock</p>
          <div class="questions-container">
            ${Object.keys(securityQuestions).map((question, index) => `
              <div class="question-item">
                <label>${question}</label>
                <input type="text" class="answer-input" data-question="${question}" placeholder="Your answer">
              </div>
            `).join('')}
          </div>
          <div class="modal-actions">
            <button id="submit-answers">Submit Answers</button>
            <button id="cancel-questions">Cancel</button>
          </div>
          <p id="questions-error"></p>
        </div>
      `;
      
      document.body.appendChild(modal);
      
      // Add event listeners
      document.getElementById('submit-answers').addEventListener('click', validateAnswers);
      document.getElementById('cancel-questions').addEventListener('click', () => {
        document.body.removeChild(modal);
      });
    });
  }
  
  function validateAnswers() {
    const answerInputs = document.querySelectorAll('.answer-input');
    const errorElement = document.getElementById('questions-error');
    const domain = new URLSearchParams(window.location.search).get('domain');
    
    chrome.storage.local.get(['securityQuestions'], (result) => {
      const securityQuestions = result.securityQuestions || {};
      let correctAnswerFound = false;
      
      answerInputs.forEach(input => {
        const question = input.getAttribute('data-question');
        const userAnswer = input.value.trim().toLowerCase();
        const correctAnswer = securityQuestions[question].toLowerCase();
        
        if (userAnswer && userAnswer === correctAnswer) {
          correctAnswerFound = true;
        }
      });
      
      if (correctAnswerFound) {
        // Mark domain as unlocked
        chrome.storage.local.get(['unlockedDomains'], (result) => {
          const unlockedDomains = result.unlockedDomains || {};
          unlockedDomains[domain] = true;
          chrome.storage.local.set({unlockedDomains}, () => {
            // Close this tab
            chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
              chrome.tabs.remove(tabs[0].id);
            });
          });
        });
      } else {
        errorElement.textContent = 'No correct answers provided. Please try again.';
      }
    });
  }
});