---
layout: page
permalink: /citation-trees/
title: Roots and branches
description: The research my papers grow from, and the research that grows from them
nav: false
---

<!-- _pages/citation-trees.md: papers and works live in _data/citation_trees/, the drawing in assets/js/citation-trees.js -->

<link rel="stylesheet" href="{{ '/assets/css/citation-trees.css' | relative_url }}?v={{ site.time | date: '%s' }}">

<div class="trees" id="trees">

<div class="intro" id="intro">
<p>Each tree is one of <a href="{{ '/publications/' | relative_url }}">my papers</a>, planted in the year it came out. The works it cites are its roots, the works that cite it are its branches.</p>
</div>

<div class="fields" id="fields" role="group" aria-label="Highlight a research field"></div>

<div class="wide">
  <div class="canvas" id="canvas">
    <svg id="tree" role="group" aria-label="Citation trees. The same works are listed in the table below."></svg>
    <div class="tip" id="tip" hidden></div>
  </div>
</div>

<div class="scale" id="scale"></div>

<noscript><p>The drawing needs JavaScript. The papers are listed on the <a href="{{ '/publications/' | relative_url }}">Research</a> page.</p></noscript>

<details>
  <summary>All works in a table</summary>
  <div class="scroll">
    <table>
      <thead><tr><th>Year</th><th>Work</th><th id="place-head">Tree</th><th>Field</th><th>Citations</th></tr></thead>
      <tbody id="rows"></tbody>
    </table>
  </div>
</details>

<details>
  <summary>About the data</summary>
  <p>Works, citations and fields come from <a href="https://openalex.org/">OpenAlex</a>, as of 26 December 2026. A work’s field is that of its main topic, which OpenAlex assigns automatically. Health includes medicine, nursing, health professions and pharmacology; Mathematics is mostly epidemic modelling.</p>
  <p>Dots move slightly from their year so that they do not overlap. The topics inside each tree were assigned with the help of AI, from titles and subjects. <span id="note"></span></p>
</details>

</div>

<script type="application/json" id="tree-papers">{{ site.data.citation_trees.papers | jsonify }}</script>
<script type="application/json" id="tree-works">{{ site.data.citation_trees.works | jsonify }}</script>
<script src="{{ '/assets/js/citation-trees.js' | relative_url }}?v={{ site.time | date: '%s' }}" defer></script>
