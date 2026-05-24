// ================= AI接口配置 =================
const API_CONFIG = {
    key: 'sk-893b4fd84a324a8da18f8692a51ef307',
    url: 'https://api.deepseek.com/chat/completions'
};

// ================= DOM元素 =================
const authModal = document.getElementById('auth-modal');
const authForm = document.getElementById('auth-form');
const authTitle = document.getElementById('auth-title');
const switchModeBtn = document.getElementById('switch-mode');
const switchText = document.getElementById('switch-text');
const logoutBtn = document.getElementById('logout-btn');

const chatMessages = document.getElementById('chat-messages');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');

// 状态变量
let isLoginMode = true;
let currentUser = null;

// 初始化：检查登录状态
document.addEventListener('DOMContentLoaded', () => {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        authModal.classList.remove('active');
    }
});

// 切换登录/注册模式
switchModeBtn.addEventListener('click', (e) => {
    e.preventDefault();
    isLoginMode = !isLoginMode;
    if (isLoginMode) {
        authTitle.textContent = '登录';
        switchText.textContent = '还没有账号？';
        switchModeBtn.textContent = '去注册';
    } else {
        authTitle.textContent = '注册';
        switchText.textContent = '已有账号？';
        switchModeBtn.textContent = '去登录';
    }
});

// 表单提交：对接后端
authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();

    if (!username || !password) return alert('请输入用户名和密码');

    const action = isLoginMode ? 'login' : 'register';

    try {
        const response = await fetch('/api', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action, username, password })
        });

        const data = await response.json();

        if (response.ok) {
            if (isLoginMode) {
                // 登录成功
                currentUser = { username };
                localStorage.setItem('currentUser', JSON.stringify(currentUser));
                authModal.classList.remove('active');
                addMessage('ai', `欢迎回来，${username}！深度思考模式已就绪。`);
            } else {
                // 注册成功
                alert('注册成功，请登录');
                switchModeBtn.click();
            }
        } else {
            alert(data.error || '操作失败');
        }
    } catch (error) {
        console.error(error);
        alert('网络请求失败，请检查部署状态');
    }
});

// 退出登录
logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('currentUser');
    currentUser = null;
    authModal.classList.add('active');
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
    chatMessages.innerHTML = '';
});

// ================= 聊天功能逻辑 =================
userInput.addEventListener('input', () => {
    userInput.style.height = 'auto';
    userInput.style.height = Math.min(userInput.scrollHeight, 120) + 'px';
    sendBtn.disabled = userInput.value.trim().length === 0;
});

sendBtn.addEventListener('click', sendMessage);
userInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

async function sendMessage() {
    const text = userInput.value.trim();
    if (!text) return;

    addMessage('user', text);
    userInput.value = '';
    sendBtn.disabled = true;

    const thinkingId = showTypingIndicator();

    try {
        // 调用真实DeepSeek API
        const response = await fetch(API_CONFIG.url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_CONFIG.key}`
            },
            body: JSON.stringify({
                model: 'deepseek-chat',
                messages: [{ role: 'user', content: text }],
                stream: false
            })
        });

        removeTypingIndicator(thinkingId);

        if (!response.ok) throw new Error('API请求失败');

        const data = await response.json();
        const responseText = data.choices[0].message.content;
        streamMessage(responseText);

    } catch (error) {
        console.error(error);
        removeTypingIndicator(thinkingId);
        addMessage('ai', '抱歉，连接DeepSeek模型时出现错误。');
    }
}

// 添加消息到界面
function addMessage(sender, text) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${sender}`;
    const avatarDiv = document.createElement('div');
    avatarDiv.className = 'avatar';
    avatarDiv.innerHTML = sender === 'user' ? '<i class="fas fa-user"></i>' : '<i class="fas fa-robot"></i>';
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.textContent = text;
    msgDiv.appendChild(avatarDiv);
    msgDiv.appendChild(contentDiv);
    chatMessages.appendChild(msgDiv);
    scrollToBottom();
}

// 打字机效果
function streamMessage(text) {
    const msgDiv = document.createElement('div');
    msgDiv.className = 'message ai';
    const avatarDiv = document.createElement('div');
    avatarDiv.className = 'avatar';
    avatarDiv.innerHTML = '<i class="fas fa-robot"></i>';
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    msgDiv.appendChild(avatarDiv);
    msgDiv.appendChild(contentDiv);
    chatMessages.appendChild(msgDiv);

    let i = 0;
    const timer = setInterval(() => {
        contentDiv.textContent += text.charAt(i);
        scrollToBottom();
        i++;
        if (i >= text.length) clearInterval(timer);
    }, 20);
}

// 显示正在输入指示器
function showTypingIndicator() {
    const id = 'typing-' + Date.now();
    const msgDiv = document.createElement('div');
    msgDiv.className = 'message ai';
    msgDiv.id = id;
    const avatarDiv = document.createElement('div');
    avatarDiv.className = 'avatar';
    avatarDiv.innerHTML = '<i class="fas fa-robot"></i>';
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.innerHTML = `
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
    `;
    msgDiv.appendChild(avatarDiv);
    msgDiv.appendChild(contentDiv);
    chatMessages.appendChild(msgDiv);
    scrollToBottom();
    return id;
}

function removeTypingIndicator(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
}

function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
}