// Research page: draws the project chart and filters the bibliography by project.
// Without JavaScript the page still shows the full list. Data: _data/research.yml
(() => {
  const { axes, projects, other } = JSON.parse(document.getElementById("research-data").textContent);
  const trees = JSON.parse(document.getElementById("tree-links").textContent);
  const $ = (id) => document.getElementById(id);
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const RADIUS = [0.03, 0.33, 0.62, 0.92]; // levels 0 to 3, as on the HEAL slide

  const point = (i, r, c, size) => {
    const a = (i * 2 * Math.PI) / axes.length;
    return [(c + Math.sin(a) * r * size).toFixed(1), (c - Math.cos(a) * r * size).toFixed(1)];
  };
  const shape = (radii, c, size) => "M" + radii.map((r, i) => point(i, r, c, size)).join("L") + "Z";
  const grid = (c, size) =>
    `<path d="${shape(Array(axes.length).fill(1), c, size)}" fill="none" stroke="var(--global-divider-color)" stroke-width="1.5"/>` +
    axes.map((_, i) => `<path d="M${c},${c}L${point(i, 1, c, size)}" stroke="var(--global-divider-color)"/>`).join("");
  const radii = (p) => p.levels.map((level) => RADIUS[level]);

  const layer = (p) => {
    const dots = radii(p).map((r, i) => {
      const [x, y] = point(i, r, 300, 182);
      return `<circle cx="${x}" cy="${y}" r="5.5" fill="var(--${p.id})" stroke="var(--global-bg-color)" stroke-width="1.5"/>`;
    });
    const area = `<path d="${shape(radii(p), 300, 182)}" fill="var(--${p.id}-fill)" stroke="var(--${p.id})" stroke-width="3" stroke-linejoin="round"/>`;
    return `<g data-layer="${p.id}">${area}${dots.join("")}</g>`;
  };
  const corner = (item, i) => {
    const [x, y] = point(i, 1.34, 300, 182);
    const icon = `<i class="fa-solid fa-${item.icon}" aria-hidden="true"></i>`;
    return `<button type="button" class="axis" data-axis="${i}" aria-pressed="false" style="left:${x / 6}%;top:${y / 6}%">${icon}${esc(item.name)}</button>`;
  };
  const thumbnail = (p) =>
    `<svg viewBox="0 0 100 100" aria-hidden="true">${grid(50, 46)}<path d="${shape(radii(p), 50, 46)}" fill="var(--${p.id}-fill)" fill-opacity=".45" stroke="var(--${p.id})" stroke-width="2.5" stroke-linejoin="round"/></svg>`;

  $("radar").innerHTML =
    `<svg viewBox="0 0 600 600" role="img" aria-label="Chart of ${projects.length} projects over ${axes.length} topics and methods">` +
    `${grid(300, 182)}${[...projects].reverse().map(layer).join("")}</svg>${axes.map(corner).join("")}`;
  $("pick").innerHTML = projects
    .map(
      (p) =>
        `<button type="button" data-k="${p.id}" aria-pressed="false" style="--c:var(--${p.id})">${thumbnail(p)}` +
        `<div><b>${esc(p.name)}</b><span>${esc(p.summary)}</span></div></button>`
    )
    .join("");
  $("chips").innerHTML = [{ id: "all", name: "All" }, ...projects, { id: "other", name: other }]
    .map((p) => `<button type="button" data-k="${p.id}" style="--c:var(--${p.id})">${esc(p.name)}</button>`)
    .join("");
  $("research-hero").hidden = false;

  // Tag every bibliography entry with its project.
  const entries = [...document.querySelectorAll(".publications ol.bibliography > li")].map((li) => {
    const body = li.querySelector(".title").parentElement;
    const project = projects.find((p) => p.papers.includes(body.id)) || { id: "other", name: other };
    const tag = document.createElement("div");
    tag.className = "project-tag";
    tag.style.setProperty("--c", `var(--${project.id})`);
    tag.textContent = project.name;
    const links = body.querySelector(".links");
    links.before(tag);
    if (trees.papers.includes(body.id)) {
      const tree = document.createElement("a");
      tree.className = "btn btn-sm z-depth-0";
      tree.href = `${trees.page}#${body.id}`;
      tree.textContent = "Citation tree";
      links.append(tree);
    }
    return { li, id: project.id };
  });

  let selected = null;
  let axis = null;
  const update = () => {
    const current = projects.find((p) => p.id === selected);
    const isActive = (p) => (selected ? p.id === selected : axis === null || p.levels[axis] > 1);

    projects.forEach((p) => {
      const solo = p.id === selected;
      const group = document.querySelector(`[data-layer="${p.id}"]`);
      group.querySelector("path").style.cssText = `opacity:${isActive(p) ? 1 : 0.07};fill-opacity:${solo ? 0.42 : 0.2}`;
      group.querySelectorAll("circle").forEach((dot) => (dot.style.opacity = solo ? 1 : 0));
      const button = $("pick").querySelector(`[data-k="${p.id}"]`);
      button.classList.toggle("off", !isActive(p));
      button.setAttribute("aria-pressed", solo);
    });
    document.querySelectorAll(".research .axis").forEach((button, i) => {
      button.classList.toggle("off", current ? current.levels[i] < 2 : axis !== null && axis !== i);
      button.setAttribute("aria-pressed", axis === i);
    });
    const chip = selected || (axis === null ? "all" : "");
    document.querySelectorAll("#chips button").forEach((button) => button.setAttribute("aria-pressed", button.dataset.k === chip));

    const shown = new Set(projects.filter(isActive).map((p) => p.id));
    if (selected === "other" || (!selected && axis === null)) shown.add("other");
    entries.forEach((entry) => entry.li.classList.toggle("project-hidden", !shown.has(entry.id)));
    document.querySelectorAll(".publications ol.bibliography").forEach((list) => {
      const empty = !list.querySelector(":scope > li:not(.project-hidden)");
      list.classList.toggle("project-hidden", empty);
      list.previousElementSibling.classList.toggle("project-hidden", empty);
    });

    let text = "";
    if (current) {
      text = `<p class="question">${esc(current.question)}</p><p>${esc(current.description)}</p>`;
      if (!current.papers.length) text += "<p>No publications yet.</p>";
    } else if (axis !== null) {
      text = `<p>Showing projects that draw strongly on ${esc(axes[axis].name)}.</p>`;
    }
    $("about-project").innerHTML = text;
  };

  document.querySelector(".research").addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.axis) {
      const i = Number(button.dataset.axis);
      axis = axis === i ? null : i;
      selected = null;
    } else if (button.dataset.k) {
      selected = button.dataset.k === "all" || button.dataset.k === selected ? null : button.dataset.k;
      axis = null;
    }
    update();
  });
  update();
})();
