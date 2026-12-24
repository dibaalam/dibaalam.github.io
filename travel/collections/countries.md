---
layout: default
title: Countries
description: Every country's and territory's flag. The ones Diba Alam has visited are in colour, and the rest are waiting.
permalink: /travel/collections/countries/
hide_footer: true
---
{% include travel/collect.html %}
<div class="travel">
  {% include travel/nav.html %}
  {% include travel/collections-nav.html %}
  <header class="travel-page-head">
    <h1 class="travel-headline">Countries</h1>
    <p class="travel-lede">{{ travel_countries.size }} of {{ site.data.countries.size }} collected{% if travel_territories.size > 0 %}, plus {{ travel_territories.size }} {% if travel_territories.size == 1 %}territory{% else %}territories{% endif %}{% endif %}. A flag turns to colour after a first visit.</p>
    <p class="travel-note">The {{ site.data.countries.size }} are the 193 UN members, Vatican City, Palestine, Taiwan and Kosovo. Territories are counted separately.</p>
  </header>
  <div class="travel-pick" role="group" aria-label="Sort countries" data-sort hidden>
    <button type="button" class="travel-tool" data-by="visited" aria-pressed="true">Visited</button>
    <button type="button" class="travel-tool" data-by="name" aria-pressed="false">A to Z</button>
    <button type="button" class="travel-tool" data-by="region" aria-pressed="false">Region</button>
  </div>
  <div data-groups>
    {% if travel_countries.size > 0 %}
    <h2 class="travel-subhead">Visited ({{ travel_countries.size }})</h2>
    <ul class="travel-flag-grid">
      {% for entry in site.data.countries %}{% if travel_countries contains entry[0] %}{% assign code = entry[0] %}{% include travel/country-url.html code=code %}
      <li class="is-visited" data-continent="{{ entry[1].continent }}"><a href="{{ country_url }}">
        <img src="{{ '/assets/images/flags/' | append: code | append: '.svg' | downcase | relative_url }}" alt="" width="120" height="90" loading="lazy">
        <span>{{ entry[1].name | escape }}</span>
        <small>{% if code == travel_home.country %}Home{% else %}Visited{% endif %}</small>
      </a></li>
      {% endif %}{% endfor %}
    </ul>
    {% endif %}
    <h2 class="travel-subhead">Not yet ({{ site.data.countries.size | minus: travel_countries.size }})</h2>
    <ul class="travel-flag-grid">
      {% for entry in site.data.countries %}{% unless travel_countries contains entry[0] %}
      <li data-continent="{{ entry[1].continent }}">
        <img src="{{ '/assets/images/flags/' | append: entry[0] | append: '.svg' | downcase | relative_url }}" alt="" width="120" height="90" loading="lazy">
        <span>{{ entry[1].name | escape }}</span>
      </li>
      {% endunless %}{% endfor %}
    </ul>
    <h2 class="travel-subhead" id="territories">Territories ({{ travel_territories.size }} of {{ site.data.territories.size }})</h2>
    <ul class="travel-flag-grid">
      {% for entry in site.data.territories %}{% if travel_territories contains entry[0] %}{% assign code = entry[0] %}{% include travel/country-url.html code=code %}
      <li class="is-visited" data-territory><a href="{{ country_url }}">
        <img src="{{ '/assets/images/flags/' | append: code | append: '.svg' | downcase | relative_url }}" alt="" width="120" height="90" loading="lazy">
        <span>{{ entry[1].name | escape }}</span>
        <small>{% if code == travel_home.country %}Home{% else %}Visited{% endif %}</small>
      </a></li>
      {% endif %}{% endfor %}
      {% for entry in site.data.territories %}{% unless travel_territories contains entry[0] %}
      <li data-territory>
        <img src="{{ '/assets/images/flags/' | append: entry[0] | append: '.svg' | downcase | relative_url }}" alt="" width="120" height="90" loading="lazy">
        <span>{{ entry[1].name | escape }}</span>
      </li>
      {% endunless %}{% endfor %}
    </ul>
  </div>
</div>
<script type="module" src="{{ '/assets/travel/js/flags.js' | relative_url }}"></script>
