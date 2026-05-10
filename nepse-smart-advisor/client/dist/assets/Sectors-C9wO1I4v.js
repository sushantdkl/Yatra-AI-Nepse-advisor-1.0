import{c as n,u as k,r as l,j as e,s as g}from"./index-CA7kzv0Q.js";import{c as j}from"./formatters-C8VoWhd_.js";import{S as v}from"./StockCard-DTWeZ-8J.js";import{B as N}from"./banknote-BHQeMZ6b.js";/**
 * @license lucide-react v0.460.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const M=n("Bolt",[["path",{d:"M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z",key:"yt0hxn"}],["circle",{cx:"12",cy:"12",r:"4",key:"4exip2"}]]);/**
 * @license lucide-react v0.460.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const b=n("Building2",[["path",{d:"M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z",key:"1b4qmf"}],["path",{d:"M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2",key:"i71pzd"}],["path",{d:"M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2",key:"10jefs"}],["path",{d:"M10 6h4",key:"1itunk"}],["path",{d:"M10 10h4",key:"tcdvrf"}],["path",{d:"M10 14h4",key:"kelpxr"}],["path",{d:"M10 18h4",key:"1ulq68"}]]);/**
 * @license lucide-react v0.460.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const w=n("ChartLine",[["path",{d:"M3 3v16a2 2 0 0 0 2 2h16",key:"c24i48"}],["path",{d:"m19 9-5 5-4-4-3 3",key:"2osh9i"}]]);/**
 * @license lucide-react v0.460.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const S=n("Factory",[["path",{d:"M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z",key:"159hny"}],["path",{d:"M17 18h1",key:"uldtlt"}],["path",{d:"M12 18h1",key:"s9uhes"}],["path",{d:"M7 18h1",key:"1neino"}]]);/**
 * @license lucide-react v0.460.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const C=n("ShieldHalf",[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}],["path",{d:"M12 22V2",key:"zs6s6o"}]]),B=r=>r==="Banking"?N:r==="Hydropower"?M:r==="Insurance"?C:r==="Manufacturing"?S:r==="Finance"||r==="Microfinance"?b:w,P=()=>{const{stocks:r,marketOverview:m}=k(),[x,p]=l.useState([]),[d,u]=l.useState(null);l.useEffect(()=>{(async()=>{const a=await g.getAll();p(a.map(s=>({name:s._id,count:s.count})))})()},[]);const c=l.useMemo(()=>{const t=new Map;for(const a of r){const s=(a.sector||"").toString();t.has(s)||t.set(s,[]),t.get(s).push(a)}return t},[r]),y=t=>{const a=c.get(t)||[];return!a.length||!m?0:a[0].percentChange??0},f=t=>{const a=c.get(t)||[];if(a.length)return[...a].sort((s,o)=>(o.marketCap??0)-(s.marketCap??0))[0]};return e.jsxs("div",{className:"space-y-4",children:[e.jsxs("div",{children:[e.jsx("h1",{className:"text-lg font-semibold",children:"Sectors"}),e.jsx("p",{className:"text-xs text-gray-400 mt-1 max-w-2xl",children:"Compare performance across NEPSE sectors and drill into the strongest names in each bucket."})]}),e.jsx("div",{className:"grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm",children:x.map(t=>{var h;const a=B(t.name),s=y(t.name),o=f(t.name);return e.jsxs("div",{className:"bg-[#050B12] border border-white/10 rounded-xl p-4 space-y-3",children:[e.jsxs("div",{className:"flex items-center justify-between gap-2",children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("span",{className:"inline-flex items-center justify-center h-7 w-7 rounded-full bg-white/5 border border-white/10",children:e.jsx(a,{className:"h-4 w-4"})}),e.jsxs("div",{children:[e.jsx("div",{className:"font-semibold",children:t.name}),e.jsxs("div",{className:"text-[11px] text-gray-400",children:[t.count," listed stocks"]})]})]}),e.jsxs("div",{className:"text-right text-xs",children:[e.jsx("div",{className:"text-gray-400",children:"Today"}),e.jsx("div",{className:s>0?"text-emerald-400":s<0?"text-red-400":"text-gray-300",children:j(s)})]})]}),e.jsxs("div",{className:"flex items-center justify-between text-[11px] text-gray-400",children:[e.jsx("span",{children:"Top stock"}),e.jsx("span",{className:"text-gray-200 font-medium",children:o?o.symbol:"—"})]}),e.jsx("button",{onClick:()=>u(i=>i===t.name?null:t.name),className:"w-full mt-1 text-[11px] text-accent hover:underline text-left",children:d===t.name?"Hide sector stocks":"View sector stocks"}),d===t.name&&e.jsxs("div",{className:"mt-2 border-t border-white/10 pt-2 max-h-72 overflow-y-auto space-y-2 text-xs",children:[(c.get(t.name)||[]).map(i=>e.jsx(v,{stock:i,recommendation:void 0},i.symbol)),!((h=c.get(t.name))!=null&&h.length)&&e.jsx("div",{className:"text-[11px] text-gray-500",children:"No detailed stock data available for this sector yet."})]})]},t.name)})})]})};export{P as default};
