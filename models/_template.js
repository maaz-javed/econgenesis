/*---
title: My New Model
summary: One sentence that appears on the Models page.
tags: [Topic one, Topic two]
order: 99
draft: true
---*/

/* HOW TO MAKE A NEW MODEL
   1. Copy this file and give it a short name with no spaces, e.g. models/inflation.js
      (files starting with "_" are ignored, so this template never appears on the site).
   2. Change the title, summary and tags in the block above. Delete the line "draft: true" when it is ready.
   3. Change "id" below to the same short name as the file (e.g. "inflation").
   4. List your sliders and menus in "controls".
   5. Write the model's rules in run(). It receives the slider values as p.<id>
      and a random-number function rng() that gives a number between 0 and 1.
   6. Return the numbers to show (stats), charts and a table.
   The page will be at  model.html?m=inflation  and appears on the Models page automatically. */

EGModels.register({
  id: "my-new-model",
  title: "My New Model",
  summary: "One sentence that appears at the top of the model page.",
  intro: "<strong>The scene.</strong> Describe the analogy here in two or three sentences.",

  controls: [
    { id: "people", label: "Number of people", type: "range", min: 10, max: 500, step: 10, default: 100 },
    { id: "rate", label: "Interest rate", type: "range", min: 0, max: 20, step: 0.5, default: 5, unit: "%" },
    { id: "years", label: "Years", type: "range", min: 1, max: 40, step: 1, default: 20 },
    { id: "seed", label: "Random draw number", type: "range", min: 1, max: 999, step: 1, default: 1 }
  ],

  run(p, rng) {
    // Example: each person saves 100 a year at a slightly different rate.
    const C = EGChart.C;
    const path = [];
    let total = 0;
    for (let year = 1; year <= p.years; year++) {
      total = 0;
      for (let i = 0; i < p.people; i++) {
        const myRate = (p.rate / 100) * (0.5 + rng());
        total += 100 * ((Math.pow(1 + myRate, year) - 1) / (myRate || 1e-9));
      }
      path.push([year, Math.round(total / p.people)]);
    }
    const last = path[path.length - 1][1];

    return {
      explain: `After ${p.years} years the average saver has <strong>${last}</strong>.`,
      stats: [
        { label: "Average savings", value: last },
        { label: "Years", value: p.years }
      ],
      charts: [{
        title: "Average savings over time",
        caption: "Each person saves 100 a year.",
        svg: EGChart.xy({
          xMin: 1, xMax: p.years, yMin: 0, yMax: last * 1.1,
          xLabel: "Year", yLabel: "Savings",
          series: [{ name: "Average savings", type: "line", color: C.brand, points: path }]
        }),
        legend: [{ label: "Average savings", color: C.brand }]
      }],
      table: {
        title: "Savings by year",
        columns: ["Year", "Average savings"],
        rows: path
      }
    };
  },

  notes: `
## What to notice

Write the lesson here in Markdown. Maths works too: $FV = \\sum_{t} 100 (1 + r)^t$.
`
});
