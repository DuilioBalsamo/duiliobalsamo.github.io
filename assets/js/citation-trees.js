// Citation trees: every paper side by side, or one paper at a time (/citation-trees/#<bibliography key>).
// Height is the year, dot size the number of citations, colour the research field. Data: _data/citation_trees/
(() => {
  const $ = (id) => document.getElementById(id);
  const json = (id) => JSON.parse($(id).textContent);
  const root = $("trees");
  const svg = $("tree");
  const tip = $("tip");
  const intro = $("intro");
  const overview = [...intro.childNodes];
  const format = (n) => n.toLocaleString("en-US");

  const FIELDS = {
    health: "Health",
    social: "Social sciences",
    cs: "Computer science",
    psy: "Psychology",
    math: "Mathematics",
    rest: "Other fields",
  };
  const GROUP = {
    Medicine: "health",
    Nursing: "health",
    "Health Professions": "health",
    "Pharmacology, Toxicology and Pharmaceutics": "health",
    "Social Sciences": "social",
    "Computer Science": "cs",
    Psychology: "psy",
    Mathematics: "math",
  };

  const papers = json("tree-papers");
  const works = json("tree-works").map((w) => ({
    ...w,
    year: Number(w.year),
    citations: Number(w.citations),
    above: w.relation === "citing",
    group: GROUP[w.field] || "rest",
    seed: (Number(w.id.slice(1)) % 89) / 89 - 0.5, // a stable sideways offset
  }));
  const lastYear = Math.max(...papers.map((p) => p.year), ...works.map((w) => w.year));
  const paperById = (id) => papers.find((p) => p.id === id);

  let paper = null; // the paper shown alone, or null for all of them
  let shown = [];
  let picked = null; // a field, or a topic of the single tree
  let width = 0;

  /* ---------- small helpers ---------- */

  const draw = (name, attributes, parent, text) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", name);
    Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
    if (text !== undefined) node.textContent = text;
    parent.append(node);
    return node;
  };
  const html = (name, text, attributes = {}) => {
    const node = document.createElement(name);
    node.textContent = text;
    Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
    return node;
  };
  const radius = (citations, scale) => scale * (3.5 + 3.1 * Math.log10(1 + citations));
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const wrap = (text, fits) => {
    const lines = [""];
    text.split(" ").forEach((word) => {
      const last = lines.length - 1;
      const longer = `${lines[last]} ${word}`.trim();
      if (lines[last] && !fits(longer)) lines.push(word);
      else lines[last] = longer;
    });
    return lines;
  };
  // Move overlapping dots apart; `settle` keeps each one near its place.
  const spread = (dots, gap, steps, pull, settle) => {
    for (let step = 0; step < steps; step++) {
      dots.forEach((d) => (d.x += (d.homeX - d.x) * pull));
      for (let i = 0; i < dots.length; i++) {
        for (let j = i + 1; j < dots.length; j++) {
          const [a, b] = [dots[i], dots[j]];
          const dx = b.x - a.x || 0.1;
          const dy = b.y - a.y || 0.1;
          const distance = Math.hypot(dx, dy);
          const least = a.r + b.r + gap;
          if (distance >= least) continue;
          const push = (least - distance) / distance / 2;
          a.x -= dx * push;
          b.x += dx * push;
          a.y -= dy * push * 0.8;
          b.y += dy * push * 0.8;
        }
      }
      dots.forEach(settle);
    }
  };

  /* ---------- tooltip and highlighting ---------- */

  const hideTip = () => {
    tip.hidden = true;
    svg.querySelectorAll(".on").forEach((node) => node.classList.remove("on"));
  };
  const showTip = (x, y, r, nodes, paths = []) => {
    hideTip();
    tip.replaceChildren(...nodes);
    tip.hidden = false;
    const above = y - r - tip.offsetHeight - 6;
    tip.style.left = `${clamp(x - tip.offsetWidth / 2, 8, Math.max(8, width - tip.offsetWidth - 8))}px`;
    tip.style.top = `${above > 0 ? above : y + r + 6}px`;
    paths.forEach((path) => path.classList.add("on"));
  };
  const place = (d) => (paper ? paper.topics[d.topic][0] : d.where);
  const describe = (d) => {
    const nodes = [
      html("b", d.title),
      html("div", `${d.author ? `${d.author}, ` : ""}${d.venue}, ${d.year}`),
      html("div", `${format(d.citations)} citations · ${d.field}`),
      html("div", place(d)),
      html("a", "OpenAlex", { href: `https://openalex.org/${d.id}` }),
    ];
    const own = paperById(d.id);
    if (own) nodes.push(html("a", "See its tree", { href: `#${own.key}` }));
    return nodes;
  };
  const interactive = (node, show) => {
    node.addEventListener("pointerenter", show);
    node.addEventListener("click", (event) => {
      event.stopPropagation();
      show();
    });
  };
  const mark = () => {
    svg.querySelectorAll("[data-group]").forEach((node) => {
      node.classList.toggle("dim", picked !== null && node.dataset.group !== picked && node.dataset.topic !== picked);
    });
    svg.querySelectorAll("[data-pick]").forEach((node) => node.setAttribute("aria-pressed", node.dataset.pick === picked));
    $("fields").classList.toggle("picked", picked in FIELDS);
    $("fields")
      .querySelectorAll("button")
      .forEach((button) => button.setAttribute("aria-pressed", button.dataset.field === picked));
  };
  const pick = (value) => {
    picked = picked === value ? null : value;
    mark();
  };

  const branch = (d, path, parent) =>
    draw("path", { class: "branch", "data-group": d.group, "data-topic": d.topic, stroke: `var(--${d.group})`, d: path }, parent);
  const dot = (d, parent) => {
    const node = draw(
      "circle",
      {
        class: d.own ? "dot own" : "dot",
        "data-group": d.group,
        "data-topic": d.topic,
        cx: d.x,
        cy: d.y,
        r: d.r,
        fill: `var(--${d.group})`,
      },
      parent
    );
    interactive(node, () => showTip(d.x, d.y, d.r, describe(d), d.paths));
  };
  const yearLine = (year, y) => {
    draw("line", { class: "year-line", x1: 44, x2: width, y1: y, y2: y }, svg);
    draw("text", { x: paper ? 8 : 2, y: y + 4 }, svg, year);
  };

  /* ---------- all the trees side by side ---------- */

  const collectAll = () => {
    const citing = {};
    const dots = [];
    works.forEach((w) => {
      if (paperById(w.id)) return; // drawn as a line between two trees
      const tree = papers.find((p) => p.key === w.paper);
      if (w.above && citing[w.id]) {
        citing[w.id].trees.push(tree);
        return;
      }
      const d = { ...w, trees: [tree] };
      if (w.above) citing[w.id] = d;
      dots.push(d);
    });
    dots.forEach((d) => (d.where = `${d.above ? "Cites" : "Cited by"} ${d.trees.map((p) => p.name).join(" and ")}`));
    return dots;
  };

  const drawAll = () => {
    const scale = Math.min(0.78, 0.4 + width / 4200);
    const top = 92;
    const [left, gap] = [46, 8];
    const depth = (years) => (years <= 10 ? years * 66 : 660 + 198 * Math.log(1 + (years - 10) / 3));
    const yOf = (year) => top + depth(lastYear - year);
    const height = yOf(Math.min(...shown.map((d) => d.year))) + 40;
    const crown = (p) => Math.sqrt(shown.filter((d) => d.trees[0] === p).length);
    const total = papers.reduce((sum, p) => sum + crown(p), 0);
    const plot = {};
    let at = left;
    papers.forEach((p) => {
      const size = (crown(p) / total) * (width - left - gap * (papers.length - 1));
      plot[p.key] = { a: at, b: at + size, mid: at + size / 2, ground: yOf(p.year) };
      at += size + gap;
    });

    svg.setAttribute("height", height);
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    papers.forEach((p) => {
      const { a, b, ground } = plot[p.key];
      draw("rect", { class: "soil", x: a, y: ground, width: b - a, height: height - ground, rx: 10 }, svg);
    });
    for (let year = lastYear; year >= lastYear - 10; year--) yearLine(year, yOf(year));
    [2013, 2010, 2005, 2000, 1990, 1975, 1950].forEach((year) => yearLine(year, yOf(year)));

    papers.forEach((p) => {
      const c = plot[p.key];
      const order = Object.keys(p.topics);
      [true, false].forEach((above) => {
        const dots = shown
          .filter((d) => d.trees[0] === p && d.above === above)
          .sort((a, b) => order.indexOf(a.topic) - order.indexOf(b.topic) || a.id.localeCompare(b.id));
        const rows = {};
        dots.forEach((d) => (rows[d.year] ??= []).push(d));
        Object.values(rows).forEach((row) =>
          row.forEach((d, i) => {
            d.r = radius(d.citations, scale);
            d.homeY = yOf(d.year);
            d.y = d.homeY + ((i % 3) - 1) * 9;
            if (d.trees[1]) d.homeX = c.mid + Math.sign(plot[d.trees[1].key].mid - c.mid) * (c.b - c.a) * 0.36;
            else if (row.length > 1) d.homeX = c.a + ((c.b - c.a) * (i + 0.5)) / row.length;
            else d.homeX = c.mid + d.seed * (c.b - c.a) * 0.7;
            d.x = d.homeX;
          })
        );
        spread(dots, 2, 400, 0.015, (d) => {
          const slack = d.year >= lastYear - 10 ? 28 : 18;
          d.y = clamp(d.y, d.homeY - slack, d.homeY + slack);
          d.y = above ? Math.min(c.ground - d.r - 9, d.y) : Math.max(c.ground + d.r + 9, d.y);
          d.x = clamp(d.x, c.a + d.r + 2, c.b - d.r - 2);
        });
      });
    });

    const branches = draw("g", {}, svg);
    const hits = draw("g", {}, svg);
    const dots = draw("g", {}, svg);
    shown.forEach((d) => {
      d.paths = d.trees.map((p, i) => {
        const { mid, ground } = plot[p.key];
        const rise = d.y - ground;
        const bend = i ? `${d.x + (mid - d.x) * 0.25} ${d.y + 20}` : `${d.x} ${ground + rise * 0.35}`;
        return branch(d, `M${mid} ${ground}C${mid} ${ground + rise * 0.55} ${bend} ${d.x} ${d.y}`, branches);
      });
      dot(d, dots);
    });

    // One of the papers citing another: a line from tree to tree.
    works.forEach((w) => {
      const older = !w.above && paperById(w.id);
      if (!older) return;
      const newer = papers.find((p) => p.key === w.paper);
      const [from, to] = [plot[older.key], plot[newer.key]];
      const path = `M${from.mid} ${from.ground}C${from.mid} ${from.ground - 70} ${to.mid} ${to.ground + 80} ${to.mid} ${to.ground}`;
      const line = branch({ group: w.group, topic: "" }, path, branches);
      const text = [html("b", newer.name), html("div", `cites ${older.name}`)];
      interactive(draw("path", { class: "hit", d: path }, hits), () =>
        showTip((from.mid + to.mid) / 2, (from.ground + to.ground) / 2, 4, text, [line])
      );
    });

    papers.forEach((p) => {
      const { a, b, mid, ground } = plot[p.key];
      const trunk = draw("circle", { class: "trunk", cx: mid, cy: ground, r: radius(p.citations, scale) }, dots);
      interactive(trunk, () =>
        showTip(mid, ground, 8, [
          html("b", p.title),
          html("div", `${p.venue}, ${p.year}`),
          html("div", `${format(p.citations)} citations`),
          html("a", "See this tree", { href: `#${p.key}` }),
        ])
      );
      const name = draw("a", { class: "name", href: `#${p.key}`, "aria-label": `See the tree of ${p.title}` }, svg);
      const lines = wrap(p.name, (text) => text.length * 7.6 < b - a);
      lines.forEach((line, i) => draw("text", { x: mid, y: 16 + i * 17, "text-anchor": "middle" }, name, line));
      draw("text", { class: "year", x: mid, y: 16 + lines.length * 17, "text-anchor": "middle" }, name, p.year);
    });
  };

  /* ---------- one tree ---------- */

  const drawOne = () => {
    const ground = paper.year;
    const topics = Object.keys(paper.topics);
    const small = width < 760;
    const scale = Math.min(1, 0.62 + width / 2400);
    const above = shown.filter((d) => d.above);
    const below = shown.filter((d) => !d.above);
    const oldest = Math.min(...shown.map((d) => d.year));
    const band = above.length < 15 ? 48 : 70;
    const top = small ? 92 : 62;
    const left = 52;
    const y0 = top + (above.length ? band * (lastYear - ground + 0.75) + 44 : 34);
    const reach = 235 + Math.max(0, below.length - 75) * 3;
    const height = y0 + reach * Math.log(1 + (ground - oldest) / 4) + 64;
    const centre = (left + width) / 2;
    const yUp = (year) => y0 - 30 - (Math.max(year, ground) - ground + 0.35) * band;
    const yDown = (year) => y0 + 28 + reach * Math.log(1 + Math.max(0, ground - year) / 4);

    const share = (topic) => shown.filter((d) => d.topic === topic).length ** (small ? 0.5 : 0.65);
    const total = topics.reduce((sum, topic) => sum + share(topic), 0);
    const column = {};
    let at = left;
    topics.forEach((topic) => {
      const size = (share(topic) / total) * (width - left);
      column[topic] = { a: at, b: at + size, mid: at + size / 2 };
      at += size;
    });

    svg.setAttribute("height", height);
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    draw("rect", { class: "soil", x: 0, y: y0, width, height: height - y0, rx: 12 }, svg);
    if (above.length) for (let year = lastYear; year >= ground; year--) yearLine(year, yUp(year));
    const ticks = [ground, ground - 1, ground - 2, ground - 3];
    for (let year = Math.ceil(ground / 5) * 5; year > oldest; year -= 5) ticks.push(year);
    let previous = -99;
    [...ticks, oldest].forEach((year) => {
      const y = yDown(year);
      const crowded = y - previous < 19 || (year !== oldest && yDown(oldest) - y < 19);
      if (year < oldest || year > ground || (crowded && year !== ground)) return;
      previous = y;
      yearLine(year, y);
    });

    topics.forEach((topic) => {
      const { a, b, mid } = column[topic];
      const [name, short] = paper.topics[topic];
      const head = draw("g", { class: "name", role: "button", tabindex: 0, "data-pick": topic, "aria-label": `Highlight ${name}` }, svg);
      if (small) {
        draw("text", { transform: `translate(${Math.min(mid - 8, width - 48)} ${top - 14})rotate(-48)` }, head, short);
      } else {
        const lines = wrap(name, (text) => text.length * 7.8 < b - a);
        lines.forEach((line, i) => draw("text", { x: mid, y: top - 14 - (lines.length - 1 - i) * 17, "text-anchor": "middle" }, head, line));
      }
      head.addEventListener("click", () => pick(topic));
      head.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        pick(topic);
      });
    });

    [above, below].forEach((dots) => {
      const up = dots === above;
      const cells = {};
      dots.forEach((d) => (cells[d.topic + d.year] ??= []).push(d));
      Object.values(cells).forEach((cell) => {
        const { a, b, mid } = column[cell[0].topic];
        cell.sort((p, q) => p.group.localeCompare(q.group) || p.id.localeCompare(q.id));
        cell.forEach((d, i) => {
          const half = (b - a) / 2 - 10;
          d.r = radius(d.citations, scale);
          d.homeY = up ? yUp(d.year) : yDown(d.year);
          d.homeX = mid + half * (cell.length > 1 ? ((i + 0.5) / cell.length) * 2 - 1 : d.seed);
          d.x = d.homeX;
          d.y = d.homeY + (cell.length > 2 ? ((i % 3) - 1) * 14 : d.seed * 16);
        });
      });
      spread(dots, 3, 320, 0.02, (d) => {
        const slack = up ? 28 : clamp(10 + ground - d.year, 8, 24);
        const { a, b } = column[d.topic];
        d.y = clamp(d.y, d.homeY - slack, d.homeY + slack);
        const free = d.r + 26; // keep the trunk clear
        if (!up && d.homeY - y0 < 40 && Math.abs(d.x - centre) < free) d.x = centre + (d.x < centre ? -free : free);
        d.x = clamp(d.x, a + d.r + 1, b - d.r - 1);
      });
    });

    const branches = draw("g", {}, svg);
    const dots = draw("g", {}, svg);
    const labels = draw("g", {}, svg);
    shown.forEach((d) => {
      const rise = d.y - y0;
      const bend = column[d.topic].mid * 0.75 + d.x * 0.25;
      d.paths = [branch(d, `M${centre} ${y0}C${centre} ${y0 + rise * 0.5} ${bend} ${y0 + rise * 0.3} ${d.x} ${d.y}`, branches)];
      dot(d, dots);
    });
    draw(
      "circle",
      { class: "trunk", cx: centre, cy: y0, r: radius(paper.citations, scale), stroke: "var(--global-bg-color)", "stroke-width": 3 },
      dots
    );

    // Name the most cited works, wherever a label fits without touching anything.
    const boxes = shown.map((d) => ({ box: [d.x - d.r, d.y - d.r, d.x + d.r, d.y + d.r], of: d }));
    const label = (text, x, y, r, d) => {
      const size = text.length * 7;
      const options = [
        ["start", x + r + 6, y + 4, 0],
        ["end", x - r - 6, y + 4, size],
        ["middle", x, y - r - 7, size / 2],
        ["middle", x, y + r + 16, size / 2],
      ];
      for (const [anchor, tx, ty, shift] of options) {
        const box = [tx - shift, ty - 11, tx - shift + size, ty + 3];
        const touches = boxes.some(({ box: other, of }) => {
          const margin = of && of !== d ? 14 : 0;
          return other[0] - margin < box[2] && other[2] + margin > box[0] && other[1] - margin / 3 < box[3] && other[3] + margin / 3 > box[1];
        });
        if (box[0] < 46 || box[2] > width || touches) continue;
        boxes.push({ box });
        const data = d ? { "data-group": d.group, "data-topic": d.topic } : {};
        draw("text", { class: d && !d.above ? "label below" : "label", x: tx, y: ty, "text-anchor": anchor, ...data }, labels, text);
        return;
      }
    };
    const most = (dots, n) =>
      [...dots]
        .filter((d) => d.author)
        .sort((a, b) => b.citations - a.citations)
        .slice(0, n);
    const named = new Set([
      ...shown.filter((d) => d.own),
      ...most(below, 7),
      ...most(above, 4),
      ...topics.flatMap((topic) =>
        most(
          below.filter((d) => d.topic === topic),
          1
        )
      ),
    ]);
    [...named]
      .sort((a, b) => (b.own === "yes") - (a.own === "yes") || b.citations - a.citations)
      .forEach((d) => {
        const thesis = d.id === "W7217659858";
        label(thesis ? "PhD thesis" : `${d.own ? "Balsamo" : d.author} ${d.year}`, d.x, d.y, d.r, d);
      });
  };

  /* ---------- the page around the drawing ---------- */

  const redraw = () => {
    if (!svg.clientWidth || svg.clientWidth === width) return;
    width = svg.clientWidth;
    hideTip();
    svg.replaceChildren();
    if (paper) drawOne();
    else drawAll();
    mark();
  };

  const fillIntro = () => {
    if (!paper) {
      intro.replaceChildren(...overview);
      return;
    }
    const count = (above) => shown.filter((d) => d.above === above).length;
    const back = html("p", "");
    back.append(html("a", "All the trees", { href: "#all" }));
    const source = html("p", `${paper.venue}, ${paper.year}. `);
    source.append(html("a", "Read the paper", { href: `https://doi.org/${paper.doi}` }));
    const counts = count(true)
      ? `${count(false)} works at its roots, ${count(true)} in its branches.`
      : `${count(false)} works at its roots. The branches are yet to grow.`;
    intro.replaceChildren(back, html("h2", paper.title), source, html("p", counts));
  };

  const fillFields = () => {
    const buttons = Object.entries(FIELDS)
      .filter(([field]) => shown.some((d) => d.group === field))
      .map(([field, name]) => {
        const button = html("button", "", { type: "button", "data-field": field, "aria-pressed": false });
        button.style.setProperty("--c", `var(--${field})`);
        button.append(document.createElement("i"), name);
        button.addEventListener("click", () => pick(field));
        return button;
      });
    $("fields").replaceChildren(...buttons);
  };

  const fillScale = () => {
    $("scale").replaceChildren();
    const item = (r, className, text) => {
      const span = html("span", "");
      const size = 2 * r + 3;
      draw("circle", { cx: size / 2, cy: size / 2, r, class: className }, draw("svg", { width: size, height: size, "aria-hidden": true }, span));
      span.append(text);
      $("scale").append(span);
    };
    item(radius(1, 1), "", "1 citation");
    item(radius(100, 1), "", "100");
    item(radius(10000, 1), "", "10,000");
    if (shown.some((d) => d.own)) item(6, "ring", "My other work");
  };

  const fillTable = () => {
    const byId = new Map();
    shown.forEach((d) => {
      const row = byId.get(d.id);
      if (row) row.places.push(place(d));
      else byId.set(d.id, { ...d, places: [place(d)] });
    });
    $("place-head").textContent = paper ? "Topic" : "Tree";
    $("rows").replaceChildren(
      ...[...byId.values()]
        .sort((a, b) => b.year - a.year || b.citations - a.citations)
        .map((d) => {
          const row = html("tr", "");
          const title = html("td", "");
          title.append(html("a", d.title, { href: `https://openalex.org/${d.id}` }));
          row.append(html("td", d.year), title, html("td", d.places.join("; ")), html("td", d.field), html("td", format(d.citations)));
          return row;
        })
    );
  };

  const fillNote = () => {
    const notes = paper
      ? [
          paper.note,
          shown.some((d) => d.above && d.year < paper.year) && "Works that cited the paper as a preprint stand just above the ground.",
          shown.some((d) => !d.above && d.year > paper.year) && "Works it cites that were published later stand just below the ground.",
        ]
      : ["A work cited by several papers appears in each of their trees. A work citing several of them appears once, with a branch to each."];
    $("note").textContent = notes.filter(Boolean).join(" ");
  };

  const load = () => {
    paper = papers.find((p) => p.key === location.hash.slice(1)) || null;
    shown = paper ? works.filter((w) => w.paper === paper.key).map((w) => ({ ...w })) : collectAll();
    picked = null;
    width = 0;
    root.classList.toggle("single", paper !== null);
    fillIntro();
    fillFields();
    fillScale();
    fillTable();
    fillNote();
    redraw();
  };

  addEventListener("hashchange", () => {
    load();
    if (paper) scrollTo({ top: intro.getBoundingClientRect().top + scrollY - 80 });
  });
  document.addEventListener("click", (event) => tip.contains(event.target) || hideTip());
  document.addEventListener("keydown", (event) => event.key === "Escape" && hideTip());
  $("canvas").addEventListener("pointerleave", (event) => event.pointerType === "mouse" && hideTip());
  new ResizeObserver(redraw).observe(svg);
  load();
})();
