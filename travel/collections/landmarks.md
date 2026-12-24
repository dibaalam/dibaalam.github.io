---
layout: default
title: Landmarks
description: A passport of world landmarks. The ones Diba Alam has visited are stamped and dated, and the rest are waiting.
permalink: /travel/collections/landmarks/
hide_footer: true
---
{% include travel/collect.html %}
{%- comment -%}
  The landmarks come from _data/landmarks.yml, and the trips say which are visited. Each continent gets a page
  of six, or more pages if it has more than that. Scrolling turns the pages: tools/travel/src/book.js.
{%- endcomment -%}
{%- assign order = "Europe,Asia,North America,Africa,South America,Oceania,Antarctica" | split: "," -%}
{%- assign earned_ids = "" | split: "" -%}
{%- for trip in travel_trips -%}{%- for id in trip.landmarks -%}{%- assign earned_ids = earned_ids | push: id -%}{%- endfor -%}{%- endfor -%}
{%- assign earned = 0 -%}
{%- assign narrow = 1 -%}
{%- assign unesco_earned = 0 -%}
{%- capture tabs -%}{%- endcapture -%}
{%- capture rows -%}{%- endcapture -%}
{%- for landmark in site.data.landmarks -%}
  {%- if landmark.unesco and earned_ids contains landmark.id -%}{%- assign unesco_earned = unesco_earned | plus: 1 -%}{%- endif -%}
{%- endfor -%}
{%- capture pages -%}
  {%- for continent in order -%}
    {%- assign mine = "" | split: "" -%}
    {%- assign mine_earned = 0 -%}
    {%- for landmark in site.data.landmarks -%}
      {%- assign place = site.data.countries[landmark.country] | default: site.data.territories[landmark.country] -%}
      {%- assign on = landmark.continent | default: place.continent -%}
      {%- if on == continent -%}
        {%- assign mine = mine | push: landmark -%}
        {%- if earned_ids contains landmark.id -%}{%- assign mine_earned = mine_earned | plus: 1 -%}{%- endif -%}
      {%- endif -%}
    {%- endfor -%}
    {%- if mine.size == 0 -%}{%- continue -%}{%- endif -%}
    {%- assign earned = earned | plus: mine_earned -%}
    {%- assign slug = continent | slugify -%}
    {%- assign short = continent | replace: "North ", "N. " | replace: "South ", "S. " -%}
    {%- capture tabs -%}{{ tabs }}<li><a href="#{{ slug }}" title="{{ continent }}: {{ mine_earned }} of {{ mine.size }}">{{ short }}</a></li>{%- endcapture -%}
    {%- capture rows -%}{{ rows }}<li><a href="#{{ slug }}"><span>{{ continent }}</span> <b>{{ mine_earned }} of {{ mine.size }}</b></a></li>{%- endcapture -%}
    {%- assign last = mine.size | minus: 1 -%}
    {%- for start in (0..last) -%}
      {%- assign skip = start | modulo: 6 -%}
      {%- if skip != 0 -%}{%- continue -%}{%- endif -%}
      {%- assign group = mine | slice: start, 6 -%}
      {%- assign narrow = narrow | plus: 1 -%}
      {%- assign side = narrow | modulo: 2 %}
<section class="travel-page {% if side == 0 %}is-left{% else %}is-right{% endif %}"{% if start == 0 %} id="{{ slug }}"{% endif %} data-name="{{ continent }}" aria-label="{{ continent }}{% if start > 0 %}, continued{% endif %}">
  {% if start == 0 %}<h2>{{ continent }} <span>{{ mine_earned }} of {{ mine.size }}</span></h2>{% else %}<p class="travel-page-title" aria-hidden="true">{{ continent }}</p>{% endif %}
  <ul>{% for landmark in group %}{% include travel/badge.html landmark=landmark %}{% endfor %}</ul>
</section>
    {%- endfor -%}
  {%- endfor -%}
  {%- if side == 0 %}
<div class="travel-page is-right" data-wide-only></div>
  {%- endif -%}
{%- endcapture -%}
{%- comment -%} How many times the book turns: two pages at a time on a wide screen, one on a phone {%- endcomment -%}
{%- assign wide = narrow | divided_by: 2 | plus: 1 -%}
<div class="travel">
  {% include travel/nav.html %}
  <div class="travel-passport" data-passport style="--wide: {{ wide }}; --narrow: {{ narrow }}">
    <div class="travel-passport-stage" data-passport-stage>
      {% include travel/collections-nav.html %}
      <header class="travel-passport-head">
        <h1 class="travel-headline">Landmarks</h1>
        <p class="travel-lede">{{ earned }} of {{ site.data.landmarks.size }} stamped.<span class="travel-passport-hint"> Scroll to turn the pages.</span></p>
      </header>
      <p class="travel-sr" role="status" data-passport-status></p>
      <div class="travel-book-area">
        <div class="travel-book" data-book>
          <ul class="travel-book-tabs" aria-label="Pages">
            <li class="travel-book-start"><a href="#start">Start</a></li>{{ tabs }}
          </ul>
          <div class="travel-page is-right is-cover" data-name="Cover">
            <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="34"/><ellipse cx="50" cy="50" rx="14" ry="34"/><path d="M16 50h68M21 33h58M21 67h58"/><path d="M8 62C30 84 72 78 92 34M92 34l-9 4M92 34l1 10"/></svg>
            <p>Passport</p>
            <p>Landmarks of the world</p>
          </div>
          <div class="travel-page is-left is-inside" data-wide-only></div>
          <section class="travel-page is-right" id="start" data-name="First page" aria-label="First page">
            <p class="travel-page-title">Bearer</p>
            <p class="travel-bearer">Diba Alam</p>
            <dl>
              <div><dt>Stamped</dt><dd>{{ earned }}<span> of {{ site.data.landmarks.size }}</span></dd></div>
              <div><dt>UNESCO sites</dt><dd>{{ unesco_earned }}</dd></div>
            </dl>
            <ul class="travel-passport-rows">{{ rows }}</ul>
            <p class="travel-passport-key">A filled badge is somewhere I've been. Choose one to see the trip.</p>
          </section>
          {{ pages }}
        </div>
      </div>
    </div>
  </div>
  <script>
    // Set before the first paint, so the page never jumps. Without JavaScript the pages are simply listed.
    document.querySelector('[data-passport]').classList.add('is-book');
  </script>
</div>
<script type="module" src="{{ '/assets/travel/js/book.js' | relative_url }}"></script>
