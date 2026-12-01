/*---
title: The Souk: Six Market Rules
summary: The same 12 buyers and 12 sellers under six different market rules. Efficiency ranges from 100% to 0% even when price and quantity look normal.
tags: [Supply and demand, Market institutions, Efficiency]
order: 2
---*/

/* HOW TO EDIT THIS MODEL
   - Buyer values and seller costs: change VALUES and COSTS below.
   - Slider ranges and defaults: change the "controls" list.
   - Each market rule is one function inside RULES. */

(function () {
  const VALUES = [100, 92, 84, 75, 67, 59, 51, 43, 35, 26, 18, 10]; // buyers B1..B12: most they will pay
  const COSTS = [10, 18, 26, 35, 43, 51, 59, 67, 75, 84, 92, 100];  // sellers S1..S12: least they will accept
  const ASK_CAP = 110;

  const RULE_INFO = {
    haggling: { name: "Random haggling", scene: "A crowded souk: shoppers wander into stalls at random and haggle. A deal splits the difference between offer and ask." },
    posted: { name: "Posted prices", scene: "Date stalls with price cards: shoppers buy from the cheapest card they can afford. Overnight, stalls that sold raise their card 6%; stalls that did not sell cut it 6% (never below cost)." },
    double: { name: "Double auction", scene: "A dawn fish market: anyone shouts a bid or ask; the board shows the best of each; a deal happens the moment a shout meets the board." },
    call: { name: "Call market", scene: "A sealed-envelope auction: everyone hands their true limit to an auctioneer, who announces one price that clears the market." },
    marshall: { name: "Marshallian sequence", scene: "A dallal (broker) introduces the keenest buyer to the cheapest seller, then the next pair, and so on; each pair splits the difference." },
    reverse: { name: "Reverse Marshallian", scene: "A careless allocation clerk serves the least keen buyer first and gives each the most expensive seller they can just afford." }
  };

  /* With fewer traders, keep them spread across the whole range (so fewer sellers = steeper supply). */
  function spread(list, n) {
    if (n >= list.length) return list.slice();
    if (n === 1) return [list[0]];
    return Array.from({ length: n }, (_, i) => list[Math.round(i * (list.length - 1) / (n - 1))]);
  }

  function setup(p) {
    const buyers = spread(VALUES, p.buyers).map((v, i) => ({ id: "B" + (i + 1), v }));
    const sellers = spread(COSTS, p.sellers).map((c, i) => ({ id: "S" + (i + 1), c: Math.max(0, c + p.shift) }));
    return { buyers, sellers };
  }

  function theory(buyers, sellers) {
    const v = buyers.map(b => b.v).sort((a, b) => b - a);
    const c = sellers.map(s => s.c).sort((a, b) => a - b);
    let q = 0, max = 0;
    while (q < Math.min(v.length, c.length) && v[q] >= c[q]) { max += v[q] - c[q]; q++; }
    let price = null;
    if (q > 0) {
      const lo = Math.max(c[q - 1], q < v.length ? v[q] : -Infinity);
      const hi = Math.min(v[q - 1], q < c.length ? c[q] : Infinity);
      price = (lo + hi) / 2;
    }
    return { q, max, price, vSorted: v, cSorted: c };
  }

  const RULES = {
    haggling(buyers, sellers, rng) {
      const trades = [], doneB = new Set(), doneS = new Set();
      for (let t = 0; t < 800; t++) {
        const bl = buyers.filter(b => !doneB.has(b.id)), sl = sellers.filter(s => !doneS.has(s.id));
        if (!bl.length || !sl.length) break;
        const b = bl[Math.floor(rng() * bl.length)], s = sl[Math.floor(rng() * sl.length)];
        const bid = rng() * b.v, ask = s.c + rng() * Math.max(0, ASK_CAP - s.c);
        if (bid >= ask) { trades.push({ b, s, p: (bid + ask) / 2 }); doneB.add(b.id); doneS.add(s.id); }
      }
      return trades;
    },
    posted(buyers, sellers, rng, memory) {
      if (!memory.prices) memory.prices = Object.fromEntries(sellers.map(s => [s.id, s.c + 30]));
      const trades = [], sold = new Set();
      const order = [...buyers];
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      order.forEach(b => {
        const options = sellers.filter(s => !sold.has(s.id) && memory.prices[s.id] <= b.v).sort((x, y) => memory.prices[x.id] - memory.prices[y.id]);
        if (options.length) { const s = options[0]; trades.push({ b, s, p: memory.prices[s.id] }); sold.add(s.id); }
      });
      sellers.forEach(s => {
        memory.prices[s.id] = sold.has(s.id) ? memory.prices[s.id] * 1.06 : Math.max(s.c, memory.prices[s.id] * 0.94);
      });
      return trades;
    },
    double(buyers, sellers, rng) {
      const trades = [], doneB = new Set(), doneS = new Set();
      let bestBid = null, bestAsk = null;
      for (let t = 0; t < 1200; t++) {
        const bl = buyers.filter(b => !doneB.has(b.id)), sl = sellers.filter(s => !doneS.has(s.id));
        if (!bl.length || !sl.length) break;
        if (rng() < 0.5) {
          const b = bl[Math.floor(rng() * bl.length)], bid = rng() * b.v;
          if (bestAsk && bid >= bestAsk.price) {
            trades.push({ b, s: bestAsk.s, p: bestAsk.price }); doneB.add(b.id); doneS.add(bestAsk.s.id); bestBid = bestAsk = null;
          } else if (!bestBid || bid > bestBid.price) bestBid = { b, price: bid };
        } else {
          const s = sl[Math.floor(rng() * sl.length)], ask = s.c + rng() * Math.max(0, ASK_CAP - s.c);
          if (bestBid && ask <= bestBid.price) {
            trades.push({ b: bestBid.b, s, p: bestBid.price }); doneB.add(bestBid.b.id); doneS.add(s.id); bestBid = bestAsk = null;
          } else if (!bestAsk || ask < bestAsk.price) bestAsk = { s, price: ask };
        }
      }
      return trades;
    },
    call(buyers, sellers) {
      const th = theory(buyers, sellers);
      const bs = [...buyers].sort((x, y) => y.v - x.v), ss = [...sellers].sort((x, y) => x.c - y.c);
      return bs.slice(0, th.q).map((b, i) => ({ b, s: ss[i], p: th.price }));
    },
    marshall(buyers, sellers) {
      const bs = [...buyers].sort((x, y) => y.v - x.v), ss = [...sellers].sort((x, y) => x.c - y.c);
      const trades = [];
      for (let i = 0; i < Math.min(bs.length, ss.length); i++) {
        if (bs[i].v < ss[i].c) break;
        trades.push({ b: bs[i], s: ss[i], p: (bs[i].v + ss[i].c) / 2 });
      }
      return trades;
    },
    reverse(buyers, sellers) {
      const bs = [...buyers].sort((x, y) => x.v - y.v);
      const free = [...sellers];
      const trades = [];
      bs.forEach(b => {
        const options = free.filter(s => s.c <= b.v).sort((x, y) => y.c - x.c);
        if (options.length) {
          const s = options[0];
          trades.push({ b, s, p: (b.v + s.c) / 2 });
          free.splice(free.indexOf(s), 1);
        }
      });
      return trades;
    }
  };

  function summarise(trades, th, buyers, sellers) {
    const surplus = trades.reduce((t, x) => t + (x.b.v - x.s.c), 0);
    const bs = trades.reduce((t, x) => t + (x.b.v - x.p), 0);
    const ss = trades.reduce((t, x) => t + (x.p - x.s.c), 0);
    const effB = new Set([...buyers].sort((x, y) => y.v - x.v).slice(0, th.q).map(b => b.id));
    const effS = new Set([...sellers].sort((x, y) => x.c - y.c).slice(0, th.q).map(s => s.id));
    const wrong = trades.filter(x => !effB.has(x.b.id) || !effS.has(x.s.id)).length;
    const avg = trades.length ? trades.reduce((t, x) => t + x.p, 0) / trades.length : null;
    return { q: trades.length, surplus, bs, ss, wrong, avg, eff: th.max > 0 ? surplus / th.max : 0, effB, effS };
  }

  const f0 = v => (v == null ? "–" : Math.round(v).toString());
  const f1 = v => (v == null ? "–" : (Math.round(v * 10) / 10).toString());
  const pct = v => Math.round(v * 100) + "%";

  function pairingSVG(trades, buyers, sellers, sum, th) {
    const W = 720, H = 400, top = 24, bottom = 40;
    const Y = v => H - bottom - (v / 110) * (H - top - bottom);
    const xb = 130, xm = 360, xs = 590;
    const C = EGChart.C;
    let g = "";
    [0, 20, 40, 60, 80, 100].forEach(v => { g += `<line x1="${xb - 40}" x2="${xs + 40}" y1="${Y(v)}" y2="${Y(v)}" stroke="${C.light}"/><text x="${xb - 48}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="${C.muted}">${v}</text>`; });
    if (th.price != null) g += `<line x1="${xb - 40}" x2="${xs + 40}" y1="${Y(th.price)}" y2="${Y(th.price)}" stroke="${C.accent}" stroke-dasharray="6 5"/><text x="${xs + 44}" y="${Y(th.price) + 4}" font-size="11" fill="${C.accent}">p* = ${f1(th.price)}</text>`;
    g += `<text x="${xb}" y="${H - 12}" text-anchor="middle" font-size="13" fill="${C.ink}">Buyers (value)</text>`;
    g += `<text x="${xm}" y="${H - 12}" text-anchor="middle" font-size="13" fill="${C.ink}">Price paid</text>`;
    g += `<text x="${xs}" y="${H - 12}" text-anchor="middle" font-size="13" fill="${C.ink}">Sellers (cost)</text>`;
    trades.forEach(t => {
      const ok = sum.effB.has(t.b.id) && sum.effS.has(t.s.id);
      const col = ok ? C.good : C.bad;
      g += `<path d="M${xb},${Y(t.b.v)} L${xm},${Y(t.p)} L${xs},${Y(t.s.c)}" fill="none" stroke="${col}" stroke-width="2" ${ok ? "" : 'stroke-dasharray="6 4"'} opacity="0.85"><title>${t.b.id} (value ${t.b.v}) bought from ${t.s.id} (cost ${t.s.c}) at ${f1(t.p)}</title></path>`;
      g += `<circle cx="${xm}" cy="${Y(t.p)}" r="3" fill="${col}"/>`;
    });
    const tB = new Set(trades.map(t => t.b.id)), tS = new Set(trades.map(t => t.s.id));
    buyers.forEach(b => {
      g += `<circle cx="${xb}" cy="${Y(b.v)}" r="6" fill="${tB.has(b.id) ? C.brand : "#fff"}" stroke="${C.brand}" stroke-width="1.8"><title>${b.id}: value ${b.v}${tB.has(b.id) ? "" : " (did not trade)"}</title></circle>`;
      g += `<text x="${xb - 12}" y="${Y(b.v) + 4}" text-anchor="end" font-size="10" fill="${C.muted}">${b.id}</text>`;
    });
    sellers.forEach(s => {
      g += `<circle cx="${xs}" cy="${Y(s.c)}" r="6" fill="${tS.has(s.id) ? C.accent : "#fff"}" stroke="${C.accent}" stroke-width="1.8"><title>${s.id}: cost ${s.c}${tS.has(s.id) ? "" : " (did not trade)"}</title></circle>`;
      g += `<text x="${xs + 12}" y="${Y(s.c) + 4}" font-size="10" fill="${C.muted}">${s.id}</text>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Who traded with whom">${g}</svg>`;
  }

  function supplyDemandSVG(th, trades) {
    const n = Math.max(th.vSorted.length, th.cSorted.length);
    const dem = [], sup = [];
    th.vSorted.forEach((v, i) => { dem.push([i, v], [i + 1, v]); });
    th.cSorted.forEach((c, i) => { sup.push([i, c], [i + 1, c]); });
    const C = EGChart.C;
    const tradePts = trades.map((t, i) => [i + 0.5, Math.round(t.p * 10) / 10]);
    return EGChart.xy({
      title: "Supply and demand",
      xMin: 0, xMax: n, yMin: 0, yMax: 110,
      xLabel: "Quantity (units)", yLabel: "Price",
      xTicks: Array.from({ length: n + 1 }, (_, i) => i).filter(i => i % 2 === 0),
      hlines: th.price != null ? [{ y: th.price, label: `p* = ${Math.round(th.price * 10) / 10}`, color: C.accent }] : [],
      series: [
        { name: "Demand", type: "line", color: C.brand, points: dem },
        { name: "Supply", type: "line", color: C.accent, points: sup },
        { name: "Trades", type: "points", color: C.ink, points: tradePts, radius: 4, tips: trades.map(t => `${t.b.id}–${t.s.id} at ${Math.round(t.p * 10) / 10}`) }
      ],
      notes: th.q ? [{ x: th.q + 0.15, y: 104, text: `q* = ${th.q}`, color: C.muted }] : []
    });
  }

  EGModels.register({
    id: "souk",
    title: "The Souk: Six Market Rules",
    summary: "Same buyers, same sellers, six market rules. The rule decides who trades, and so how much value the market creates.",
    intro: "<strong>The idea.</strong> The 12 buyers and 12 sellers stay the same; only the market rule changes. Theory predicts a price of 55, 6 trades and a maximum gain from trade of 294. Pick a rule, run it, and see who actually trades with whom.",

    controls: [
      { id: "rule", label: "Market rule", type: "select", default: "double",
        options: Object.entries(RULE_INFO).map(([value, r]) => ({ value, label: r.name })) },
      { id: "buyers", label: "Number of buyers", type: "range", min: 2, max: 12, step: 1, default: 12 },
      { id: "sellers", label: "Number of sellers", type: "range", min: 2, max: 12, step: 1, default: 12 },
      { id: "shift", label: "Cost shift (all sellers)", type: "range", min: -20, max: 20, step: 1, default: 0, help: "Positive = higher costs (supply shifts up)." },
      { id: "days", label: "Trading days", type: "range", min: 1, max: 30, step: 1, default: 20 },
      { id: "seed", label: "Random draw number", type: "range", min: 1, max: 999, step: 1, default: 42, help: "Same number = same run. Matters for haggling, posted prices and the double auction." }
    ],

    run(p, rng) {
      const { buyers, sellers } = setup(p);
      const th = theory(buyers, sellers);
      const rule = RULES[p.rule];
      const memory = {};
      const days = [];
      let lastTrades = [];
      for (let d = 1; d <= p.days; d++) {
        const trades = rule(buyers, sellers, rng, memory);
        const s = summarise(trades, th, buyers, sellers);
        days.push({ d, ...s });
        lastTrades = trades;
      }
      const last = days[days.length - 1];
      const mean = k => days.reduce((t, x) => t + (x[k] ?? 0), 0) / days.length;
      const priced = days.filter(x => x.avg != null);
      const meanPrice = priced.length ? priced.reduce((t, x) => t + x.avg, 0) / priced.length : null;
      const C = EGChart.C;
      const info = RULE_INFO[p.rule];

      const charts = [
        {
          title: `Who traded with whom (day ${p.days})`,
          caption: "Buyers on the left at their value, sellers on the right at their cost; each line passes through the price paid. Green = an efficient pair; red dashed = a wrong-side trade; hollow dots did not trade.",
          svg: pairingSVG(lastTrades, buyers, sellers, last, th),
          legend: [{ label: "Efficient pair", color: C.good }, { label: "Wrong-side trade", color: C.bad, dash: true }]
        },
        {
          title: "The same day on the supply and demand graph",
          caption: "Staircase demand and supply from the buyers' values and sellers' costs; black dots are the prices actually paid.",
          svg: supplyDemandSVG(th, lastTrades),
          legend: [{ label: "Demand", color: C.brand }, { label: "Supply", color: C.accent }, { label: "Prices paid", color: C.ink }]
        }
      ];
      if (p.days > 1) {
        const maxP = Math.max(110, ...priced.map(x => x.avg));
        charts.push({
          title: "Day by day: average price and efficiency",
          caption: "Average price paid each day (left scale, 0–110) and efficiency as a share of the maximum gain (shown on the same scale, 0–100%).",
          svg: EGChart.xy({
            xMin: 1, xMax: p.days, yMin: 0, yMax: maxP,
            xLabel: "Day", yLabel: "Price / efficiency %",
            hlines: th.price != null ? [{ y: th.price, label: "p*", color: C.accent }] : [],
            series: [
              { name: "Average price", type: "line", color: C.brand, points: priced.map(x => [x.d, Math.round(x.avg * 10) / 10]), markers: p.days <= 30, radius: 3 },
              { name: "Efficiency", type: "line", color: C.good, dash: "5 4", points: days.map(x => [x.d, Math.round(x.eff * 100)]), markers: p.days <= 30, radius: 3,
                tips: days.map(x => `Day ${x.d}: efficiency ${pct(x.eff)}`) }
            ]
          }),
          legend: [{ label: "Average price", color: C.brand }, { label: "Efficiency (%)", color: C.good, dash: true }]
        });
      }

      return {
        explain: `<strong>${info.name}.</strong> ${info.scene}`,
        stats: [
          { label: "Average price", value: f1(meanPrice), sub: `theory ${f1(th.price)}` },
          { label: "Trades per day", value: f1(mean("q")), sub: `theory ${th.q}` },
          { label: "Efficiency", value: pct(mean("eff")), sub: `of max gain ${th.max}`, tone: mean("eff") > 0.97 ? "good" : (mean("eff") < 0.7 ? "bad" : "") },
          { label: "Wrong-side trades", value: f1(mean("wrong")), sub: "per day", tone: mean("wrong") > 0 ? "bad" : "good" },
          { label: "Buyer / seller gain", value: `${f0(mean("bs"))} / ${f0(mean("ss"))}`, sub: "average per day" }
        ],
        charts,
        table: {
          title: "Results by day",
          columns: ["Day", "Trades", "Average price", "Efficiency", "Wrong-side trades", "Buyer gain", "Seller gain"],
          rows: days.map(x => [x.d, x.q, f1(x.avg), pct(x.eff), x.wrong, f0(x.bs), f0(x.ss)])
        }
      };
    },

    notes: `
## How to read the results

- **Efficiency** is the gain actually created, as a share of the most that was possible: $E = S / S^{*}$, where $S = \\sum (v - c)$ over the trades made.
- **Price does not create value; it only splits it.** Buyer gain is $v - p$ and seller gain is $p - c$; the price cancels out when you add them.
- **Wrong-side trades** involve a buyer or seller who should not trade at the equilibrium price. Each one uses up a partner who could have made a better trade.

## Questions to try

1. Run the **reverse Marshallian** rule. Price is 55 and trades double. Is it a good market day?
2. Compare the **double auction** and **random haggling** with the same draw number. Why does the board help, even though traders bid at random?
3. Set **posted prices** to 30 days. Why does the price settle above 55 even though unsold stalls cut their cards?
4. With the **Marshallian sequence**, reduce sellers to 8. Why do identical goods now sell at different prices?
`
  });
})();
