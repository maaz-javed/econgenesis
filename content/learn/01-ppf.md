---
title: "Module 0: The Production Possibility Frontier"
summary: Scarcity, opportunity cost and efficiency, taught with a five-worker date farm, a live model, the graph, the maths and three short proofs.
tags: [Beginner, Scarcity, Opportunity cost]
order: 1
model: model.html?m=ppf
---

**The lesson:** the rule for who does what decides whether scarce resources are used efficiently.

## 1. The analogy: a date farm

A farm near Madinah has five workers and one season. Each worker can grow either dates or wheat (tonnes):

| Worker | Dates if on dates ($a$) | Wheat if on wheat ($b$) | Opportunity cost of 1 t wheat ($a \div b$) |
|---|---|---|---|
| W1 | 10 | 2 | 5.0 |
| W2 | 8 | 4 | 2.0 |
| W3 | 6 | 6 | 1.0 |
| W4 | 4 | 8 | 0.5 |
| W5 | 2 | 10 | 0.2 |

A **wise foreman** sends the best wheat-grower (W5) to wheat first. A **careless foreman** sends his best palm-climber (W1) first.

**Where the analogy breaks:** real workers can split their day and learn new skills, land quality varies, and the farm does not choose what people want to eat. That needs demand, which comes in the next module.

## 2. The simulation

Open the [live model](model.html?m=ppf). With three workers on wheat:

- the wise foreman harvests **24 t of wheat and 18 t of dates** (on the frontier);
- the careless foreman harvests **12 t of wheat and 6 t of dates** (deep inside it).

Same people, same land, same season. Only the rule differs.

## 3. The graph

Moving workers to wheat in order of lowest opportunity cost traces the frontier:

$(0, 30) \to (10, 28) \to (18, 24) \to (24, 18) \to (28, 10) \to (30, 0)$, written as (wheat, dates).

The slopes are $0.2, 0.5, 1, 2, 5$: each extra tonne of wheat costs more dates than the last, so the frontier **bows outward**.

## 4. The mathematics

$$W = \sum_i b_i t_i, \qquad D = \sum_i a_i (1 - t_i), \qquad r_i = \frac{a_i}{b_i}$$

where $t_i$ is the share of the season worker $i$ spends on wheat.

## 5. The proofs

**Claim 1 (comparative advantage).** An allocation is efficient only if every worker on wheat has a lower $r_i$ than every worker on dates.

*Proof.* Suppose worker $j$ grows some wheat, worker $k$ grows some dates, and $r_j > r_k$. Move a small share $\varepsilon$ of $j$'s time to dates and $\delta = \varepsilon b_j / b_k$ of $k$'s time to wheat. Then

$$\Delta W = 0, \qquad \Delta D = \varepsilon\, b_j (r_j - r_k) > 0,$$

so the original allocation was not efficient. ∎

**Claim 2 (bowed frontier).** If opportunity costs differ, the frontier is concave. *Switch off* the skill difference in the model and the frontier becomes a straight line: the condition fails, and so does the conclusion.

**Claim 3 (gains from trade).** Two farms with different opportunity costs can both consume beyond their own frontiers by specialising and trading at a price between their costs.

## Check your understanding

1. Two farms have the same workers. One harvests 24 t of dates and 18 t of wheat, the other 12 t of dates and 18 t of wheat. Is the second farm short of resources?
2. Why does each extra tonne of wheat cost more dates than the last?
3. Farm A's opportunity cost of wheat is 2 t of dates; Farm B's is 0.5 t. Suggest a price at which both gain from trade.
