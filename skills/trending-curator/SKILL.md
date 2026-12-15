---
name: trending-curator
description: Collect recent technology and science news, find first-hand discussions, and turn a selected source into a cited Aimake manuscript that follows the creator's existing style.
version: 1.1.0
author: Aimake Studio
tags:
  - tech-news
  - content-strategy
  - deck-synthesis
---

# Trending Tech Curator

## Find an angle

Call `aimake_radar_topics` with the user's keywords. Use the source's date and permanent URL when presenting each candidate. The radar covers the current UTC date and the preceding 29 calendar dates. With Hacker News or Reddit, the timestamp dates the discussion. Check the linked article for its own publication date. Ranking and vote counts describe activity around a post.

The default feeds include Google AI, Google DeepMind, OpenAI, NASA, IT之家 and Hacker News. For a particular publication, set `rssUrls` to its feed. For community leads, use `category: "real-discussion"`. An empty list means that no dated item matched the requested sources and window. A creator can also supply an original post directly through `aimake_intake_source`.

Present a short shortlist with a concrete question for each item. Where available, link the announcing organization or author and a discussion that addresses the same work. For an existing project with newly active discussion, date the discussion explicitly.

## Write the selected manuscript

1. Pass the chosen record to `aimake_radar_draft` as `item`. This yields a starter `.deck.md` with its source citations. Carry that record forward across turns so a feed refresh cannot change the choice.
2. Read the original announcement and any discussion cited. Store attributable facts, dates, units and source links in the workspace. Separate the writer's proposed experiment or inference from a reported result. Verify a quote against the original text before including it.
3. Read the creator's brief, approved previous work and relevant wiki context. Retain the edition, typography, tone, citation convention and visual rhythm that the creator chose for the series.
4. Lead with the subject and the reader's question. Use a photograph or illustration where it explains the event. Keep the headline and source labels as editable text. Include a comparison or metric only when the source supplies its value and unit. Identify concept illustrations and credit original photography.
5. Render the result, inspect the mobile layout, and keep the source manuscript with the delivery. Record the approved editorial decisions and attribution in the workspace for the next issue.

## CLI workflow

Save a shortlist to retain the same results and order while editing. These commands can run in the chosen workspace.

~~~sh
aimake radar --rss https://www.nasa.gov/feed/ --keywords Cygnus --json > topics.json
aimake radar 1 --from topics.json -t xhs-warm-magazine -a 3:4 -o cygnus.deck.md
aimake render cygnus.deck.md -f html -o cygnus.html
~~~

For a portrait photo essay, use `edition: photo-essay` with `xhs-warm-magazine` and a 3:4 aspect. Attach a source URL in each relevant scene's `cite` and supply the publication or discussion title in `cite-label`. Retain the full source record and the final draft when handing off to another host.
