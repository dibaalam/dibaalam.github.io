---
layout: page
title : Portfolio
permalink: /portfolio/
---

<script src="https://unpkg.com/@phosphor-icons/web"></script>

<style>
  /* 1. Add cursor if valid link */
  .timeline-card[data-url] {
    cursor: pointer;
  }

  .timeline-card[data-url]:hover {
    background-color: #f9f4dd;
  }

  /* Transition arrow with valid hover */
  .timeline-card[data-url]:hover .ph-caret-right {
    transform: translateX(4px);
    transition: transform 0.2s ease-in-out;
  }
</style>

<div class="portfolio-archive-container">
  <div class="view-controls">
    <!-- Category filter buttons -->
    <div class="filter-tags">
      <button class="filter-btn active" data-filter="all">All</button>
      <button class="filter-btn" data-filter="work-experience">Work</button>
      <button class="filter-btn" data-filter="research">Research</button>
      <button class="filter-btn" data-filter="education">Education</button>
      <button class="filter-btn" data-filter="projects">Projects</button>
      <button class="filter-btn" data-filter="leadership">Leadership</button>
      <button class="filter-btn" data-filter="achievements">Achievements</button>
      <button class="filter-btn" data-filter="volunteering">Volunteering</button>
      <button class="filter-btn" data-filter="public-speaking">Public Speaking</button>
    </div>
    <!-- Chronological filter controls -->
    <div class="sort-wrapper">
      <label for="timeline-sort">Sort by:</label>
      <select id="timeline-sort">
        <option value="recent">Most Recent</option>
        <option value="oldest">Oldest</option>
      </select>
    </div>
  </div>

  <!-- Default sorting as reverse chronological -->
  {% assign sorted_timeline = site.data.timeline | sort: 'sort_date' | reverse %}
  {% assign last_year = "" %}

  <div class="timeline-container">
    <!-- Read each entry and assign years -->
    {% for entry in sorted_timeline %}
      {% assign match = site.portfolio | where: "slug", entry.slug | first %}
      {% assign is_first_of_year = false %}
      {% if entry.year != last_year %}
        {% assign is_first_of_year = true %}
        {% assign last_year = entry.year %}
      {% endif %}
      <div class="timeline-row" data-year="{{ entry.year }}" data-category="{{ entry.category | downcase | slugify }}">
        <!-- Include year marker if first of year -->
        <div class="timeline-marker {% if is_first_of_year %}first-of-year{% endif %}">
          <span class="year">{{ entry.year }}</span>
          <div class="timeline-circle"></div>
          <div class="timeline-line"></div>
        </div>
        
        <!-- Store match URL directly on the card attribute if it exists -->
        <div class="timeline-card" data-year="{{ entry.year }}" data-title="{{ entry.title | downcase }}" data-date="{{ entry.sort_date }}" {% if match %}data-url="{{ match.url }}"{% endif %}>
          <div class="card-left {{ entry.category | downcase | slugify}}">
            {% assign category_slug = entry.category | downcase | slugify %}
            {% if category_slug == 'work-experience' %}
              <i class="ph ph-briefcase"></i>
            {% elsif category_slug == 'education' %}
              <i class="ph ph-graduation-cap"></i>
            {% elsif category_slug == 'research' %}
              <i class="ph ph-microscope"></i>
            {% elsif category_slug == 'projects' %}
              <i class="ph ph-gear"></i>
            {% elsif category_slug == 'leadership' %}
              <i class="ph ph-users-three"></i>
            {% elsif category_slug == 'achievements' %}
              <i class="ph ph-certificate"></i>
            {% elsif category_slug == 'volunteering' %}
              <i class="ph ph-hand-heart"></i>
            {% elsif category_slug == 'public-speaking' %}
              <i class="ph ph-microphone-stage"></i>
            {% else %}
              <i class="ph ph-calendar-blank"></i>
            {% endif %}
          </div>
          <div class="card-body">
            <div class="card-details">
              <span class="category-tag {{ entry.category | downcase | slugify}}">{{ entry.category | replace: "-", " " }}</span>
              <div class="card-title">{{ entry.title }}</div>
              <p class="company">{{ entry.company }}</p>
            </div>
            <div class="card-divider">
              <div class="perforated-line"></div>
            </div>
            <div class="card-meta">
              <div class="card-middle">
                <span class="date-range">{{ entry.date_range }}</span>
              </div>
              <div class="card-right">
                <div class="skills-list">
                  {% for skill in entry.skills %}
                    <span class="skill-badge">{{ skill }}</span>
                  {% endfor %}
                </div>
                {% if match %}
                  <div class="arrow-link">
                    <i class="ph-bold ph-caret-right"></i>
                  </div>
                {% endif %}
              </div>
            </div>
          </div>
        </div>
      </div>
    {% endfor %}
  </div>
</div>

<script>
(function() {
  if (window.portfolioFilterAndSortInitialized) return;
  window.portfolioFilterAndSortInitialized = true;

  let activeFilters = ["all"];

  function updateFiltering(container) {
    const rows = container.querySelectorAll(".timeline-row");

    rows.forEach(row => {
      const rowCategory = row.dataset.category; 

      if (activeFilters.includes("all")) {
        row.style.display = ""; 
      } else {
        if (activeFilters.includes(rowCategory)) {
          row.style.display = ""; 
        } else {
          row.style.display = "none"; 
        }
      }
      
      const marker = row.querySelector(".timeline-marker");
      if (marker) marker.classList.remove("first-of-year");

      const yearHeader = row.querySelector(".portfolio-year-header");
      if (yearHeader) yearHeader.classList.remove("show-year");
    });

    const renderedYears = new Set();

    rows.forEach(row => {
      if (row.style.display === "none") return;

      const currentYear = row.dataset.year;
      const marker = row.querySelector(".timeline-marker");
      const yearHeader = row.querySelector(".portfolio-year-header");

      if (!renderedYears.has(currentYear)) {
        renderedYears.add(currentYear);

        if (marker) {
          marker.classList.add("first-of-year");
        }

        if (yearHeader) {
          yearHeader.classList.add("show-year");
        }
      }
    });
  }

  function initFiltersAndSorting() {
    const filterContainer = document.querySelector(".filter-tags");
    const container = document.querySelector(".timeline-container");
    const sortDropdown = document.getElementById("timeline-sort");

    if (!filterContainer || !container) return;

    // Attach click listener directly to the container to handle card clicks robustly
    container.addEventListener("click", function(e) {
      const card = e.target.closest(".timeline-card[data-url]");
      if (card && card.dataset.url) {
        window.location.href = card.dataset.url;
      }
    });

    const filterBtns = filterContainer.querySelectorAll(".filter-btn");

    filterBtns.forEach(btn => {
      btn.addEventListener("click", function(e) {
        e.preventDefault();
        const clickedFilter = this.dataset.filter;

        if (clickedFilter === "all") {
          activeFilters = ["all"];
          filterBtns.forEach(b => b.classList.remove("active"));
          this.classList.add("active");
        } else {
          if (activeFilters.includes("all")) {
            activeFilters = [];
            const allBtn = filterContainer.querySelector('[data-filter="all"]');
            if (allBtn) allBtn.classList.remove("active");
          }

          if (activeFilters.includes(clickedFilter)) {
            activeFilters = activeFilters.filter(item => item !== clickedFilter);
            this.classList.remove("active"); 
          } else {
            activeFilters.push(clickedFilter);
            this.classList.add("active"); 
          }

          if (activeFilters.length === 0) {
            activeFilters = ["all"];
            const allBtn = filterContainer.querySelector('[data-filter="all"]');
            if (allBtn) allBtn.classList.add("active");
          }
        }

        updateFiltering(container);
      });
    });

    if (sortDropdown) {
      sortDropdown.addEventListener("change", function () {
        const sortBy = this.value;
        const rows = Array.from(container.querySelectorAll(".timeline-row"));

        rows.sort((rowA, rowB) => {
          const cardA = rowA.querySelector(".timeline-card");
          const cardB = rowB.querySelector(".timeline-card");
          if (!cardA || !cardB) return 0;

          const dateStrA = cardA.dataset.date || "";
          const dateStrB = cardB.dataset.date || "";

          if (sortBy === "recent") {
            return dateStrB.localeCompare(dateStrA);
          } else {
            return dateStrA.localeCompare(dateStrB);
          }
        });

        container.innerHTML = "";
        rows.forEach(row => container.appendChild(row));
        updateFiltering(container);
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initFiltersAndSorting);
  } else {
    initFiltersAndSorting();
  }
})();
</script>