---
layout: default
title: Cruises
description: The cruise lines and ships Diba Alam has sailed on, and a log of cruise ducks.
permalink: /travel/collections/cruises/
hide_footer: true
---
{% include travel/collect.html %}
{%- comment -%} Lines and ships come from _data/cruise_lines.yml. Each trip says which ships were sailed, and which ducks were spotted. {%- endcomment -%}
{%- assign sailed = "" | split: "" -%}
{%- assign duck_count = 0 -%}
{%- for trip in travel_trips -%}
  {%- for ship in trip.ships -%}{%- assign sailed = sailed | push: ship -%}{%- endfor -%}
  {%- for duck in trip.ducks -%}{%- assign duck_count = duck_count | plus: 1 -%}{%- endfor -%}
{%- endfor -%}
{%- assign sailed = sailed | uniq -%}
{%- assign line_count = 0 -%}
{%- capture done -%}{%- endcapture -%}
{%- capture todo -%}{%- endcapture -%}
{%- for line in site.data.cruise_lines -%}
  {%- assign mine = 0 -%}
  {%- capture mine_ships -%}
    {%- assign known = line.ships -%}
    {%- if line.past.size > 0 -%}{%- assign known = line.ships | concat: line.past -%}{%- endif -%}
    {%- for ship in known -%}{%- if sailed contains ship -%}
      {%- assign mine = mine | plus: 1 -%}
      {%- assign latest = nil -%}
      {%- assign years = "" -%}
      {%- assign is_sample = false -%}
      {%- for trip in travel_trips -%}{%- if trip.ships contains ship -%}
        {%- unless latest -%}{%- assign latest = trip -%}{%- endunless -%}
        {%- if trip.sample -%}{%- assign is_sample = true -%}{%- endif -%}
        {%- assign year = trip.start | slice: 0, 4 -%}
        {%- if years == "" -%}{%- assign years = year -%}{%- else -%}{%- assign years = year | append: ", " | append: years -%}{%- endif -%}
      {%- endif -%}{%- endfor %}
        <li><a href="{{ '/travel/trips/' | relative_url }}?trip={{ latest.id }}"><strong>{{ ship | escape }}</strong> <small>{% if is_sample %}Sample · {% endif %}{{ years }}</small></a></li>
    {%- endif -%}{%- endfor -%}
  {%- endcapture -%}
  {%- capture card %}
      <li class="cruise-line{% if mine > 0 %} is-sailed{% endif %}">
        <div class="cruise-line-head">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle class="edge" cx="60" cy="60" r="55"/>
            {% if mine > 0 %}<circle class="ring" cx="60" cy="60" r="47"/>{% endif %}
            <path class="art" transform="translate(28 28)" d="M6 38h52l-7 13H13zM12 38v-8h38l3 8M17 30v-7h26l3 7M34 23l2-11h9l-2 11M35 17h9M23 23v-7h5v7M18 34h.1M25 34h.1M32 34h.1M39 34h.1M46 34h.1M4 58c5-3 9-3 14 0s9 3 14 0 9-3 14 0 9 3 14 0"/>
          </svg>
          <div>
            <h3>{{ line.name | escape }}</h3>
            <p>{% if mine > 0 %}{{ mine }} sailed, {% endif %}{{ line.ships.size }} ships{% if mine > 0 %} in the fleet{% endif %}{% if mine == 0 %}<span class="travel-sr">, not sailed yet</span>{% endif %}</p>
          </div>
        </div>
        <details>
          <summary>See the fleet<span class="travel-sr">: {{ line.name | escape }}</span></summary>
          {% if mine > 0 %}<ul class="cruise-sailed">{{ mine_ships }}
          </ul>{% endif %}
          <ul class="cruise-fleet">{% for ship in line.ships %}<li{% if sailed contains ship %} class="is-sailed"{% endif %}>{{ ship | escape }}{% if sailed contains ship %}<span class="travel-sr">, sailed</span>{% endif %}</li>{% endfor %}</ul>
        </details>
      </li>
  {%- endcapture -%}
  {%- if mine > 0 -%}
    {%- assign line_count = line_count | plus: 1 -%}
    {%- capture done -%}{{ done }}{{ card }}{%- endcapture -%}
  {%- else -%}
    {%- capture todo -%}{{ todo }}{{ card }}{%- endcapture -%}
  {%- endif -%}
{%- endfor -%}
<div class="travel travel-cruises">
  {% include travel/nav.html %}
  {% include travel/collections-nav.html %}
  <header class="travel-page-head">
    <h1 class="travel-headline">Cruises</h1>
    <p class="travel-lede">{{ line_count }} of {{ site.data.cruise_lines.size }} cruise lines, {{ sailed.size }} {% if sailed.size == 1 %}ship{% else %}ships{% endif %} and {{ duck_count }} {% if duck_count == 1 %}duck{% else %}ducks{% endif %} so far.</p>
  </header>

  <h2 class="travel-subhead">Lines and ships</h2>
  <ul class="cruise-lines">{{ done }}{{ todo }}
  </ul>

  <h2 class="travel-subhead" id="ducks">Duck log</h2>
  <p class="travel-note">Cruisers hide rubber ducks around the ship for each other to find. These are the ones I've spotted.</p>
  {% if duck_count > 0 %}
  <ul class="duck-shelf">
    {% for trip in travel_trips %}{% for duck in trip.ducks %}
    <li>
      <div class="duck-spot">{% if duck.photo %}{% capture duck_alt %}A {{ duck.size }} {{ duck.colour }} rubber duck{% endcapture %}<img src="{{ '/assets/images/ducks/' | append: duck.photo | relative_url }}" alt="{{ duck.alt | default: duck_alt | escape }}" width="110" height="110" loading="lazy">{% else %}{% include travel/duck.html colour=duck.colour size=duck.size %}{% endif %}</div>
      <dl>
        <div><dt>Location</dt><dd>{{ duck.location | escape }}</dd></div>
        <div><dt>Ship</dt><dd><a href="{{ '/travel/trips/' | relative_url }}?trip={{ trip.id }}">{{ duck.ship | default: trip.ships.first | escape }}</a></dd></div>
        <div><dt>Size</dt><dd>{{ duck.size | capitalize }}</dd></div>
        <div><dt>Colour</dt><dd>{{ duck.colour | capitalize }}</dd></div>
        {% if trip.sample %}<div><dt>Note</dt><dd>Sample</dd></div>{% endif %}
      </dl>
    </li>
    {% endfor %}{% endfor %}
  </ul>
  {% else %}
  <p>No ducks yet.</p>
  {% endif %}
</div>
