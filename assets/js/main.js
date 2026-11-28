// assets/js/main.js

// Dark Mode Toggle Logic (not done) ----------------------------------------------------------
(function () {
  const savedTheme = localStorage.getItem('theme') || 
    (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  
  document.documentElement.setAttribute('data-theme', savedTheme);

  window.addEventListener('DOMContentLoaded', () => {
    const toggleBtn = document.getElementById('theme-toggle');
    const icon = toggleBtn?.querySelector('.theme-icon');

    const updateIcon = (theme) => {
      if (icon) icon.textContent = theme === 'dark' ? '☀️' : '🌙';
    };

    updateIcon(savedTheme);

    toggleBtn?.addEventListener('click', () => {
      const currentTheme = document.documentElement.getAttribute('data-theme');
      const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
      
      document.documentElement.setAttribute('data-theme', nextTheme);
      localStorage.setItem('theme', nextTheme);
      updateIcon(nextTheme);
    });
  });
})();

// Main JS Logic for Flight Indicator, Typewriter Effect, and Carousel --------------------------------

document.addEventListener("DOMContentLoaded", () => {
  
  // --- 1. HEADER FLIGHT INDICATOR LOGIC ---
  const container = document.querySelector(".flight-container");
  const plane = document.getElementById("plane-indicator");
  const solidLine = document.getElementById("solid-path");

  if (container && plane && solidLine) {
    const sectionIds = JSON.parse(container.getAttribute("data-destinations"));
    
    function updateFlight() {
      const scrollY = window.pageYOffset || document.documentElement.scrollTop;
      const headerOffset = 100;
      let totalProgress = 0;
      const segmentWeight = 100 / (sectionIds.length - 1);

      for (let i = 0; i < sectionIds.length - 1; i++) {
        const currentSection = document.getElementById(sectionIds[i]);
        const nextSection = document.getElementById(sectionIds[i + 1]);

        if (currentSection && nextSection) {
          const start = currentSection.offsetTop - headerOffset;
          const end = nextSection.offsetTop - headerOffset;

          if (scrollY >= start && scrollY < end) {
            const segmentProgress = (scrollY - start) / (end - start);
            totalProgress = (i * segmentWeight) + (segmentProgress * segmentWeight);
            break;
          } else if (scrollY >= end) {
            totalProgress = (i + 1) * segmentWeight;
          }
        }
      }
      const position = Math.min(Math.max(totalProgress, 0), 100);
      plane.style.left = `${position}%`;
      solidLine.style.width = `${position}%`;
    }

    window.addEventListener("scroll", updateFlight);
    window.addEventListener("resize", updateFlight);
    updateFlight();
  }

  // --- 2. TYPEWRITER EFFECT LOGIC ---
  const typeEffect = (element, speed) => {
    const text = element.innerHTML.trim();
    element.innerHTML = "";
    element.style.visibility = 'visible';
    
    let i = 0;
    const timer = setInterval(() => {
      if (i < text.length) {
        element.append(text.charAt(i));
        i++;
      } else {
        clearInterval(timer);
      }
    }, speed);
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        typeEffect(entry.target, 40);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  const typewriterTargets = document.querySelectorAll(
    '.flight-row .time-col, .flight-row .company, .flight-row .role, .flight-row .description, .flight-row .remarks-col'
  );

  typewriterTargets.forEach(el => observer.observe(el));

  // --- PROJECT DECK CAROUSEL LOGIC ---
const deckTrack = document.getElementById('deckTrack');

if (deckTrack) {
  const slides = Array.from(deckTrack.querySelectorAll('.postcard-wrapper'));
  const totalSlides = slides.length;
  let currentIndex = 0;
  let isTransitioning = false;

  window.moveCarousel = (direction) => {
    if (isTransitioning || totalSlides === 0) return;
    
    isTransitioning = true;
    currentIndex = (currentIndex + direction + totalSlides) % totalSlides;
    updateDeckState();

    // Debounce rapid clicks to align with CSS transition duration (400ms)
    setTimeout(() => {
      isTransitioning = false;
    }, 400);
  };

  function updateDeckState() {
    slides.forEach((slide, index) => {
      // Clear previous positional classes
      slide.classList.remove('active', 'peek-left', 'peek-right', 'hidden');

      if (index === currentIndex) {
        slide.classList.add('active');
      } else if (index === (currentIndex - 1 + totalSlides) % totalSlides) {
        slide.classList.add('peek-left');
      } else if (index === (currentIndex + 1) % totalSlides) {
        slide.classList.add('peek-right');
      } else {
        slide.classList.add('hidden');
      }
    });
  }

  // Keyboard navigation
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') window.moveCarousel(-1);
    if (e.key === 'ArrowRight') window.moveCarousel(1);
  });

  // Initialize deck positions on load
  updateDeckState();
}
});