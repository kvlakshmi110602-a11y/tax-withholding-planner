import { useEffect, useState } from "react";
import type { TaxAnalysis, TaxPlan } from "../types";
const money=(n:number)=>n.toLocaleString("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0});
export default function TaxWithholdingPlanner(){
 const [plan,setPlan]=useState<TaxPlan|null>(null); const [a,setA]=useState<TaxAnalysis|null>(null); const [err,setErr]=useState("");
 useEffect(()=>{fetch("/api/defaults").then(r=>r.json()).then(d=>setPlan(d.defaultPlan));},[]);
 useEffect(()=>{if(!plan)return;const t=setTimeout(()=>{fetch("/api/analyze",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(plan)}).then(async r=>{const d=await r.json();if(!r.ok){setErr(JSON.stringify(d.fields||d.error));}else{setErr("");setA(d.analysis);}});},250);return ()=>clearTimeout(t);},[plan]);
 if(!plan)return <p>Loading…</p>;
 const num=(k:keyof TaxPlan,label:string)=>(<label key={k}>{label}<input type="number" value={Number(plan[k])} onChange={e=>setPlan({...plan,[k]:Number(e.target.value)})}/></label>);
 return <main><h1>Tax Withholding &amp; Refund Planner</h1>
 <p>Sample data with illustrative brackets only — not IRS figures and not tax advice.</p>
 <label>Filing status<select value={plan.filingStatus} onChange={e=>setPlan({...plan,filingStatus:e.target.value as TaxPlan["filingStatus"]})}><option value="single">Single</option><option value="married">Married filing jointly</option><option value="head">Head of household</option></select></label>
 {num("annualWages","Annual wages ($)")}{num("otherIncome","Other income ($)")}{num("pretax401k","Pre-tax 401(k) ($)")}{num("pretaxHsaFsa","Pre-tax HSA/FSA ($)")}{num("itemizedDeductions","Itemized deductions ($)")}{num("taxCredits","Tax credits ($)")}{num("withholdingYtd","Withholding year-to-date ($)")}{num("withholdingPerPaycheck","Withholding per paycheck ($)")}{num("payPeriodsRemaining","Paychecks remaining")}{num("targetRefund","Target refund ($)")}
 {err&&<p role="alert">{err}</p>}
 {a&&<section aria-live="polite"><h2>Projection</h2><p>Taxable income {money(a.taxableIncome)} · liability {money(a.taxLiability)} · marginal {(a.marginalRate*100).toFixed(0)}% · effective {(a.effectiveRate*100).toFixed(1)}%</p>
 <p>{a.projectedRefund>=0?`Projected refund ${money(a.projectedRefund)}`:`Projected amount owed ${money(a.amountOwed)}`} ({a.status}, score {a.score}/100)</p>
 {a.suggestedWithholdingPerPaycheck!==null&&<p>Suggested withholding per remaining paycheck: {money(a.suggestedWithholdingPerPaycheck)}</p>}
 <table><thead><tr><th>Rate</th><th>Income in bracket</th><th>Tax</th></tr></thead><tbody>{a.bracketRows.map(r=><tr key={r.rate}><td>{(r.rate*100).toFixed(0)}%</td><td>{money(r.incomeInBracket)}</td><td>{money(r.tax)}</td></tr>)}</tbody></table>
 <ul>{a.actions.map(x=><li key={x}>{x}</li>)}</ul><p>{a.disclaimer}</p></section>}
 </main>;
}
