/* ============================================================
   Saylo Web Studio — App shell / router / boot
   ============================================================ */

(async function boot() {
  await Store.open();

  // 加载或初始化用户
  let user = await Store.get('user', 'me');
  if (!user) {
    user = JSON.parse(JSON.stringify(SEED.user));
    user.id = 'me';
    await Store.put('user', user);
  }
  window.APP_USER = user;

  // 初始化记忆种子
  const memories = await Store.all('memory');
  if (!memories.length) {
    for (const m of SEED.memories) {
      await Store.put('memory', m);
    }
  }

  // 初始化动态种子
  const moments = await Store.all('moments');
  if (!moments.length) {
    for (const m of SEED.moments) {
      await Store.put('moments', m);
    }
  }

  // 主题
  if (user.settings?.theme) {
    document.documentElement.dataset.theme = user.settings.theme;
  }
  TTS.setEnabled(user.settings?.tts !== false);

  // 布局
  buildShell();
  await Chat.loadAll();
  Views.setNav(navigate);

  // 默认路由
  const hash = location.hash.slice(1);
  const [route, param] = hash.split('/');
  if (route === 'chat' && param) {
    await Chat.openConversation(param);
    navigate('chat');
  } else if (route && ['explore', 'chat', 'membership', 'memory', 'create', 'wallet', 'moments', 'settings'].includes(route)) {
    navigate(route);
  } else {
    navigate('explore');
  }

  // 路由监听
  window.addEventListener('hashchange', () => {
    const h = location.hash.slice(1);
    const [r, p] = h.split('/');
    if (['explore', 'chat', 'membership', 'memory', 'create', 'wallet', 'moments', 'settings'].includes(r)) {
      if (r === 'chat' && p) Chat.openConversation(p);
      navigate(r);
    }
  });

  // 初次问候
  setTimeout(() => UI.toast('Saylo+ Pro 高级版已解锁 · 开始聊天吧', 'success'), 600);
})();

function buildShell() {
  const app = document.getElementById('app');
  app.classList.add('app');

  // Sidebar
  const sidebar = document.createElement('aside');
  sidebar.className = 'sidebar';
  sidebar.id = 'sidebar';

  const brand = document.createElement('div');
  brand.className = 'sidebar-brand';
  brand.innerHTML = `
    <div class="brand-logo">S</div>
    <div>
      <div class="brand-name">Saylo <span class="grad-text">Web</span></div>
      <div class="brand-sub">虚拟 AI 女友 · 高级版</div>
    </div>
  `;
  sidebar.append(brand);

  const newBtn = document.createElement('div');
  newBtn.className = 'sidebar-new';
  newBtn.innerHTML = `<button class="btn btn-primary" id="btn-new-chat">${UI.icon('plus')} 新对话</button>`;
  sidebar.append(newBtn);

  const nav = document.createElement('nav');
  nav.className = 'sidebar-nav';
  const navItems = [
    ['explore', 'compass', '发现'],
    ['chat', 'chat', '聊天'],
    ['moments', 'heart', '动态'],
    ['create', 'sparkle', '创作'],
    ['memory', 'brain', '记忆书'],
    ['membership', 'crown', 'Saylo+'],
    ['wallet', 'diamond', '钱包'],
    ['settings', 'settings', '设置'],
  ];
  navItems.forEach(([route, icon, label]) => {
    const item = document.createElement('div');
    item.className = 'nav-item';
    item.dataset.route = route;
    item.innerHTML = `${UI.icon(icon)}<span class="nav-label">${label}</span>`;
    item.onclick = () => navigate(route);
    nav.append(item);
  });
  sidebar.append(nav);

  const chats = document.createElement('div');
  chats.className = 'sidebar-chats';
  chats.id = 'sidebar-chats';
  chats.innerHTML = `<div class="sidebar-section-title">最近对话</div>`;
  sidebar.append(chats);

  const user = document.createElement('div');
  user.className = 'sidebar-user';
  user.id = 'sidebar-user';
  sidebar.append(user);

  app.append(sidebar);

  // Mobile scrim
  const scrim = document.createElement('div');
  scrim.className = 'mobile-scrim';
  scrim.id = 'mobile-scrim';
  app.append(scrim);

  // Main
  const main = document.createElement('main');
  main.className = 'main';
  const topbar = document.createElement('div');
  topbar.className = 'topbar';
  topbar.id = 'topbar';
  topbar.innerHTML = `
    <button class="btn btn-ghost btn-icon mobile-menu-btn" id="btn-menu">${UI.icon('menu')}</button>
    <div class="topbar-title" id="topbar-title">发现</div>
    <div class="topbar-actions">
      <button class="btn btn-ghost btn-icon" id="btn-search" title="搜索">${UI.icon('search')}</button>
      <button class="btn btn-ghost btn-icon" id="btn-theme" title="主题">${UI.icon('sparkle')}</button>
    </div>
  `;
  main.append(topbar);

  const content = document.createElement('div');
  content.className = 'content';
  content.innerHTML = `<div id="view-root" class="view"></div>`;
  main.append(content);
  app.append(main);

  // Wire events
  document.getElementById('btn-new-chat').onclick = async () => {
    await Chat.newConversation(SEED.characters[0].id);
    navigate('chat');
    closeMobileSidebar();
  };
  document.getElementById('btn-menu').onclick = () => toggleMobileSidebar(true);
  scrim.onclick = () => toggleMobileSidebar(false);
  document.getElementById('btn-theme').onclick = () => {
    const cur = document.documentElement.dataset.theme;
    const next = cur === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    window.APP_USER.settings.theme = next;
    Store.put('user', window.APP_USER);
  };
  document.getElementById('btn-search').onclick = () => navigate('explore');

  renderSidebarUser();
  renderChatList();

  Chat.onChange(() => renderChatList());
}

function navigate(route) {
  const valid = ['explore', 'chat', 'membership', 'memory', 'create', 'wallet', 'moments', 'settings'];
  if (!valid.includes(route)) route = 'explore';

  // Update nav
  document.querySelectorAll('.nav-item').forEach((n) => n.classList.toggle('active', n.dataset.route === route));

  // Topbar title
  const titles = {
    explore: '发现',
    chat: '聊天',
    membership: 'Saylo+ 会员',
    memory: '记忆书',
    create: '创作中心',
    wallet: '钱包',
    moments: '动态',
    settings: '设置',
  };
  document.getElementById('topbar-title').textContent = titles[route];
  document.getElementById('topbar-title').innerHTML = `<span>${titles[route]}</span>`;
  if (route === 'chat') {
    document.getElementById('topbar-title').innerHTML = '';
  }

  location.hash = route;
  Views.render(route);
  closeMobileSidebar();
}

async function renderChatList() {
  const container = document.getElementById('sidebar-chats');
  if (!container) return;
  const st = Chat.getState();
  const body = document.createElement('div');
  body.innerHTML = `<div class="sidebar-section-title">最近对话</div>`;
  const items = st.conversations.slice(0, 20);
  if (!items.length) {
    body.innerHTML += `<div style="padding:12px;color:var(--text-4);font-size:12px;text-align:center">暂无对话<br/>点击「新对话」开始</div>`;
  }
  items.forEach((c) => {
    const char = Chat.findChar(c.charId);
    const item = document.createElement('div');
    item.className = `chat-item ${st.currentConvId === c.id ? 'active' : ''}`;
    item.dataset.id = c.id;
    const av = document.createElement('div');
    av.className = 'chat-item-avatar';
    av.style.background = char.gradient;
    av.textContent = char.emoji;
    const bodyEl = document.createElement('div');
    bodyEl.className = 'chat-item-body';
    bodyEl.innerHTML = `
      <div class="chat-item-name">${UI.esc(char.name)}</div>
      <div class="chat-item-preview">${c.preview || '开始聊天…'}</div>
    `;
    const time = document.createElement('div');
    time.className = 'chat-item-time';
    time.textContent = UI.fmtTime(c.updatedAt || c.createdAt);
    item.append(av, bodyEl, time);
    item.onclick = async () => {
      await Chat.openConversation(c.id);
      navigate('chat');
    };
    body.append(item);
  });
  container.innerHTML = '';
  container.append(body);
}

async function renderSidebarUser() {
  const userEl = document.getElementById('sidebar-user');
  const u = window.APP_USER || SEED.user;
  userEl.innerHTML = `
    <div class="user-avatar">${u.avatarText}</div>
    <div class="user-info">
      <div class="user-name">${UI.esc(u.name)}</div>
      <div class="user-sub">${u.sub}</div>
    </div>
    <span class="badge badge-pro">PRO</span>
  `;
  userEl.onclick = () => navigate('settings');
}

function toggleMobileSidebar(open) {
  const sidebar = document.getElementById('sidebar');
  const scrim = document.getElementById('mobile-scrim');
  if (!sidebar) return;
  sidebar.classList.toggle('open', open);
  scrim.classList.toggle('show', open);
}

function closeMobileSidebar() {
  toggleMobileSidebar(false);
}

window.addEventListener('resize', UI.debounce(() => {
  if (window.innerWidth > 900) closeMobileSidebar();
}, 100));
