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
    background-color: var(--paper-hover);
  }

  /* Transition arrow with valid hover */
  .timeline-card[data-url]:hover .ph-caret-right {
    transform: translateX(4px);
    transition: transform 0.2s ease-in-out;
  }
</style>

<div class="portfolio-archive-container">
  <div class="portfolio-controls-wrapper">
    <!-- Top Bar: Filter Dropdown + Sort Dropdown -->
    <div class="filter-controls-bar">
      <div class="desktop-portfolio-subtitle">
        A chronicle of selected experiences in various domains.
      </div>
      <!-- Filter Dropdown Container -->
      <div class="controls-right-group">
        <div class="filter-dropdown-container">
          <button type="button" class="dropdown-toggle-btn" id="categoryDropdownToggle" aria-expanded="false">
            <i class="ph ph-compass"></i>
            <span class="btn-label">Filter by category</span>
            <i class="ph ph-caret-down"></i>
          </button>

          <!-- Dropdown Menu (Vertical Subway Card) -->
          <div class="dropdown-card-base subway-dropdown-card" id="subwayDropdownMenu">
            <span class="subway-card-title">Select Stations</span>

            <!-- Vertical Subway Track -->
            <div class="subway-vertical-track">
              <div class="vertical-line"></div>

              <ul class="subway-stations-list filter-tags">
                <li>
                  <button type="button" class="subway-station-btn" data-filter="work-experience">
                    <span class="station-node"></span>
                    <span class="station-label">Work Experience</span>
                  </button>
                </li>
                <li>
                  <button type="button" class="subway-station-btn" data-filter="research">
                    <span class="station-node"></span>
                    <span class="station-label">Research</span>
                  </button>
                </li>
                <li>
                  <button type="button" class="subway-station-btn" data-filter="education">
                    <span class="station-node"></span>
                    <span class="station-label">Education</span>
                  </button>
                </li>
                <li>
                  <button type="button" class="subway-station-btn" data-filter="projects">
                    <span class="station-node"></span>
                    <span class="station-label">Projects</span>
                  </button>
                </li>
                <li>
                  <button type="button" class="subway-station-btn" data-filter="leadership">
                    <span class="station-node"></span>
                    <span class="station-label">Leadership</span>
                  </button>
                </li>
                <li>
                  <button type="button" class="subway-station-btn" data-filter="achievements">
                    <span class="station-node"></span>
                    <span class="station-label">Achievements</span>
                  </button>
                </li>
                <li>
                  <button type="button" class="subway-station-btn" data-filter="volunteering">
                    <span class="station-node"></span>
                    <span class="station-label">Volunteering</span>
                  </button>
                </li>
                <li>
                  <button type="button" class="subway-station-btn" data-filter="public-speaking">
                    <span class="station-node"></span>
                    <span class="station-label">Public Speaking</span>
                  </button>
                </li>
              </ul>
            </div>

            <!-- Footer -->
            <div class="subway-dropdown-footer">
              <button type="button" class="btn-clear-all" id="btnClearFilters">Clear all</button>
            </div>
          </div>
        </div>

        <!-- Sort By Dropdown -->
        <div class="sort-dropdown-container">
          <button type="button" class="dropdown-toggle-btn" id="sortDropdownToggle" aria-expanded="false">
            <i class="ph ph-sort-ascending"></i>
            <span class="btn-label">Most Recent</span>
            <i class="ph ph-caret-down"></i>
          </button>

          <!-- Dropdown Options Menu (Matches closed button width) -->
          <div class="dropdown-card-base sort-menu-card" id="sortDropdownMenu">
            <ul class="sort-options-list">
              <li>
                <button type="button" class="sort-option-btn sort-option active" data-value="recent">
                  Most Recent
                </button>
              </li>
              <li>
                <button type="button" class="sort-option-btn sort-option" data-value="oldest">
                  Oldest First
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>

    <!-- Horizontal Decorative Subway Line -->
    <div class="horizontal-subway-track">
      <div class="horizontal-line"></div>
      <div class="horizontal-nodes-container" id="horizontalSubwayTrack">
        <span class="h-node" data-category-index="0" data-filter="all"></span>
        <span class="h-node" data-category-index="1" data-filter="work-experience"></span>
        <span class="h-node" data-category-index="2" data-filter="research"></span>
        <span class="h-node" data-category-index="3" data-filter="education"></span>
        <span class="h-node" data-category-index="4" data-filter="projects"></span>
        <span class="h-node" data-category-index="5" data-filter="leadership"></span>
        <span class="h-node" data-category-index="6" data-filter="achievements"></span>
        <span class="h-node" data-category-index="7" data-filter="volunteering"></span>
        <span class="h-node" data-category-index="8" data-filter="public-speaking"></span>
      </div>
    </div>
  </div>

  <!-- Default sorting as reverse chronological -->
  {% assign sorted_timeline = site.data.timeline | sort: 'sort_date' | reverse %}
  {% assign last_year = "" %}

  <div class="timeline-container">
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
  let currentSort = "recent";

  function updateFiltering(container) {
    const rows = container.querySelectorAll(".timeline-row");

    // 1. Always fallback to "all" if activeFilters array becomes empty
    if (!activeFilters || activeFilters.length === 0) {
      activeFilters = ["all"];
    }

    // 2. Reset display state and year markers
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

    // 3. Dynamically assign 'first-of-year' based on current visible DOM order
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

    syncSubwayUI();
  }

  function syncSubwayUI() {
    const filterBtns = document.querySelectorAll(".subway-station-btn");
    const hNodes = document.querySelectorAll(".h-node");

    filterBtns.forEach(btn => {
      const filterVal = btn.dataset.filter;
      if (!filterVal) return;

      if (activeFilters.includes("all") && filterVal === "all") {
        btn.classList.add("active");
      } else if (!activeFilters.includes("all") && activeFilters.includes(filterVal)) {
        btn.classList.add("active");
      } else {
        btn.classList.remove("active");
      }
    });

    hNodes.forEach(node => {
      const filterVal = node.dataset.filter;
      if (!filterVal) return;

      if (activeFilters.includes("all") && filterVal === "all") {
        node.classList.add("active");
      } else if (!activeFilters.includes("all") && activeFilters.includes(filterVal)) {
        node.classList.add("active");
      } else {
        node.classList.remove("active");
      }
    });
  }

  function sortTimeline(container, sortBy) {
    currentSort = sortBy;
    const rows = Array.from(container.querySelectorAll(".timeline-row"));

    rows.sort((rowA, rowB) => {
      const cardA = rowA.querySelector(".timeline-card");
      const cardB = rowB.querySelector(".timeline-card");
      if (!cardA || !cardB) return 0;

      const dateStrA = cardA.dataset.date || rowA.dataset.year || "";
      const dateStrB = cardB.dataset.date || rowB.dataset.year || "";

      return sortBy === "recent" 
        ? dateStrB.localeCompare(dateStrA) 
        : dateStrA.localeCompare(dateStrB);
    });

    container.innerHTML = "";
    rows.forEach(row => container.appendChild(row));
    updateFiltering(container);
  }

  function initFiltersAndSorting() {
    const container = document.querySelector(".timeline-container");
    
    // Category Dropdown Elements
    const dropdownToggle = document.getElementById("categoryDropdownToggle");
    const dropdownMenu = document.getElementById("subwayDropdownMenu");
    const filterBtns = document.querySelectorAll(".subway-station-btn[data-filter]");
    const btnClear = document.getElementById("btnClearFilters");
    const btnApply = document.getElementById("btnApplyFilters");

    // Custom Sort Dropdown Elements
    const sortToggle = document.getElementById("sortDropdownToggle");
    const sortMenu = document.getElementById("sortDropdownMenu");
    const sortOptions = document.querySelectorAll(".sort-option");
    const sortLabel = sortToggle ? sortToggle.querySelector(".btn-label") : null;
    
    // Native Select Element Fallback
    const nativeSortSelect = document.getElementById("timeline-sort");

    if (!container) return;

    /* --- Category Filter Dropdown Toggle --- */
    if (dropdownToggle && dropdownMenu) {
      dropdownToggle.addEventListener("click", function(e) {
        e.stopPropagation();
        if (sortMenu) sortMenu.classList.remove("open");
        
        const isOpen = dropdownMenu.classList.contains("open");
        dropdownMenu.classList.toggle("open", !isOpen);
        dropdownToggle.setAttribute("aria-expanded", !isOpen);
      });
    }

    /* --- Custom Sort Dropdown Logic --- */
    if (sortToggle && sortMenu) {
      sortToggle.addEventListener("click", function(e) {
        e.stopPropagation();
        if (dropdownMenu) dropdownMenu.classList.remove("open");

        const isOpen = sortMenu.classList.contains("open");
        sortMenu.classList.toggle("open", !isOpen);
        sortToggle.setAttribute("aria-expanded", !isOpen);
      });

      sortOptions.forEach(option => {
        option.addEventListener("click", function(e) {
          e.preventDefault();
          e.stopPropagation(); // Prevents bubbling to generic station handlers

          const selectedValue = this.dataset.value;

          // If clicking the already selected sort option, just close menu without resetting
          if (selectedValue === currentSort) {
            sortMenu.classList.remove("open");
            sortToggle.setAttribute("aria-expanded", "false");
            return;
          }

          sortOptions.forEach(opt => opt.classList.remove("active"));
          this.classList.add("active");

          if (sortLabel) {
            sortLabel.textContent = `${this.textContent.trim()}`;
          }

          sortMenu.classList.remove("open");
          sortToggle.setAttribute("aria-expanded", "false");

          sortTimeline(container, selectedValue);
        });
      });
    }

    /* --- Native Select Fallback Logic --- */
    if (nativeSortSelect) {
      nativeSortSelect.addEventListener("change", function() {
        sortTimeline(container, this.value);
      });
    }

    /* --- Outside Click Listener --- */
    document.addEventListener("click", function(e) {
      if (dropdownMenu && dropdownToggle && !dropdownMenu.contains(e.target) && !dropdownToggle.contains(e.target)) {
        dropdownMenu.classList.remove("open");
        dropdownToggle.setAttribute("aria-expanded", "false");
      }
      if (sortMenu && sortToggle && !sortMenu.contains(e.target) && !sortToggle.contains(e.target)) {
        sortMenu.classList.remove("open");
        sortToggle.setAttribute("aria-expanded", "false");
      }
    });

    /* --- Timeline Card Link Routing --- */
    container.addEventListener("click", function(e) {
      const card = e.target.closest(".timeline-card[data-url]");
      if (card && card.dataset.url) {
        window.location.href = card.dataset.url;
      }
    });

    /* --- Filter Buttons Interactions --- */
    filterBtns.forEach(btn => {
      btn.addEventListener("click", function(e) {
        e.preventDefault();
        const clickedFilter = this.dataset.filter;
        if (!clickedFilter) return;

        if (clickedFilter === "all") {
          activeFilters = ["all"];
        } else {
          if (activeFilters.includes("all")) {
            activeFilters = [];
          }

          if (activeFilters.includes(clickedFilter)) {
            activeFilters = activeFilters.filter(item => item !== clickedFilter);
          } else {
            activeFilters.push(clickedFilter);
          }

          if (activeFilters.length === 0) {
            activeFilters = ["all"];
          }
        }

        updateFiltering(container);
      });
    });

    if (btnClear) {
      btnClear.addEventListener("click", function() {
        activeFilters = ["all"];
        updateFiltering(container);
      });
    }

    if (btnApply && dropdownMenu) {
      btnApply.addEventListener("click", function() {
        dropdownMenu.classList.remove("open");
        if (dropdownToggle) dropdownToggle.setAttribute("aria-expanded", "false");
      });
    }

    syncSubwayUI();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initFiltersAndSorting);
  } else {
    initFiltersAndSorting();
  }
})();
</script>