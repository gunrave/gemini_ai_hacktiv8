document.addEventListener('DOMContentLoaded', () => {
  const chatForm = document.getElementById('chat-form');
  const userInput = document.getElementById('user-input');
  const sendBtn = document.getElementById('send-btn');
  const chatBox = document.getElementById('chat-box');
  const sidebar = document.getElementById('sidebar');
  const sidebarOverlay = document.getElementById('sidebar-overlay');
  const sidebarToggle = document.getElementById('sidebar-toggle');
  const closeSidebarBtn = document.getElementById('close-sidebar');
  const themeToggle = document.getElementById('theme-toggle');
  const newChatBtn = document.getElementById('new-chat-btn');
  const historyList = document.getElementById('history-list');

  // State to hold conversation history
  let sessions = JSON.parse(localStorage.getItem('chat_sessions')) || [];
  let currentSessionId = null;
  let conversationHistory = [
    {
      role: 'model',
      text: "Hello there! Take a deep breath and grab a warm drink. I'm here to help you navigate the world of **Laravel**, **Filament**, and **MySQL**. Whatever you're working on, we'll figure it out together step-by-step. What would you like to build or troubleshoot today?"
    }
  ];
  const initialGreeting = conversationHistory[0];

  // Configure marked with a custom renderer to match the code block style
  const renderer = new marked.Renderer();
  renderer.code = ({ text, lang }) => {
    const validLanguage = lang || 'code';
    const code = text.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `
      <div class="my-4 rounded-lg overflow-hidden border border-slate-700 shadow-sm">
        <div class="bg-slate-800 text-slate-300 px-4 py-1.5 text-xs font-mono flex justify-between items-center">
          <span class="flex items-center gap-2">
            <i data-lucide="terminal" class="w-3 h-3"></i> ${validLanguage}
          </span>
        </div>
        <pre class="p-4 bg-slate-900 dark:bg-black whitespace-pre-wrap break-words text-sm text-slate-50 font-mono leading-relaxed"><code>${code}</code></pre>
      </div>`;
  };

  marked.use({
    breaks: true,
    gfm: true,
    renderer
  });

  // --- Theme Logic ---
  function initTheme() {
    if (localStorage.getItem('theme') === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }

  themeToggle.addEventListener('click', () => {
    document.documentElement.classList.toggle('dark');
    if (document.documentElement.classList.contains('dark')) {
      localStorage.setItem('theme', 'dark');
    } else {
      localStorage.setItem('theme', 'light');
    }
  });

  // --- Sidebar Logic ---
  function toggleSidebar() {
    const isClosed = sidebar.classList.contains('-translate-x-full');
    if (isClosed) {
      sidebar.classList.remove('-translate-x-full');
      sidebarOverlay.classList.remove('hidden');
      setTimeout(() => sidebarOverlay.classList.remove('opacity-0'), 10);
    } else {
      sidebar.classList.add('-translate-x-full');
      sidebarOverlay.classList.add('opacity-0');
      setTimeout(() => sidebarOverlay.classList.add('hidden'), 300);
    }
  }

  sidebarToggle.addEventListener('click', toggleSidebar);
  closeSidebarBtn.addEventListener('click', toggleSidebar);
  sidebarOverlay.addEventListener('click', toggleSidebar);

  // --- History Logic ---
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  function saveSession() {
    if (!currentSessionId) {
      currentSessionId = generateId();
      const title = conversationHistory.find(m => m.role === 'user')?.text.slice(0, 30) + '...' || 'New Chat';
      sessions.unshift({ id: currentSessionId, title, messages: conversationHistory, timestamp: Date.now() });
    } else {
      const sessionIndex = sessions.findIndex(s => s.id === currentSessionId);
      if (sessionIndex > -1) {
        sessions[sessionIndex].messages = conversationHistory;
        sessions[sessionIndex].timestamp = Date.now();
        // Move to top
        const session = sessions.splice(sessionIndex, 1)[0];
        sessions.unshift(session);
      }
    }
    localStorage.setItem('chat_sessions', JSON.stringify(sessions));
    renderHistoryList();
  }

  function loadSession(id) {
    const session = sessions.find(s => s.id === id);
    if (session) {
      currentSessionId = session.id;
      conversationHistory = session.messages;
      renderMessages();
      // On mobile, close sidebar after selection
      if (window.innerWidth < 768) toggleSidebar();
    }
  }

  function startNewChat() {
    currentSessionId = null;
    conversationHistory = [initialGreeting];
    renderMessages();
    if (window.innerWidth < 768) toggleSidebar();
  }

  function renderHistoryList() {
    historyList.innerHTML = '';
    sessions.forEach(session => {
      const btn = document.createElement('button');
      btn.className = "w-full text-left px-4 py-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-sm truncate transition-colors";
      btn.textContent = session.title;
      btn.onclick = () => loadSession(session.id);
      historyList.appendChild(btn);
    });
  }

  newChatBtn.addEventListener('click', startNewChat);

  // Initialize UI
  initTheme();
  renderHistoryList();
  renderMessages();
  lucide.createIcons();

  // Auto-resize textarea and toggle button state
  userInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = (this.scrollHeight) + 'px';
    
    // Enable/disable button based on input
    if (this.value.trim()) {
      sendBtn.classList.remove('bg-slate-200', 'text-slate-400', 'cursor-not-allowed');
      sendBtn.classList.add('bg-teal-600', 'text-white', 'hover:bg-teal-700', 'shadow-md');
      sendBtn.disabled = false;
    } else {
      sendBtn.classList.add('bg-slate-200', 'text-slate-400', 'cursor-not-allowed');
      sendBtn.classList.remove('bg-teal-600', 'text-white', 'hover:bg-teal-700', 'shadow-md');
      sendBtn.disabled = true;
    }
  });

  // Handle Enter key to submit (Shift+Enter for new line)
  userInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (userInput.value.trim()) {
        chatForm.dispatchEvent(new Event('submit'));
      }
    }
  });

  chatForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    const text = userInput.value.trim();
    if (!text) return;

    // Add user message to history
    conversationHistory.push({ role: 'user', text: text });
    saveSession(); // Save immediately
    
    // Clear input and reset UI
    userInput.value = '';
    userInput.style.height = 'auto';
    sendBtn.classList.add('bg-slate-200', 'text-slate-400', 'cursor-not-allowed');
    sendBtn.classList.remove('bg-teal-600', 'text-white', 'hover:bg-teal-700', 'shadow-md');
    sendBtn.disabled = true;

    // Render messages with loading state
    renderMessages(true);

    try {
      const response = await fetchWithRetry('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          conversation: conversationHistory
        })
      });

      const data = await response.json();

      if (data.result) {
        conversationHistory.push({ role: 'model', text: data.result });
        saveSession(); // Save after response
      } else {
        throw new Error('No response received');
      }
    } catch (error) {
      console.error('Error:', error);
      conversationHistory.push({ role: 'model', text: "**Oops!** I'm having a little trouble connecting right now. Let's take a quick pause and try sending that again." });
    } finally {
      renderMessages(false);
    }
  });

  function renderMessages(isLoading = false) {
    chatBox.innerHTML = '';
    
    conversationHistory.forEach(msg => {
      const isUser = msg.role === 'user';
      const wrapper = document.createElement('div');
      wrapper.className = `flex w-full ${isUser ? 'justify-end' : 'justify-start'}`;
      
      const inner = document.createElement('div');
      inner.className = `flex max-w-[85%] sm:max-w-[75%] gap-4 ${isUser ? 'flex-row-reverse' : 'flex-row'}`;
      
      // Avatar
      const avatar = document.createElement('div');
      avatar.className = "flex-shrink-0 mt-1";
      avatar.innerHTML = isUser 
        ? `<div class="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 shadow-sm"><i data-lucide="user" class="w-4 h-4"></i></div>`
        : `<div class="w-8 h-8 rounded-full bg-teal-600 flex items-center justify-center text-white shadow-md ring-4 ring-teal-50"><i data-lucide="coffee" class="w-4 h-4"></i></div>`;
      
      // Bubble
      const bubble = document.createElement('div');
      bubble.className = `px-5 py-4 rounded-2xl shadow-sm ${isUser ? 'bg-indigo-600 text-white rounded-tr-sm' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-tl-sm'}`;
      
      if (isUser) {
        bubble.textContent = msg.text;
        bubble.className += " whitespace-pre-wrap leading-relaxed";
      } else {
        bubble.className += " prose prose-sm sm:prose-base max-w-none text-slate-700 dark:text-slate-300 dark:prose-invert";
        bubble.innerHTML = DOMPurify.sanitize(marked.parse(msg.text));
      }

      inner.appendChild(avatar);
      inner.appendChild(bubble);
      wrapper.appendChild(inner);
      chatBox.appendChild(wrapper);
    });

    if (isLoading) {
      const loadingWrapper = document.createElement('div');
      loadingWrapper.className = "flex w-full justify-start";
      loadingWrapper.innerHTML = `
        <div class="flex max-w-[85%] gap-4 flex-row">
          <div class="flex-shrink-0 mt-1">
            <div class="w-8 h-8 rounded-full bg-teal-600 flex items-center justify-center text-white shadow-md ring-4 ring-teal-50">
              <i data-lucide="coffee" class="w-4 h-4"></i>
            </div>
          </div>
          <div class="px-5 py-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 rounded-tl-sm flex items-center gap-3">
            <i data-lucide="loader-2" class="w-4.5 h-4.5 animate-spin text-teal-600"></i>
            <span class="text-sm font-medium animate-pulse">Reading and thinking...</span>
          </div>
        </div>`;
      chatBox.appendChild(loadingWrapper);
    }

    lucide.createIcons();
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  async function fetchWithRetry(url, options, retries = 3) {
    const delays = [1000, 2000, 4000];
    for (let i = 0; i < retries; i++) {
      try {
        const response = await fetch(url, options);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return response;
      } catch (error) {
        if (i === retries - 1) throw error;
        await new Promise(res => setTimeout(res, delays[i]));
      }
    }
  }
});
