---
layout: default
title: Airports
description: The airports Diba Alam has passed through, as a wall of baggage tags.
permalink: /travel/collections/airports/
hide_footer: true
---
{%- comment -%} Airports come from _data/airports.yml, and never from the trips: that would show when each one was used. {%- endcomment -%}
{%- assign airports = "" | split: "" -%}
{%- if site.data.airports.size > 0 -%}{%- assign airports = site.data.airports | sort: "code" -%}{%- endif -%}
{%- assign samples = airports | where: "sample", true -%}
<div class="travel travel-airports">
  {% include travel/nav.html %}
  {% include travel/collections-nav.html %}
  <header class="travel-page-head">
    <h1 class="travel-headline">Airports</h1>
    <p class="travel-lede">{{ airports.size }} {% if airports.size == 1 %}airport{% else %}airports{% endif %} so far, layovers included.{% if samples.size > 0 %} These are samples for now.{% endif %}</p>
  </header>
  <ul class="airport-wall">
    {% for airport in airports %}{% include travel/airport-tag.html airport=airport %}{% endfor %}
  </ul>
</div>
