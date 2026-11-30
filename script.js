// Scroll reveal
const reveals = document.querySelectorAll('.reveal');
const observer = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('visible');
    }
  });
}, { threshold: 0.12 });
reveals.forEach(r => observer.observe(r));

// Navbar scroll
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 50);
});

// Mobile nav toggle
document.getElementById('navToggle').addEventListener('click', () => {
  document.getElementById('navLinks').classList.toggle('open');
});

const themeToggle = document.getElementById('themeToggle');
if (themeToggle) {
  const applyTheme = (mode) => {
    document.body.classList.toggle('light-mode', mode === 'light');
    themeToggle.textContent = mode === 'light' ? '🌙' : '☀️';
    localStorage.setItem('mindscopeTheme', mode);
  };
  const saved = localStorage.getItem('mindscopeTheme') || 'dark';
  applyTheme(saved);
  themeToggle.addEventListener('click', () => {
    applyTheme(document.body.classList.contains('light-mode') ? 'dark' : 'light');
  });
}

// Close nav on link click
document.querySelectorAll('.nav-links a').forEach(link => {
  link.addEventListener('click', () => {
    document.getElementById('navLinks').classList.remove('open');
  });
});

// Active nav highlight
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-links a');
window.addEventListener('scroll', () => {
  let current = '';
  sections.forEach(s => {
    if (window.scrollY >= s.offsetTop - 120) current = s.id;
  });
  navLinks.forEach(a => {
    a.style.color = a.getAttribute('href') === '#' + current ? 'var(--secondary)' : '';
  });
});

// Animate progress bars when visible
const bars = document.querySelectorAll('.fc-fill');
const barObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.style.width = e.target.getAttribute('data-width') || e.target.style.width;
    }
  });
}, { threshold: 0.5 });

document.querySelectorAll('.feature-card').forEach(card => {
  const fill = card.querySelector('.fc-fill');
  if (fill) {
    const w = fill.style.width;
    fill.setAttribute('data-width', w);
    fill.style.width = '0%';
    barObserver.observe(fill);
  }
});

// Counter animation for stats
function animateCounter(el, target, suffix = '') {
  let start = 0;
  const duration = 1500;
  const step = Math.ceil(target / (duration / 16));
  const timer = setInterval(() => {
    start += step;
    if (start >= target) { start = target; clearInterval(timer); }
    el.textContent = start + suffix;
  }, 16);
}

// Typing effect for hero title
const heroTitle = document.querySelector('.hero-title .gradient-text');
if (heroTitle) {
  const text = heroTitle.textContent;
  heroTitle.textContent = '';
  let i = 0;
  const type = () => {
    if (i < text.length) {
      heroTitle.textContent += text[i++];
      setTimeout(type, 80);
    }
  };
  setTimeout(type, 400);
}

// Smooth parallax on hero orbs
window.addEventListener('mousemove', (e) => {
  const orbs = document.querySelectorAll('.hero .orb');
  const x = (e.clientX / window.innerWidth - 0.5) * 20;
  const y = (e.clientY / window.innerHeight - 0.5) * 20;
  orbs.forEach((orb, i) => {
    const factor = (i + 1) * 0.5;
    orb.style.transform = `translate(${x * factor}px, ${y * factor}px)`;
  });
});

// Particle sparkle on hero section
const hero = document.querySelector('.hero');
if (hero) {
  hero.addEventListener('click', (e) => {
    const spark = document.createElement('div');
    spark.style.cssText = `
      position:fixed; left:${e.clientX}px; top:${e.clientY}px;
      width:8px; height:8px; border-radius:50%;
      background: linear-gradient(135deg, #6c63ff, #00d4ff);
      pointer-events:none; z-index:9999;
      animation: sparkle 0.6s ease forwards;
    `;
    document.body.appendChild(spark);
    setTimeout(() => spark.remove(), 600);
  });
}

// Add sparkle keyframe
const style = document.createElement('style');
style.textContent = `
  @keyframes sparkle {
    0% { transform: scale(0) translate(-50%,-50%); opacity:1; }
    100% { transform: scale(3) translate(-50%,-50%); opacity:0; }
  }
`;
document.head.appendChild(style);

console.log('%c🧠 MindScope AI – Student Well-being System', 'color:#6c63ff; font-size:16px; font-weight:bold;');
console.log('%cBuilt with Deep Learning + Machine Learning + ❤️', 'color:#00d4ff; font-size:12px;');
