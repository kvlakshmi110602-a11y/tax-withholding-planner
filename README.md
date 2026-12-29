# Tax Withholding & Refund Planner

A full-stack sample project by **Venkata Lakshmi Kothapalli** (Full Stack Developer, United States · vlakshmik1106@gmail.com).

It estimates federal-style tax from **illustrative sample brackets** (not IRS figures), then projects your refund or amount owed from year-to-date withholding plus per-paycheck withholding, and suggests the per-paycheck adjustment over the remaining paychecks to hit a target refund.

> Sample data only. Not a tax return, not IRS figures, and not tax advice. No employer or customer data.

## Default example

Single filer, $95,000 wages + $2,000 other income, $9,500 pre-tax 401(k)/HSA/FSA, $15,000 standard deduction → $72,500 taxable income, $10,364 liability after $500 credits (22% marginal, 10.7% effective), $12,000 projected withholding → **$1,636 projected refund**, score 78/100. Suggested withholding to land near a $500 target refund: about **$306 per remaining paycheck** (down from $420).

## Features

- Filing status (single / married filing jointly / head of household) with sample bracket + standard-deduction tables
- Pre-tax 401(k) and HSA/FSA reduce taxable income; standard vs itemized deduction, whichever is larger, with the reason shown
- Bracket-by-bracket tax breakdown (rows sum exactly to tax before credits), credits floored at zero liability
- Marginal vs effective rate — the classic interview distinction, shown side by side
- Projected refund / amount owed, status bands (large refund, small refund, small balance owed, under-withheld)
- Per-paycheck adjustment to hit a target refund over the remaining paychecks
- Sensitivity: wages ±$10,000, 401(k) +$5,000, credits +$1,000, itemized +$5,000
- Integer-cents money math, server-side validation with field errors, saved scenarios API
- Accessible form (labels, live region, focus styles, table caption)

## Tech stack

React.js, TypeScript, JavaScript (ES6+), HTML5, CSS3, Node.js REST API, Jest-style tests (run with Node's test runner), Git/GitHub, WCAG accessibility. MySQL/SQL Server would hold saved scenarios in production; this sample keeps them in memory.

## Architecture / flowchart

![Architecture diagram](docs/architecture.svg)

```mermaid
flowchart TD
  A[Accessible form: income, pre-tax, deductions, credits, withholding] --> B[POST /api/analyze]
  B --> C[Validate inputs]
  C --> D[AGI = gross - pre-tax]
  D --> E[Deduction = max standard, itemized]
  E --> F[Taxable income -> bracket-by-bracket tax]
  F --> G[Minus credits, floored at 0 = liability]
  G --> H[Projected withholding = YTD + per-paycheck x remaining]
  H --> I[Refund or owed + status + score]
  I --> J[Suggested per-paycheck adjustment to target refund]
```

## How to run

No install step is needed for the demo interface or tests (Node.js only).

```bash
npm test    # run the test suite
npm start   # serve the demo interface
```

Then open **http://localhost:3037** on the same computer where you ran the command (localhost means that computer). Try changing annual wages to 105000 — the projected refund flips to an amount owed. Press `Ctrl+C` to stop.

Note: `npm start` serves the demo page in `public/index.html`. The React/TypeScript UI in `src/` mirrors it as source code and is not wired to a build tool in this sample.

## API

- `GET /api/defaults` — default plan
- `POST /api/analyze` — `{ analysis, sensitivity }`
- `GET/POST /api/scenarios`, `DELETE /api/scenarios/:id` — saved scenarios (in memory)

Portfolio: https://venkata-lakshmi-kothapalli.netlify.app/
