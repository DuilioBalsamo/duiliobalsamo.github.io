---
layout: page
permalink: /publications/
title: Research
description: Computational social science methods to study health behaviours and attitudes
nav: true
nav_order: 2
---

<!-- _pages/publications.md: projects and chart values live in _data/research.yml -->

<link rel="stylesheet" href="{{ '/assets/css/research.css' | relative_url }}?v={{ site.time | date: '%s' }}">

<div class="research">

I trained as a physicist of complex systems and now work on questions from the social sciences and public health. I study how what people read, share and discuss online relates to their decisions about health, from opioid use to vaccination and, more recently, trust in AI-generated information. I work with large collections of digital traces, often combined with surveys, and analyse them with statistics, machine learning and natural language processing. Each project combines topics and methods differently.

<div class="hero" id="research-hero" hidden>
  <div class="radar" id="radar"></div>
  <div class="pick" id="pick" role="group" aria-label="Projects"></div>
</div>

<h2>Papers and work in progress</h2>

<p>The published papers also have a <a href="{{ '/citation-trees/' | relative_url }}">citation tree</a>, which shows the research each one grows from and the research that grows from it.</p>

<div class="chips" id="chips" role="group" aria-label="Filter by project"></div>
<div class="about-project" id="about-project" aria-live="polite"></div>

{% include bib_search.liquid %}

<div class="publications">

{% bibliography %}

</div>
</div>

<script type="application/json" id="research-data">{{ site.data.research | jsonify }}</script>
<script type="application/json" id="tree-links">{"page": {{ '/citation-trees/' | relative_url | jsonify }}, "papers": {{ site.data.citation_trees.papers | map: 'key' | jsonify }}}</script>
<script src="{{ '/assets/js/research.js' | relative_url }}?v={{ site.time | date: '%s' }}" defer></script>
