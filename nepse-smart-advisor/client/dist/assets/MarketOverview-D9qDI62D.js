import{c as r,u,r as v,j as e}from"./index-CA7kzv0Q.js";import{c as b,d as o,e as g}from"./formatters-C8VoWhd_.js";import{B as k}from"./banknote-BHQeMZ6b.js";/**
 * @license lucide-react v0.460.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const N=r("Activity",[["path",{d:"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2",key:"169zse"}]]);/**
 * @license lucide-react v0.460.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const f=r("ArrowDownRight",[["path",{d:"m7 7 10 10",key:"1fmybs"}],["path",{d:"M17 7v10H7",key:"6fjiku"}]]);/**
 * @license lucide-react v0.460.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const w=r("ArrowUpRight",[["path",{d:"M7 7h10v10",key:"1tivn9"}],["path",{d:"M7 17 17 7",key:"1vkiza"}]]);/**
 * @license lucide-react v0.460.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const j=r("ChartColumn",[["path",{d:"M3 3v16a2 2 0 0 0 2 2h16",key:"c24i48"}],["path",{d:"M18 17V9",key:"2bz60n"}],["path",{d:"M13 17V5",key:"1frdt8"}],["path",{d:"M8 17v-3",key:"17ska0"}]]);/**
 * @license lucide-react v0.460.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const C=r("TrendingUp",[["polyline",{points:"22 7 13.5 15.5 8.5 10.5 2 17",key:"126l90"}],["polyline",{points:"16 7 22 7 22 13",key:"kwv8wd"}]]),T=()=>{const{marketOverview:l,loading:d}=u(),s=l,n=v.useMemo(()=>{if(!s)return null;const a=Number(s.nepseIndex??0),t=Number(s.indexChange??0),i=Number(s.indexChangePercent??0),c=Number(s.totalVolume??0),m=Number(s.totalTurnover??0),x=Number(s.advancers??0),p=Number(s.decliners??0),h=Array.isArray(s.mostActive)?s.mostActive:[],y=t>0?"text-emerald-400":t<0?"text-red-400":"text-gray-200";return[{key:"index",label:"NEPSE Index",icon:e.jsx(C,{className:"w-4 h-4 text-sky-300"}),primary:a.toFixed(2),secondary:`${b(i)} (${t.toFixed(2)})`,secondaryClass:y},{key:"volume",label:"Total Volume",icon:e.jsx(N,{className:"w-4 h-4 text-emerald-300"}),primary:o(c),secondary:"Shares traded",secondaryClass:"text-slate-400"},{key:"turnover",label:"Total Turnover",icon:e.jsx(k,{className:"w-4 h-4 text-amber-300"}),primary:g(m),secondary:"In NPR crores",secondaryClass:"text-slate-400"},{key:"advancers",label:"Advancers",icon:e.jsx(w,{className:"w-4 h-4 text-emerald-400"}),primary:x.toString(),secondary:"Stocks up today",secondaryClass:"text-emerald-400"},{key:"decliners",label:"Decliners",icon:e.jsx(f,{className:"w-4 h-4 text-red-400"}),primary:p.toString(),secondary:"Stocks down today",secondaryClass:"text-red-400"},{key:"transactions",label:"Transactions",icon:e.jsx(j,{className:"w-4 h-4 text-purple-300"}),primary:o(s.totalTransactions??h.length*1e3),secondary:"Estimated trades",secondaryClass:"text-slate-400"}]},[s]);return d||!s||!n?e.jsx("div",{className:"h-24 md:h-28 bg-white/5 rounded-xl animate-pulse"}):e.jsxs("div",{className:"space-y-3",children:[e.jsxs("div",{className:"flex items-center justify-between gap-3",children:[e.jsxs("div",{children:[e.jsx("h1",{className:"text-sm font-semibold text-slate-100",children:"Market Overview"}),e.jsx("p",{className:"text-[11px] text-slate-400",children:"Live snapshot of NEPSE performance today"})]}),e.jsxs("div",{className:`px-3 py-1 rounded-full text-[11px] font-semibold border flex items-center gap-1.5 shadow-sm ${s.isMarketOpen?"border-emerald-500/40 bg-emerald-500/10 text-emerald-300":"border-red-500/40 bg-red-500/10 text-red-300"}`,children:[e.jsx("span",{className:"w-2 h-2 rounded-full bg-current animate-pulse"}),s.isMarketOpen?"MARKET OPEN":"MARKET CLOSED"]})]}),e.jsx("div",{className:"grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3",children:n.map(a=>e.jsxs("div",{className:"relative overflow-hidden bg-[#050816] border border-white/10 rounded-xl px-3 py-2.5 flex flex-col gap-1.5 transition-colors duration-300 hover:border-sky-500/60",children:[e.jsxs("div",{className:"flex items-center justify-between gap-2",children:[e.jsx("span",{className:"text-[10px] uppercase tracking-wide text-slate-400",children:a.label}),e.jsx("div",{className:"p-1.5 rounded-lg bg-white/5",children:a.icon})]}),e.jsx("div",{className:"flex items-baseline gap-1",children:e.jsx("span",{className:"text-lg md:text-xl font-semibold text-slate-50 transition-transform duration-300 will-change-transform",children:a.primary})}),e.jsx("span",{className:`text-[11px] ${a.secondaryClass}`,children:a.secondary})]},a.key))})]})};export{T as M};
