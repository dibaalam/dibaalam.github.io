---
layout: default
title: Trips
description: Every trip in Diba Alam's travel log, with its route on a map.
permalink: /travel/trips/
hide_footer: true
---
{% include travel/collect.html %}
<div class="travel">
  {% include travel/nav.html %}
  <div class="travel-split">
    <header class="travel-page-head">
      <h1 class="travel-headline">Trips</h1>
      <p class="travel-lede">Choose a trip to see its stops and route.</p>
    </header>

    <div class="travel-list">
      <form class="travel-filters" data-filters hidden>
        <label>{% if travel_territories.size > 0 %}Country or territory{% else %}Country{% endif %}
          <span class="travel-select"><select name="country">
            <option value="">{% if travel_territories.size > 0 %}All places{% else %}All countries{% endif %}</option>
            {% for entry in site.data.countries %}{% if travel_home_only and entry[0] == travel_home.country %}{% continue %}{% endif %}{% if travel_countries contains entry[0] %}<option value="{{ entry[0] }}">{{ entry[1].name | escape }}</option>{% endif %}{% endfor %}
            {% if travel_territories.size > 0 %}<optgroup label="Territories">{% for entry in site.data.territories %}{% if travel_home_only and entry[0] == travel_home.country %}{% continue %}{% endif %}{% if travel_territories contains entry[0] %}<option value="{{ entry[0] }}">{{ entry[1].name | escape }}</option>{% endif %}{% endfor %}</optgroup>{% endif %}
          </select></span>
        </label>
        <label>Year
          <span class="travel-select"><select name="year">
            <option value="">All years</option>
            {% for year in travel_years %}<option>{{ year }}</option>{% endfor %}
          </select></span>
        </label>
        <button type="button" class="travel-tool" data-reset hidden>Show all</button>
      </form>
      <p class="travel-count" data-count role="status">{{ travel_trips.size }} {% if travel_trips.size == 1 %}trip{% else %}trips{% endif %}</p>

      {% for year in travel_years %}
      <section data-year-group>
      <h2 class="travel-year">{{ year }}</h2>
      <ul class="travel-trips">
        {% for trip in travel_trips %}{% assign trip_year = trip.start | slice: 0, 4 %}{% if trip_year == year %}
        <li class="travel-trip" id="{{ trip.id }}" data-trip="{{ trip.id }}" data-year="{{ trip.start | slice: 0, 4 }}" data-countries="{% for stop in trip.stops %}{% if stop.visit != false %}{{ stop.country }} {% endif %}{% endfor %}">
          <div class="travel-ticket">
            <button type="button" aria-pressed="false">
              <span class="travel-ticket-date">{% include travel/dates.html trip=trip %}</span>
              <span class="travel-ticket-title">{{ trip.title | escape }}</span>
            </button>
            {% include travel/flags.html trip=trip link=true %}
          </div>
          {%- comment -%} "ship" on a stop means a sailing starts there, and each sailing gets its own list {%- endcomment %}
          {% if trip.stops.first.ship %}<p class="travel-ship">{{ trip.stops.first.ship | escape }}</p>{% endif %}
          <ol class="travel-stops">
            {%- comment -%} Day trips ("side: true") go in brackets after the stop they set out from {%- endcomment -%}
            {% for stop in trip.stops %}{% if stop.side %}{% continue %}{% endif -%}
            {%- assign stop_info = site.data.countries[stop.country] | default: site.data.territories[stop.country] -%}
            {%- assign rest = forloop.index -%}
            {%- assign next_stop = nil -%}
            {%- assign side_by = "" -%}
            {%- capture sides -%}
              {%- for side in trip.stops offset: rest -%}
                {%- unless side.side -%}{%- assign next_stop = side -%}{%- break -%}{%- endunless -%}
                {%- if side_by == side.by %}, {% else -%}
                  {%- if side_by != "" %}; {% endif -%}
                  {%- if side.by and side.by != "unknown" %}{{ side.by }} to {% endif -%}
                  {%- assign side_by = side.by -%}
                {%- endif -%}
                {{ side.place | escape }}
              {%- endfor -%}
            {%- endcapture -%}
            <li{% unless next_stop.by %} class="is-loose"{% endunless %}>{{ stop.place | default: stop_info.name | escape }}{% if stop.by and stop.by != "unknown" %} <span>by {{ stop.by }}</span>{% endif %}{% if sides != "" %} <span>({{ sides }})</span>{% endif %}{% if stop.visit == false %} <span>(not counted)</span>{% endif %}</li>
            {%- if stop.ship and rest > 1 %}
          </ol>
          <p class="travel-ship">{{ stop.ship | escape }}</p>
          <ol class="travel-stops">
            <li{% unless next_stop.by %} class="is-loose"{% endunless %}>{{ stop.place | escape }}</li>
            {%- endif %}{% endfor %}
          </ol>
          {% if trip.activities.size > 0 %}<p class="travel-activities"><strong>Activities:</strong> {{ trip.activities | join: "; " | escape }}</p>{% endif %}
        </li>
        {% endif %}{% endfor %}
      </ul>
      </section>
      {% else %}
      <p>No trips logged yet.</p>
      {% endfor %}
    </div>

    <section class="travel-map" data-travel-map="trips" aria-label="Map of trip routes">
      {% include travel/map-tools.html legend="routes" %}
    </section>
  </div>
</div>
{% include travel/data.html %}
