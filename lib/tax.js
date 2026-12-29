"use strict";
// Tax Withholding & Refund Planner — sample-data engine.
// Illustrative bracket/deduction tables ONLY: not IRS figures, not tax advice.
// All money is integer cents internally to avoid float drift.
const c = (d) => Math.round(Number(d) * 100);
const d = (cents) => Math.round(cents) / 100;

// Sample tables (dollars). Married thresholds are 2x single in this sample.
const SAMPLE = {
  single: { standardDeduction: 15000, brackets: [[0, .10], [11925, .12], [48475, .22], [103350, .24], [197300, .32], [250525, .35], [626350, .37]] },
  married: { standardDeduction: 30000, brackets: [[0, .10], [23850, .12], [96950, .22], [206700, .24], [394600, .32], [501050, .35], [751600, .37]] },
  head: { standardDeduction: 22500, brackets: [[0, .10], [17000, .12], [64850, .22], [103350, .24], [197300, .32], [250500, .35], [626350, .37]] },
};
const DEFAULT_PLAN = {
  filingStatus: "single", annualWages: 95000, otherIncome: 2000,
  pretax401k: 8000, pretaxHsaFsa: 1500, itemizedDeductions: 9000,
  taxCredits: 500, withholdingYtd: 7800, withholdingPerPaycheck: 420,
  payPeriodsPerYear: 26, payPeriodsRemaining: 10, targetRefund: 500,
};
function validate(raw) {
  const p = { ...DEFAULT_PLAN, ...(raw || {}) };
  const e = {};
  if (!SAMPLE[p.filingStatus]) e.filingStatus = "Choose single, married, or head";
  const num = (k, min, max) => { const v = Number(p[k]); if (!Number.isFinite(v) || v < min || v > max) e[k] = `Must be ${min}–${max}`; };
  num("annualWages", 0, 5000000); num("otherIncome", 0, 2000000);
  num("pretax401k", 0, 200000); num("pretaxHsaFsa", 0, 50000);
  num("itemizedDeductions", 0, 1000000); num("taxCredits", 0, 200000);
  num("withholdingYtd", 0, 1000000); num("withholdingPerPaycheck", 0, 50000);
  num("payPeriodsPerYear", 1, 52); num("payPeriodsRemaining", 0, 52);
  num("targetRefund", -20000, 50000);
  if (Number(p.payPeriodsRemaining) > Number(p.payPeriodsPerYear)) e.payPeriodsRemaining = "Cannot exceed periods per year";
  if (Object.keys(e).length) { const err = new Error("Validation failed"); err.errors = e; throw err; }
  return p;
}
function bracketTax(taxableCents, brackets) {
  let tax = 0, marginal = brackets[0][1]; const rows = [];
  for (let i = 0; i < brackets.length; i++) {
    const floor = c(brackets[i][0]), rate = brackets[i][1];
    const ceil = i + 1 < brackets.length ? c(brackets[i + 1][0]) : Infinity;
    if (taxableCents <= floor) break;
    const inBracket = Math.min(taxableCents, ceil) - floor;
    const t = Math.round(inBracket * rate);
    tax += t; marginal = rate;
    rows.push({ rate, from: d(floor), to: ceil === Infinity ? null : d(ceil), incomeInBracket: d(inBracket), tax: d(t) });
  }
  return { taxCents: tax, marginalRate: marginal, rows };
}
function analyze(raw) {
  const p = validate(raw || {});
  const table = SAMPLE[p.filingStatus];
  const grossC = c(p.annualWages) + c(p.otherIncome);
  const pretaxC = c(p.pretax401k) + c(p.pretaxHsaFsa);
  const agiC = Math.max(0, grossC - pretaxC);
  const standardC = c(table.standardDeduction), itemizedC = c(p.itemizedDeductions);
  const deductionC = Math.max(standardC, itemizedC);
  const deductionKind = itemizedC > standardC ? "itemized" : "standard";
  const taxableC = Math.max(0, agiC - deductionC);
  const { taxCents, marginalRate, rows } = bracketTax(taxableC, table.brackets);
  const creditsC = Math.min(c(p.taxCredits), taxCents);
  const liabilityC = taxCents - creditsC;
  const projectedWithholdingC = c(p.withholdingYtd) + c(p.withholdingPerPaycheck) * p.payPeriodsRemaining;
  const refundC = projectedWithholdingC - liabilityC; // negative = amount owed
  // Per-paycheck adjustment over remaining periods to hit target refund.
  const gapC = c(p.targetRefund) - refundC;
  const adjustmentPerPaycheckC = p.payPeriodsRemaining > 0 ? Math.ceil(gapC / p.payPeriodsRemaining) : null;
  const suggestedPerPaycheckC = adjustmentPerPaycheckC === null ? null : Math.max(0, c(p.withholdingPerPaycheck) + adjustmentPerPaycheckC);
  const status = refundC >= 200000 ? "large-refund" : refundC >= 0 ? "small-refund" : refundC >= -100000 ? "small-balance-owed" : "under-withheld";
  const actions = [];
  if (status === "large-refund") actions.push("Large projected refund: consider reducing per-paycheck withholding so money arrives during the year instead of as a refund.");
  if (status === "under-withheld") actions.push("Projected balance owed is over $1,000: consider extra withholding per remaining paycheck (see suggested amount) and check underpayment rules with a tax professional.");
  if (status === "small-refund" || status === "small-balance-owed") actions.push("Withholding is close to liability; a small per-paycheck tweak can hit your target refund.");
  if (deductionKind === "standard") actions.push(`Standard deduction ($${table.standardDeduction.toLocaleString()}) beats itemized ($${Number(p.itemizedDeductions).toLocaleString()}) in this sample.`);
  else actions.push("Itemized deductions beat the standard deduction in this sample; keep records for each item.");
  if (p.pretax401k > 0) actions.push(`Pre-tax 401(k)/HSA/FSA of $${(Number(p.pretax401k) + Number(p.pretaxHsaFsa)).toLocaleString()} lowers taxable income; at your ${(marginalRate * 100).toFixed(0)}% marginal rate that is about $${Math.round(pretaxC * marginalRate / 100).toLocaleString()} less tax in this sample.`);
  // Accuracy score: 100 at exact target, -1 per $50 away, floor 0.
  const score = Math.max(0, 100 - Math.floor(Math.abs(refundC - c(p.targetRefund)) / 5000));
  return {
    plan: p, grossIncome: d(grossC), pretaxTotal: d(pretaxC), adjustedGrossIncome: d(agiC),
    deduction: d(deductionC), deductionKind, standardDeduction: table.standardDeduction,
    taxableIncome: d(taxableC), bracketRows: rows, taxBeforeCredits: d(taxCents),
    creditsApplied: d(creditsC), taxLiability: d(liabilityC),
    marginalRate, effectiveRate: grossC ? liabilityC / grossC : 0,
    effectiveRateOnTaxable: taxableC ? liabilityC / taxableC : 0,
    projectedWithholding: d(projectedWithholdingC), projectedRefund: d(refundC),
    amountOwed: refundC < 0 ? d(-refundC) : 0, status,
    adjustmentPerPaycheck: adjustmentPerPaycheckC === null ? null : d(adjustmentPerPaycheckC),
    suggestedWithholdingPerPaycheck: suggestedPerPaycheckC === null ? null : d(suggestedPerPaycheckC),
    score, actions,
    disclaimer: "Sample data with illustrative brackets/deductions only. Not IRS figures, not a tax return, and not tax advice.",
  };
}
function sensitivity(raw) {
  const p = validate(raw || {});
  const base = analyze(p);
  const variant = (label, patch) => { const a = analyze({ ...p, ...patch }); return { label, taxLiability: a.taxLiability, projectedRefund: a.projectedRefund, refundDelta: d(c(a.projectedRefund) - c(base.projectedRefund)) }; };
  return [
    variant("Wages +$10,000", { annualWages: Number(p.annualWages) + 10000 }),
    variant("Wages −$10,000", { annualWages: Math.max(0, Number(p.annualWages) - 10000) }),
    variant("401(k) +$5,000 pre-tax", { pretax401k: Number(p.pretax401k) + 5000 }),
    variant("Credits +$1,000", { taxCredits: Number(p.taxCredits) + 1000 }),
    variant("Itemized +$5,000", { itemizedDeductions: Number(p.itemizedDeductions) + 5000 }),
  ];
}
function createStore() {
  let next = 1; const items = [];
  return {
    list: () => items.slice(),
    add(name, plan) { const s = { id: next++, name: String(name || `Scenario ${next}`), plan: validate(plan || {}), analysis: analyze(plan || {}) }; items.push(s); return s; },
    remove(id) { const i = items.findIndex((s) => s.id === Number(id)); if (i < 0) return false; items.splice(i, 1); return true; },
  };
}
module.exports = { SAMPLE, DEFAULT_PLAN, validate, bracketTax, analyze, sensitivity, createStore };
