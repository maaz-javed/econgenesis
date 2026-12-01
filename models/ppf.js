/*---
title: The Date Farm: Production Possibility Frontier
summary: Five workers, two crops, three foremen. See how the rule for who does what decides whether a farm reaches its frontier.
tags: [Scarcity, Opportunity cost, Module 0]
order: 1
---*/

/* HOW TO EDIT THIS MODEL
   - Slider ranges and starting values: change the "controls" list below.
   - Text above the model: change "intro". Text below the model: change "notes" (Markdown, maths with $...$).
   - The model's rules are in run(). */

EGModels.register({
  id: "ppf",
  title: "The Date Farm: Production Possibility Frontier",
  summary: "Same workers, different rules: only a foreman who follows comparative advantage reaches the frontier.",
  intro: "<strong>The scene.</strong> A farm near Madinah has a few workers and one season. Each worker can grow either dates or wheat. The foreman decides who goes where. Move the sliders and pick a foreman to see where the harvest lands compared with the best possible harvests (the frontier).",

  controls: [
    { id: "workers", label: "Number of workers", type: "range", min: 2, max: 10, step: 1, default: 5 },
    { id: "spread", label: "Difference in workers' skills", type: "range", min: 0, max: 100, step: 5, default: 100, unit: "%",
      help: "0% = everyone equally good at both crops (straight-line frontier)." },
    { id: "pump", label: "Irrigation pump: extra wheat per worker", type: "range", min: 0, max: 100, step: 10, default: 0, unit: "%",
      help: "Technology growth: shifts the frontier outward." },
    { id: "onWheat", label: "Workers sent to wheat", type: "range", min: 0, max: 10, step: 1, default: 3 },
    { id: "rule", label: "Foreman's rule", type: "select", default: "careless",
      options: [
        { value: "wise", label: "Wise: comparative advantage" },
        { value: "random", label: "Random choice" },
        { value: "careless", label: "Careless: best date-growers to wheat" }
      ] },
    { id: "idle", label: "Idle workers (stay home)", type: "range", min: 0, max: 5, step: 1, default: 0, help: "Unemployment: idle workers produce nothing." },
    { id: "seed", label: "Random draw number", type: "range", min: 1, max: 999, step: 1, default: 7, help: "Used only by the random foreman." }
  ],

  run(p, rng) {
    const n = p.workers;
    const s = p.spread / 100;
    const boost = 1 + p.pump / 100;
    const r1 = v => Math.round(v * 10) / 10;

    // Build workers: W1 is the best date-grower, the last is the best wheat-grower.
    const workers = [];
    for (let i = 0; i < n; i++) {
      const pos = n === 1 ? 0 : 1 - 2 * i / (n - 1); // +1 for W1 ... -1 for Wn
      const a = r1(6 + 4 * s * pos);                 // dates
      const b = r1((6 - 4 * s * pos) * boost);        // wheat
      workers.push({ name: "W" + (i + 1), a, b, oc: a / b });
    }

    // Frontier: move workers to wheat in order of lowest opportunity cost.
    const wiseOrder = [...workers].sort((x, y) => x.oc - y.oc);
    const frontier = [[0, workers.reduce((t, w) => t + w.a, 0)]];
    let W = 0, D = frontier[0][1];
    wiseOrder.forEach(w => { W += w.b; D -= w.a; frontier.push([r1(W), r1(D)]); });

    // The foreman's choice.
    const k = Math.min(p.onWheat, n);
    let order;
    if (p.rule === "wise") order = wiseOrder;
    else if (p.rule === "careless") order = [...workers].sort((x, y) => y.oc - x.oc);
    else { order = [...workers]; for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } }
    const onWheat = new Set(order.slice(0, k).map(w => w.name));

    // Idle workers: taken from those on dates first, then from wheat.
    const idle = new Set();
    const pool = [...workers.filter(w => !onWheat.has(w.name)), ...workers.filter(w => onWheat.has(w.name))];
    pool.slice(0, Math.min(p.idle, n)).forEach(w => idle.add(w.name));

    let wheat = 0, dates = 0;
    const rows = workers.map(w => {
      let job = onWheat.has(w.name) ? "Wheat" : "Dates";
      if (idle.has(w.name)) job = "Idle";
      if (job === "Wheat") wheat += w.b;
      if (job === "Dates") dates += w.a;
      return [w.name, w.a, w.b, r1(w.oc).toFixed(2), job];
    });
    wheat = r1(wheat); dates = r1(dates);

    // Frontier value at this amount of wheat (linear between corner points).
    function frontierDates(x) {
      for (let i = 1; i < frontier.length; i++) {
        const [x0, y0] = frontier[i - 1], [x1, y1] = frontier[i];
        if (x <= x1 + 1e-9) return y0 + (y1 - y0) * (x - x0) / ((x1 - x0) || 1);
      }
      return 0;
    }
    const best = r1(frontierDates(wheat));
    const lost = r1(Math.max(0, best - dates));
    const onFrontier = lost < 0.05;

    // Points for the other two rules at the same k (for comparison).
    function harvest(ord) {
      const set = new Set(ord.slice(0, k).map(w => w.name));
      let wh = 0, da = 0;
      workers.forEach(w => { if (set.has(w.name)) wh += w.b; else da += w.a; });
      return [r1(wh), r1(da)];
    }
    const wisePt = harvest(wiseOrder);
    const carelessPt = harvest([...workers].sort((x, y) => y.oc - x.oc));

    const maxW = Math.max(...frontier.map(f => f[0])) * 1.08 + 1;
    const maxD = frontier[0][1] * 1.08 + 1;
    const C = EGChart.C;
    const segLabels = frontier.slice(1).map((pt, i) => {
      const prev = frontier[i];
      const oc = (prev[1] - pt[1]) / ((pt[0] - prev[0]) || 1);
      return [(prev[0] + pt[0]) / 2, (prev[1] + pt[1]) / 2, oc.toFixed(2), "start", 8, -6];
    });
    const shade = [...frontier, [maxW, 0], [maxW, maxD], [0, maxD]];

    const svg = EGChart.xy({
      title: "Production possibility frontier",
      xMin: 0, xMax: maxW, yMin: 0, yMax: maxD,
      xLabel: "Wheat (tonnes)", yLabel: "Dates (tonnes)",
      areas: [{ points: shade, color: C.grey, opacity: 0.12 }],
      series: [
        { name: "Frontier", type: "line", color: C.brand, points: frontier, markers: true, radius: 4, labels: segLabels,
          tips: frontier.map(([x, y]) => `Frontier: ${x} t wheat, ${y} t dates`) },
        { name: "Wise", type: "points", color: C.brand, points: [wisePt], hollow: true, radius: 7, tips: [`Wise foreman with ${k} on wheat`] },
        { name: "Careless", type: "points", color: C.grey, points: [carelessPt], hollow: true, radius: 7, tips: [`Careless foreman with ${k} on wheat`] },
        { name: "Your harvest", type: "points", color: onFrontier ? C.good : C.bad, points: [[wheat, dates]], radius: 8, shape: "square",
          tips: [`Your harvest: ${wheat} t wheat, ${dates} t dates`] }
      ],
      notes: [{ x: maxW * 0.62, y: maxD * 0.93, text: "Unattainable today" }, { x: maxW * 0.03, y: maxD * 0.05, text: "Inside: resources wasted" }]
    });

    const ruleName = { wise: "wise", random: "random", careless: "careless" }[p.rule];
    const explain = onFrontier
      ? `With <strong>${k}</strong> worker(s) on wheat, the ${ruleName} foreman lands <strong>on the frontier</strong>: no swap of jobs could give more of one crop without less of the other.`
      : `With <strong>${k}</strong> worker(s) on wheat, the ${ruleName} foreman lands <strong>inside the frontier</strong>. At ${wheat} t of wheat the farm could have had ${best} t of dates; it lost <strong>${lost} t</strong> through ${p.idle > 0 ? "idle workers and " : ""}the wrong people in the wrong jobs.`;

    return {
      explain,
      stats: [
        { label: "Wheat", value: wheat + " t" },
        { label: "Dates", value: dates + " t" },
        { label: "Best dates possible", value: best + " t", sub: "at this much wheat" },
        { label: "Dates lost", value: lost + " t", tone: onFrontier ? "good" : "bad", sub: onFrontier ? "on the frontier" : "inside the frontier" }
      ],
      charts: [{
        title: "Where the harvest lands",
        caption: "Blue numbers on the frontier are opportunity costs: dates given up for each extra tonne of wheat. Hover over points for values.",
        svg,
        legend: [
          { label: "Frontier (best possible harvests)", color: C.brand },
          { label: onFrontier ? "Your harvest (efficient)" : "Your harvest (inefficient)", color: onFrontier ? C.good : C.bad },
          { label: "Wise and careless foremen, same number on wheat", color: C.grey }
        ]
      }],
      table: {
        title: "Workers and their jobs",
        columns: ["Worker", "Dates if on dates (t)", "Wheat if on wheat (t)", "Opportunity cost of 1 t wheat", "Job"],
        rows
      }
    };
  },

  notes: `
## What to notice

1. **Opportunity cost.** Moving a worker to wheat costs the dates that worker would have grown. For worker $i$, the cost of one tonne of wheat is $r_i = a_i / b_i$.
2. **Why the frontier bows outward.** The wise foreman moves the cheapest wheat-growers first, so each extra tonne of wheat costs more dates than the last.
3. **Inside the frontier.** The careless foreman and idle workers waste resources. The farm has the same people, land and season, but less to show for it.
4. **Growth.** The irrigation pump shifts the frontier outward along the wheat axis.

## The maths

$$W = \\sum_i b_i t_i, \\qquad D = \\sum_i a_i (1 - t_i), \\qquad r_i = \\frac{a_i}{b_i}$$

An allocation is efficient only if every worker on wheat has a lower $r_i$ than every worker on dates. Otherwise, swapping two workers gives more of one crop and no less of the other.

## Try this

- Set skill difference to 0%. Why do all three foremen now give the same result?
- With 3 workers on wheat, how many tonnes does the careless foreman lose compared with the wise one?
- Turn on the pump. Which part of the frontier moves most, and why?
`
});
