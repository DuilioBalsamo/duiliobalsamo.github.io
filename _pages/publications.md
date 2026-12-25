---
layout: page
permalink: /publications/
title: Publications
description: Peer-reviewed papers, preprints, doctoral thesis, and work in progress.
nav: true
nav_order: 2
---

<!-- _pages/publications.md -->

<!-- Bibsearch Feature -->

{% include bib_search.liquid %}

<div class="publications">

<h2>Journal articles and conference proceedings</h2>

{% bibliography --query @article,@inproceedings %}

<h2>Preprints</h2>

{% bibliography --group_by none --query @unpublished %}

<h2>Doctoral thesis</h2>

{% bibliography --group_by none --query @phdthesis %}

<h2>Submitted and in preparation</h2>

{% bibliography --group_by none --query @misc %}

</div>
