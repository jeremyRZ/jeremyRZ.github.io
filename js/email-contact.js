/* Hide the address from simple HTML and text crawlers until a visitor requests it.
   This is obfuscation, not a security boundary; determined automated clients
   can still execute or inspect the code. No network or tracking is required. */
(function () {
  'use strict';
  const address = () => String.fromCharCode(...[111,109,46,117,100,101,46,116,115,117,109,64,105,117,114,111,97,104,122].reverse());
  document.querySelectorAll('[data-email-reveal]').forEach(button => {
    button.addEventListener('click', () => {
      const email = address();
      const details = document.createElement('span');
      details.className = 'email-contact-details';
      const link = document.createElement('a');
      link.href = ['mail', 'to:'].join('') + email;
      link.textContent = email;
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'email-copy';
      copy.textContent = 'Copy';
      copy.setAttribute('aria-label', 'Copy email address');
      const feedback = document.createElement('span');
      feedback.setAttribute('role', 'status');
      feedback.className = 'email-copy-status';
      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(email);
          feedback.textContent = 'Copied';
        } catch {
          const range = document.createRange();
          range.selectNodeContents(link);
          const selection = window.getSelection();
          if (selection) { selection.removeAllRanges(); selection.addRange(range); }
          feedback.textContent = 'Selected. Copy manually.';
        }
      });
      details.append(link, copy, feedback);
      button.replaceWith(details);
      link.focus({preventScroll: true});
    }, { once: true });
  });
})();
