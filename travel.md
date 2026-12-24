---
layout: default
title: Travel
description: Diba Alam's travel log, with a 3D globe of the countries and territories visited and the latest trips.
permalink: /travel/
hide_footer: true
---
{% include travel/collect.html %}
<div class="travel">
  {% include travel/nav.html %}

  <div class="travel-hero">
    <section class="travel-map" data-travel-map="home" aria-label="Map of countries visited">
      {% include travel/map-tools.html globe=true %}
    </section>

    <div class="travel-intro">
      <h1 class="travel-headline">Travel Log</h1>
      <p class="travel-lede">Everywhere I've been so far.</p>

      <dl class="travel-stats">
        <div class="travel-stat-link"><dt><a href="{{ '/travel/collections/countries/' | relative_url }}">Countries</a></dt><dd>{{ travel_countries.size }}<span>/{{ site.data.countries.size }}</span></dd></div>
        <div{% if travel_territories.size > 0 %} class="travel-stat-link"{% endif %}><dt>{% if travel_territories.size > 0 %}<a href="{{ '/travel/collections/countries/' | relative_url }}#territories">{% endif %}{% if travel_territories.size == 1 %}Territory{% else %}Territories{% endif %}{% if travel_territories.size > 0 %}</a>{% endif %}</dt><dd>{{ travel_territories.size }}</dd></div>
        <div><dt>{% if travel_cities.size == 1 %}City{% else %}Cities{% endif %}</dt><dd>{{ travel_cities.size }}</dd></div>
        <div><dt>Continents</dt><dd>{{ travel_continents.size }}<span>/7</span></dd></div>
      </dl>

      <div class="travel-latest-head">
        <h2 class="travel-subhead">Latest trips</h2>
        <a href="{{ '/travel/trips/' | relative_url }}">All trips →</a>
      </div>
      <ul class="travel-latest">
        {% for trip in travel_trips limit: 3 %}
        <li><a class="travel-ticket" href="{{ '/travel/trips/' | relative_url }}?trip={{ trip.id }}">
          <span class="travel-ticket-date">{% include travel/dates.html trip=trip %}</span>
          <span class="travel-ticket-title">{{ trip.title | escape }}</span>
          {% include travel/flags.html trip=trip %}
        </a></li>
        {% else %}
        <li>No trips logged yet.</li>
        {% endfor %}
      </ul>
    </div>
  </div>

</div>
{% include travel/data.html %}
