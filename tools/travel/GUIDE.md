# Travel log guide

How to add to the travel pages by hand. This file is not published on the site, but anyone who can see the repo can read it.

## Where everything goes

| To add | Edit |
| --- | --- |
| A trip, with its cities and countries | a new file in `_data/trips/` |
| Where home is | `_data/home.yml` |
| A visited landmark | `landmarks:` in that trip's file |
| A cruise ship you sailed on | `ships:` in that trip's file |
| A duck | `ducks:` in that trip's file |
| An airport | `_data/airports.yml` |
| An overview or tips for a country | its file in `_countries/` |
| A landmark that isn't in the passport yet | `_data/landmarks.yml` |
| A ship or cruise line that isn't listed yet | `_data/cruise_lines.yml` |

You never mark a country, territory, city, continent or region as visited. The pages work those out from your trips.

## Every time you change something

1. Edit and save the files.
2. Run the checker from the repo's main folder:

   ```
   npm run travel
   ```

   Fix every `Error` and read every `Warning`. For a country you haven't logged before, this also creates its page and region map.
3. Look at the result:

   ```
   bundle exec jekyll serve
   ```

   Open <http://localhost:4000/travel/>. Press Ctrl+C in the terminal to stop.
4. Commit everything, including any files the checker created, and push. The site updates when the change reaches `main`.

On a new computer, run `npm install` and `bundle install` once first.

**Publishing does not run the checker, so don't skip step 2.**

## Privacy rules

- Trip dates are a month and year, like `2024-09`. Never write an exact day, even in a comment or file name.
- The airports file holds codes and cities only. No dates, airlines or flight numbers.
- Git keeps old versions. Something private that you commit and later delete can still be found in the history.
- Remove the date and location from photos before adding them. In Windows: right-click the photo, then Properties, Details, "Remove Properties and Personal Information". The checker looks for these in duck photos only.

## Add a trip

Make a new file in `_data/trips/`, for example `portugal-2024.yml`:

```yaml
id: portugal-2024
title: "Lisbon and Porto"
start: 2024-09
end: 2024-09
stops:
  - { place: Lisbon, country: "PT", lat: 38.72, lng: -9.14 }
  - { place: Porto, country: "PT", lat: 41.15, lng: -8.61, by: train }
```

| Line | What to write |
| --- | --- |
| `id` | The file name without `.yml` |
| `title` | The name shown on the site, in quotes |
| `start`, `end` | Months, like `2024-09`. You can leave out `end` if it is the same month |
| `stops` | The places, in the order you went |

Each stop has:

| Part | What to write |
| --- | --- |
| `place` | The city. Spell it the same way in every trip, or it counts as two cities |
| `country` | The two-letter code, in quotes. Look it up in `_data/countries.yml` or `_data/territories.yml` |
| `lat`, `lng` | The coordinates. In Google Maps, right-click the city: the first number is `lat`, the second is `lng`. Two decimals is plenty |
| `by` | How you got there: `flight`, `train`, `bus`, `car`, `ferry` or `cruise`. Write `unknown` if you know the order but not the transport: the map draws a thin line. Leave it out if you don't know the order: no line is drawn |
| `ship` | Optional. For a trip with more than one sailing: the ship you boarded at this stop, in quotes. The stops are then listed under each ship |
| `side: true` | Optional. For a day trip, such as a bus tour from a cruise port. List it after the stop it set out from. The route carries on from that stop |
| `city: false` | Optional. For a sight or area that isn't a city, such as Delos: it gets a pin, but isn't counted as a city |
| `visit: false` | Optional. For a layover: the stop is drawn on the map but not counted |
| `via` | Optional. Extra points that bend the line, so a cruise or ferry stays on water: `via: [[41.6, 3.6], [42.8, 4.9]]`. Each is `[lat, lng]` |

If you only remember the country, write just that: `- { country: "JP" }`. The country counts and gets its page, with no pin or line until you add the cities.

To keep an unfinished trip off the site, add the line `draft: true`. The file can still be read in the repo if the repo is public.

Leave home out of your trips and start with the first place you visited. Home is set once in `_data/home.yml`: it gets a pin on the maps, and its city, region and country always count.

What gets a pin: a real town gets one and counts as a city. A well-known sight away from any town gets one with `city: false`. A small place close to a bigger stop goes under `activities:` instead.

To remember smaller things you did, add them above `stops:`. They show under the stops when the trip is chosen, with no pin:

```yaml
activities:
  - "Whale watching by boat from Auke Bay, Juneau"
```

## Add a landmark

Find the landmark's `id` in `_data/landmarks.yml`, then list it in the trip's file, above `stops:`:

```yaml
landmarks: [eiffel-tower, colosseum]
```

Its badge fills in and shows the month of the first trip that lists it.

If it isn't in the passport yet, add a line to `_data/landmarks.yml` first:

```yaml
- { id: belem-tower, name: "Belém Tower", country: "PT", unesco: true }
```

Leave out `unesco: true` if it isn't a World Heritage Site. The badge shows a star until it has a drawing (see "Swap in your own art").

## Add a cruise

A cruise is a trip. Use `by: cruise` for its stops, and name the ship above `stops:`, spelled as it is in `_data/cruise_lines.yml`:

```yaml
ships: ["MSC World Europa"]
```

If the ship isn't there, add it to its cruise line's `ships:` list, newest first. If it has left the fleet, use `past:` instead:

```yaml
  past:
    - "Name of the ship"
```

For a new cruise line, copy the shape of an existing one: `- name:`, `ships:` and `past:`.

## Add a duck

Ducks go in the file of the trip where you found them, above `stops:`. That trip needs `ships:` too.

```yaml
ducks:
  - { location: "Naples, Italy", size: small, colour: yellow }
  - { location: "Valletta, Malta", size: large, colour: blue, photo: valletta-duck.jpg }
```

| Part | What to write |
| --- | --- |
| `location` | Where you found it, in quotes |
| `size` | `small`, `medium` or `large` |
| `colour` | `yellow`, `pink`, `blue`, `green`, `purple`, `orange`, `white` or `red` |
| `photo` | Optional. The name of a photo you put in `assets/images/ducks/` (create that folder the first time). Without one, the duck is drawn |
| `alt` | Optional. A description of the photo for people who can't see it |
| `ship` | Only needed if the trip has more than one ship. Otherwise the trip's first ship is used |

## Add an airport

Add a line to `_data/airports.yml`. The order doesn't matter, because the page sorts by code.

```yaml
- { code: YYZ, city: Toronto }
```

List each airport once. The tag's shape and colour are chosen for you. To choose them yourself, add either or both:

```yaml
- { code: LIS, city: Lisbon, tag: arch, colour: coral }
```

- `tag`: `stub`, `square`, `strip`, `round`, `ticket` or `arch`
- `colour`: `sand`, `periwinkle`, `indigo`, `paper`, `coral` or `sky`

Airports aren't linked to trips. An airport in a trip doesn't appear here until you add it.

## Write a country page

Add a trip there and run `npm run travel`. It creates a file such as `_countries/portugal.md`; territories get one too. The checker never changes the file after that, so your writing is safe.

```markdown
---
code: "PT"
title: "Portugal"
description: "Trips, places and regions visited in Portugal, from Diba Alam's travel log."
tips:
  - "Buy train tickets early."
  - "Tips can have [links](https://example.com)."
---
Write your overview here, below the second line of dashes.
```

Keep any other lines the checker put at the top, such as `permalink`. The overview and tips are both optional.

The capital, population, currency and language come from `_data/country_facts.yml`. You can edit them there.

## Change or remove something

- **Change an entry:** edit its line, then run the checker.
- **Remove a trip:** delete its file. If that was your only trip to a country, the checker warns that the country's page has no trips. Delete that page from `_countries/`, unless you want to keep it online with "0 trips".
- **Rename a trip's file:** change its `id` to match. Old links to that trip will stop selecting it.

## Swap in your own art

| Art | How |
| --- | --- |
| Flags | Replace `assets/images/flags/<code>.svg`, with the code in lowercase, such as `pt.svg`. Use a 4 by 3 shape. It changes everywhere |
| Landmarks | Save a 64 by 64 SVG as `_includes/travel/landmarks/<id>.svg`, and add `drawn: true` to its line in `_data/landmarks.yml` |
| Ducks | One drawing, in `_includes/travel/duck.html`, is used for all of them. Keep the `bill`, `body`, `wing` and `eye` classes, because the colours depend on them |

A landmark needs a layer named `colour` (flat fills) and, above it, one named `lines` (strokes, not outlined). In Figma, export the frame with "Include id attribute" on. Landmarks you haven't visited show only the lines, in grey. `eiffel-tower.svg` is an example.

## If something goes wrong

| Problem | Likely cause |
| --- | --- |
| "id should be ..." | The `id` and the file name don't match |
| "does not look like it is in ..." | `lat` and `lng` are swapped, or a minus sign is missing. West and south are negative |
| "write Norway as "NO", with quotes" | Without quotes, `NO` is read as "false" |
| "is not in _data/cruise_lines.yml" | The ship is spelled differently there, or needs adding |
| An error about indentation or mapping | A missing quote, comma or bracket, or uneven spaces. Put quotes around any text that contains a colon or a comma |
| The change isn't on the live site | It hasn't reached `main`, or the build failed. Check the Actions tab on GitHub |

If you edit the map or page scripts in `tools/travel/src/`, run `npm run travel:js` afterwards, or nothing changes on the site.
