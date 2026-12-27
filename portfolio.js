'use strict';

(() => {
  const root = document.documentElement;
  const themeButton = document.querySelector('.theme-toggle');
  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('.navigation');
  const navLinks = [...document.querySelectorAll('.navigation a[href^="#"]')];
  const progress = document.querySelector('.reading-progress');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 780px)');
  const filterButtons = [...document.querySelectorAll('.filter')];
  const projects = [...document.querySelectorAll('.project-card[data-category]')];
  const filterStatus = document.querySelector('#filter-status');
  const runningAnimations = new WeakMap();

  function setTheme(theme) {
    root.dataset.theme = theme;
    const dark = theme === 'dark';
    if (themeButton) {
      themeButton.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
      themeButton.title = dark ? 'Switch to light theme' : 'Switch to dark theme';
    }
    try { localStorage.setItem('kc-portfolio-theme', theme); } catch (_) {}
  }
  setTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');
  themeButton?.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));

  function setMenu(open) {
    if (!menuButton || !navigation) return;
    navigation.classList.toggle('open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    document.body.classList.toggle('menu-open', open);
  }
  menuButton?.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  navLinks.forEach(link => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuButton?.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menuButton.focus();
    }
  });
  mobile.addEventListener('change', event => { if (!event.matches) setMenu(false); });
  document.addEventListener('click', event => {
    if (menuButton?.getAttribute('aria-expanded') === 'true' && !event.target.closest('.site-header')) setMenu(false);
  });

  // Start each section's entrance as it reaches the viewport.
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.06 });
    document.querySelectorAll('.reveal').forEach(section => observer.observe(section));
  }

  const deck = document.querySelector('.project-grid');
  const header = document.querySelector('.site-header');

  function fitProjectStack() {
    const visible = projects.filter(project => !project.hidden);
    if (visible.length < 2 || mobile.matches || reduceMotion.matches) {
      deck.classList.remove('can-stack');
      return;
    }
    const tallest = Math.max(...visible.map(project => project.offsetHeight));
    visible.forEach((project, index) => {
      project.style.setProperty('--sheet-offset', index * 6 + 'px');
    });
    // A tall card must scroll freely so its last link stays reachable.
    const needed = header.offsetHeight + tallest + visible.length * 6 + 28;
    deck.classList.toggle('can-stack', needed <= window.innerHeight);
  }
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(fitProjectStack);
    projects.forEach(project => observer.observe(project));
  }
  window.addEventListener('resize', fitProjectStack);
  reduceMotion.addEventListener('change', fitProjectStack);
  fitProjectStack();

  function filterProjects(filter) {
    const previousPositions = new Map();
    projects.forEach(project => {
      runningAnimations.get(project)?.cancel();
      if (!project.hidden) previousPositions.set(project, project.getBoundingClientRect().top);
    });
    let count = 0;
    filterButtons.forEach(button => {
      const active = button.dataset.filter === filter;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    projects.forEach(project => {
      const show = filter === 'all' || project.dataset.category.split(' ').includes(filter);
      project.hidden = !show;
      if (show) count += 1;
    });
    fitProjectStack();
    if (!reduceMotion.matches) {
      projects.filter(project => !project.hidden).forEach(project => {
        if (!project.animate) return;
        const top = project.getBoundingClientRect().top;
        const prior = previousPositions.get(project);
        const distance = prior === undefined ? 8 : Math.max(-32, Math.min(32, prior - top));
        if (!distance) return;
        const animation = project.animate([
          { transform: 'translateY(' + distance + 'px)', opacity: prior === undefined ? 0 : 1 },
          { transform: 'translateY(0)', opacity: 1 }
        ], { duration: 230, easing: 'cubic-bezier(.16,1,.3,1)' });
        runningAnimations.set(project, animation);
      });
    }
    if (filterStatus) filterStatus.textContent = 'Showing ' + count + ' ' + (count === 1 ? 'project.' : 'projects.');
  }
  filterButtons.forEach(button => button.addEventListener('click', () => filterProjects(button.dataset.filter)));
  function showLinkedProject(hash) {
    const project = projects.find(item => '#' + item.id === hash);
    if (!project?.hidden) return;
    filterProjects('all');
    return project;
  }
  window.addEventListener('hashchange', () => {
    showLinkedProject(location.hash)?.scrollIntoView();
  });

  const sections = navLinks.map(link => ({ link, target: document.querySelector(link.hash) })).filter(item => item.target);
  let scheduled = false;
  function updateScroll() {
    const top = window.scrollY;
    const total = root.scrollHeight - window.innerHeight;
    if (progress) progress.style.width = (total > 0 ? Math.min(100, top / total * 100) : 0) + '%';
    let active = null;
    const headerOffset = (document.querySelector('.site-header')?.offsetHeight || 76) + 100;
    sections.forEach(item => { if (item.target.getBoundingClientRect().top <= headerOffset) active = item.link; });
    if (total > 0 && top >= total - 8) active = sections.at(-1)?.link;
    sections.forEach(({link}) => {
      if (link === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    scheduled = false;
  }
  function requestScrollUpdate() {
    if (!scheduled) { scheduled = true; requestAnimationFrame(updateScroll); }
  }
  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate);
  requestScrollUpdate();

  const copyButton = document.querySelector('.copy-button');
  const copyStatus = document.querySelector('.copy-status');
  let copyTimer;
  copyButton?.addEventListener('click', async () => {
    const email = copyButton.dataset.copy;
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(email);
      else {
        const field = document.createElement('textarea');
        field.value = email;
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        const ok = document.execCommand('copy');
        field.remove();
        if (!ok) throw new Error('Clipboard unavailable');
      }
      copyButton.querySelector('span').textContent = 'Copied';
      copyButton.classList.add('copied');
      if (copyStatus) copyStatus.textContent = 'Email address copied to clipboard.';
    } catch (_) {
      copyButton.querySelector('span').textContent = 'Failed';
      if (copyStatus) copyStatus.textContent = 'Could not copy. Select the email address to copy it manually.';
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copyButton.querySelector('span').textContent = 'Copy';
      copyButton.classList.remove('copied');
    }, 2300);
  });
  const year = document.querySelector('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
