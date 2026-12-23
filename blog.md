---
layout: blog
title: Blog
permalink: /blog/
---

<head>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css" crossorigin="anonymous" referrerpolicy="no-referrer" />
</head>

<script src="https://unpkg.com/@phosphor-icons/web"></script>

<!-- Buttons to filter by category (e.g. travel, projects, school, etc.) which will be tags, as well as chronological, and search bar. -->

<!-- Search bar -->
<div class="search-wrapper">
  <i class="ph-bold ph-magnifying-glass search-icon"></i>
  <input type="text" id="archive-search" placeholder="Search experiences...">
</div>

<div class="blog-controls-bar">
  <!-- Left Side: Clean Category Text Links -->
  <div class="category-links">
    <span class="category-item active" data-filter="all">All</span>
    <span class="category-item" data-filter="life">Life</span>
    <span class="category-item" data-filter="engineering">Engineering</span>
    <span class="category-item" data-filter="career">Career</span>
    <span class="category-item" data-filter="leadership">Leadership</span>
    
  </div>
  <!-- Right Side: plain text sort trigger; the menu it opens uses the portfolio's dropdown card
       styles (.dropdown-card-base, .sort-option-btn in _portfolio.scss) -->
  <div class="blog-sort-wrapper">
    <button type="button" class="custom-sort-trigger" id="blogSortToggle" aria-expanded="false">
      <span class="trigger-text">Most Recent</span>
      <span class="trigger-chevron"></span>
    </button>

    <div class="dropdown-card-base blog-sort-menu" id="blogSortMenu">
      <ul class="sort-options-list">
        <li>
          <button type="button" class="sort-option-btn sort-option active" data-value="recent">Most Recent</button>
        </li>
        <li>
          <button type="button" class="sort-option-btn sort-option" data-value="oldest">Oldest First</button>
        </li>
      </ul>
    </div>
  </div>
</div>


<script>
(function() {
  if (window.blogEngineInitialized) return;
  window.blogEngineInitialized = true;

  // Track all three core states globally within the scope
  let currentFilter = "all";
  let currentSearchQuery = "";

  // Visibility evaluation function for filtering and searching
  function applyBlogFilteringAndSearch() {
    const cards = document.querySelectorAll(".blog-entry-wrapper");
    
    cards.forEach(card => {
      // 1. Get data from the card wrapper attributes
      const cardCategory = card.dataset.category || "";
      
      // 2. Extract text for search (Scrapes title, tags, or description inside card)
      const cardText = card.textContent.toLowerCase();

      // Check Category Match
      const matchesCategory = (currentFilter === "all" || cardCategory === currentFilter);
      
      // Check Text Search Match
      const matchesSearch = cardText.includes(currentSearchQuery);

      if (matchesCategory && matchesSearch) {
        card.style.display = ""; 
      } else {
        card.style.display = "none"; 
      }
    });
  }

  function initBlogEngine() {
    const filterContainer = document.querySelector(".category-links");
    const gridContainer = document.querySelector(".blog-terminal-grid");
    const sortToggle = document.getElementById("blogSortToggle");
    const sortMenu = document.getElementById("blogSortMenu");
    
    // Find your existing search input bar (Targeting standard input selectors)
    const searchInput = document.getElementById("archive-search");

    if (!gridContainer) return;

    // Get input changes
    if (searchInput) {
      searchInput.addEventListener("input", function(e) {
        currentSearchQuery = e.target.value.toLowerCase().trim();
        applyBlogFilteringAndSearch();
      });
    }

    // Check for filter container and set up click events
    if (filterContainer) {
      const items = filterContainer.querySelectorAll(".category-item");

      items.forEach(item => {
        item.addEventListener("click", function() {
          const selected = this.dataset.filter;
          
          items.forEach(i => i.classList.remove("active"));
          this.classList.add("active");

          currentFilter = selected;
          applyBlogFilteringAndSearch();
        });
      });
    }

    // Dropdown and sorting logic
    if (sortToggle && sortMenu) {
      const sortLabel = sortToggle.querySelector(".trigger-text");
      const options = sortMenu.querySelectorAll(".sort-option");

      function setMenuOpen(open) {
        sortMenu.classList.toggle("open", open);
        sortToggle.setAttribute("aria-expanded", open ? "true" : "false");
      }

      sortToggle.addEventListener("click", function(e) {
        e.stopPropagation();
        setMenuOpen(!sortMenu.classList.contains("open"));
      });

      document.addEventListener("click", function(e) {
        if (!sortMenu.contains(e.target) && !sortToggle.contains(e.target)) {
          setMenuOpen(false);
        }
      });

      options.forEach(option => {
        option.addEventListener("click", function() {
          const sortOrder = this.dataset.value;
          setMenuOpen(false);

          // Already selected: just close the menu
          if (this.classList.contains("active")) return;

          if (sortLabel) sortLabel.textContent = this.textContent.trim();

          options.forEach(opt => opt.classList.remove("active"));
          this.classList.add("active");

          const cards = Array.from(gridContainer.querySelectorAll(".blog-entry-wrapper"));

          cards.sort((cardA, cardB) => {
            const dateStrA = cardA.dataset.date;
            const dateStrB = cardB.dataset.date;
            
            const dateA = new Date(dateStrA);
            const dateB = new Date(dateStrB);

            return sortOrder === "recent" ? (dateB - dateA) : (dateA - dateB);
          });

          gridContainer.innerHTML = "";
          cards.forEach(card => gridContainer.appendChild(card));
          
          applyBlogFilteringAndSearch();
        });
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initBlogEngine);
  } else {
    initBlogEngine();
  }
})();
</script>