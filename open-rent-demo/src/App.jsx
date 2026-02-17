import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip as RTooltip,
  ResponsiveContainer, Cell, Legend, LineChart, Line,
  CartesianGrid, PieChart, Pie
} from "recharts";

const C = {
  black: "#121212", gray: "#303334", grayLight: "#717680",
  white: "#FFFFFF", cream: "#faf5ef", yellow: "#ffe10d",
  gold: "#9C8808", red: "#E0565A",
  controlled: "#3B82F6", exempt: "#F59E0B",
  acs: "#8B5CF6", zillow: "#EF4444", dwellsy: "#06B6D4", rc: "#3B82F6",
  mapBg: "#E8E0D4", road: "#D6CFC4", majorRoad: "#C8C0B4",
};
const F = {
  serif: "'Junicode','Georgia','Times New Roman',serif",
  sans: "'Work Sans',system-ui,sans-serif",
  mono: "'Roboto Mono','Courier New',monospace",
};

const GEO = {
  counties: [
    { id: "la", label: "Los Angeles County" },
    { id: "ramsey", label: "Ramsey County" },
  ],
  cities: {
    la: [{ id: "uninc", label: "Unincorporated" }, { id: "la_city", label: "City of Los Angeles" }],
    ramsey: [{ id: "stpaul", label: "St. Paul" }, { id: "maplewood", label: "Maplewood" }],
  },
  zips: {
    uninc: [{ id: "90022", label: "90022" }, { id: "90001", label: "90001" }, { id: "90255", label: "90255" }],
    la_city: [{ id: "90004", label: "90004" }, { id: "90006", label: "90006" }, { id: "90010", label: "90010" }],
    stpaul: [{ id: "55104", label: "55104" }, { id: "55102", label: "55102" }, { id: "55103", label: "55103" }, { id: "55106", label: "55106" }],
    maplewood: [{ id: "55109", label: "55109" }, { id: "55117", label: "55117" }],
  },
  districts: {
    uninc: [{ id: "d1", label: "District 1" }, { id: "d2", label: "District 2" }, { id: "d3", label: "District 3" }],
    la_city: [{ id: "cd1", label: "CD 1" }, { id: "cd10", label: "CD 10" }, { id: "cd13", label: "CD 13" }],
    stpaul: [{ id: "w1", label: "Ward 1" }, { id: "w2", label: "Ward 2" }, { id: "w3", label: "Ward 3" }, { id: "w4", label: "Ward 4" }],
    maplewood: [{ id: "mw1", label: "District A" }, { id: "mw2", label: "District B" }],
  },
  neighborhoods: {
    uninc: [{ id: "east_la", label: "East Los Angeles" }, { id: "florence", label: "Florence-Graham" }, { id: "altadena", label: "Altadena" }, { id: "willowbrook", label: "Willowbrook" }],
    la_city: [{ id: "koreatown", label: "Koreatown" }, { id: "westlake", label: "Westlake" }, { id: "echo_park", label: "Echo Park" }],
    stpaul: [{ id: "summit_u", label: "Summit-University" }, { id: "frogtown", label: "Frogtown" }, { id: "payne_phalen", label: "Payne-Phalen" }, { id: "north_end", label: "North End" }, { id: "downtown_sp", label: "Downtown" }, { id: "west_side", label: "West Side" }],
    maplewood: [{ id: "mw_central", label: "Central" }, { id: "mw_south", label: "South" }],
  },
};

const PCFG = {
  east_la: { seed: 42, cr: 0.78, d: 0.88 }, florence: { seed: 88, cr: 0.76, d: 0.85 },
  altadena: { seed: 137, cr: 0.72, d: 0.82 }, willowbrook: { seed: 155, cr: 0.74, d: 0.83 },
  koreatown: { seed: 170, cr: 0.80, d: 0.90 }, westlake: { seed: 185, cr: 0.77, d: 0.87 },
  echo_park: { seed: 195, cr: 0.68, d: 0.84 }, summit_u: { seed: 200, cr: 0.83, d: 0.90 },
  frogtown: { seed: 260, cr: 0.85, d: 0.87 }, payne_phalen: { seed: 275, cr: 0.71, d: 0.85 },
  north_end: { seed: 290, cr: 0.82, d: 0.86 }, downtown_sp: { seed: 310, cr: 0.42, d: 0.78 },
  west_side: { seed: 330, cr: 0.73, d: 0.84 }, mw_central: { seed: 350, cr: 0.40, d: 0.70 },
  mw_south: { seed: 365, cr: 0.38, d: 0.68 },
};

function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

function genParcels(nid, cty, city, zipId, w, h) {
  const cfg = PCFG[nid] || { seed: 100, cr: 0.6, d: 0.8 };
  const r = rng(cfg.seed + w);
  const ps = []; let id = 0; const gs = 19; const isLA = cty === "la";
  const sts = isLA
    ? ["Whittier Blvd","Atlantic Ave","Olympic Blvd","Cesar Chavez Ave","Marengo St","Ford Blvd","Floral Dr","Eastern Ave"]
    : ["University Ave","Selby Ave","Marshall Ave","Dale St N","Victoria St","Lexington Pkwy","Snelling Ave","Western Ave N"];
  const hR = [h*0.28,h*0.52,h*0.78], vR = [w*0.22,w*0.55,w*0.82];
  for (let gx=8;gx<w-8;gx+=gs) for (let gy=8;gy<h-8;gy+=gs) {
    if (hR.some(y=>Math.abs(gy-y)<5)||vR.some(x=>Math.abs(gx-x)<5)) continue;
    if (r()>cfg.d) continue;
    const pw=gs*(0.55+r()*0.35),ph=gs*(0.55+r()*0.35);
    const ic=r()<cfg.cr, tr=r();
    const tp=tr<0.35?"SFH":tr<0.52?"ADU":tr<0.78?"Multi 2-4":"Multi 5+";
    const yb=ic?Math.floor(1945+r()*49):Math.floor(1995+r()*30);
    const bd=tp==="SFH"?Math.floor(2+r()*3):tp==="ADU"?Math.floor(1+r()*1.5):Math.floor(1+r()*3);
    const un=tp==="SFH"?1:tp==="ADU"?1:tp==="Multi 2-4"?Math.floor(2+r()*3):Math.floor(5+r()*20);
    const br=tp==="SFH"?1400+r()*800:tp==="ADU"?900+r()*500:800+r()*700+bd*150;
    const rr=ic?br*(0.75+r()*0.2):null, ar=br*(1+r()*0.15);
    const st=sts[Math.floor(r()*sts.length)], num=Math.floor(100+r()*9000);
    const nl=(GEO.neighborhoods[city]||[]).find(n=>n.id===nid)?.label||nid;
    ps.push({id:id++,x:gx,y:gy,w:pw,h:ph,isControlled:ic,type:tp,yearBuilt:yb,bedrooms:bd,units:un,
      baseRent:Math.round(br),registeredRent:rr?Math.round(rr):null,askingRent:Math.round(ar),
      address:`${num} ${st}`,neighborhood:nl,city:isLA?(city==="uninc"?"Unincorporated LA County":"Los Angeles"):"St. Paul",
      state:isLA?"CA":"MN",zip:zipId||(isLA?"90022":"55104"),landArea:Math.round(2000+r()*6000),
      assessedValue:Math.round(150000+r()*450000),acsRent:Math.round(1050+r()*150),zoriRent:Math.round(1300+r()*200)});
  }
  return ps;
}

const fmt=v=>`$${Math.round(v).toLocaleString()}`, fmtN=v=>v.toLocaleString();
const LAYERS=[{id:"status",label:"Rent Control Status"},{id:"type",label:"Building Type"},{id:"age",label:"Year Built"}];
const priceTimeline=[{month:"Jul '24",acs:1080,zillow:1320,dwellsy:1410,rc:1150},{month:"Aug",acs:1080,zillow:1340,dwellsy:1430,rc:1155},{month:"Sep",acs:1085,zillow:1350,dwellsy:1450,rc:1158},{month:"Oct",acs:1085,zillow:1370,dwellsy:1470,rc:1160},{month:"Nov",acs:1090,zillow:1380,dwellsy:1490,rc:1165},{month:"Dec",acs:1090,zillow:1400,dwellsy:1510,rc:1170},{month:"Jan '25",acs:1095,zillow:1410,dwellsy:1520,rc:1175},{month:"Feb",acs:1095,zillow:1420,dwellsy:1540,rc:1180}];
const gapData=[{tract:"376.01",registered:1050,asking:1380,gap:31.4},{tract:"361.00",registered:1180,asking:1490,gap:26.3},{tract:"348.02",registered:980,asking:1220,gap:24.5},{tract:"370.00",registered:1250,asking:1480,gap:18.4},{tract:"359.01",registered:1100,asking:1280,gap:16.4}];

function ChartTip({active,payload,label}){
  if(!active||!payload?.length)return null;
  return(<div style={{background:C.white,border:"1px solid #e5e5e5",borderRadius:6,padding:"8px 12px",fontFamily:F.mono,fontSize:11,boxShadow:"0 2px 8px rgba(0,0,0,0.08)"}}>
    <div style={{fontWeight:600,marginBottom:4}}>{label}</div>
    {payload.map((p,i)=>(<div key={i} style={{display:"flex",alignItems:"center",gap:6,marginTop:2}}>
      <span style={{width:8,height:8,borderRadius:2,background:p.color||p.fill}}/><span>{p.name}:</span>
      <span style={{fontWeight:600}}>{typeof p.value==="number"&&p.value>50?fmt(p.value):p.value}</span></div>))}
  </div>);
}

function FilterSelect({label,value,onChange,options,disabled}){
  return(<div style={{display:"flex",flexDirection:"column",gap:2,minWidth:0,flex:1}}>
    <label style={{fontFamily:F.mono,fontSize:9,color:C.grayLight,textTransform:"uppercase",letterSpacing:0.5}}>{label}</label>
    <select value={value} onChange={e=>onChange(e.target.value)} disabled={disabled}
      style={{fontFamily:F.sans,fontSize:12,padding:"6px 8px",borderRadius:5,border:"1px solid #ddd",
        background:disabled?"#f5f5f5":C.white,color:disabled?C.grayLight:C.black,
        cursor:disabled?"default":"pointer",appearance:"auto",minWidth:0,width:"100%"}}>
      <option value="">All</option>
      {options.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}
    </select>
  </div>);
}

function InteractiveMap({parcels,layer,hoveredId,selectedId,onHover,onSelect,onHoverPos}){
  const canvasRef=useRef(null),pRef=useRef(parcels),sRef=useRef({hoveredId,selectedId,layer});
  pRef.current=parcels;sRef.current={hoveredId,selectedId,layer};

  const gc=useCallback((p,ly)=>{
    if(ly==="status")return p.isControlled?C.controlled:C.exempt;
    if(ly==="type")return p.type==="SFH"?"#10B981":p.type==="ADU"?"#8B5CF6":p.type==="Multi 2-4"?"#F59E0B":"#EF4444";
    if(ly==="age"){if(p.yearBuilt<1960)return"#1E40AF";if(p.yearBuilt<1980)return"#3B82F6";if(p.yearBuilt<1995)return"#60A5FA";if(p.yearBuilt<2010)return"#FBBF24";return"#F59E0B";}
    return C.controlled;
  },[]);

  const draw=useCallback(()=>{
    const cv=canvasRef.current;if(!cv)return;
    const ctx=cv.getContext("2d"),dpr=window.devicePixelRatio||2,rect=cv.getBoundingClientRect();
    cv.width=rect.width*dpr;cv.height=rect.height*dpr;ctx.scale(dpr,dpr);
    const w=rect.width,h=rect.height,st=sRef.current;
    ctx.fillStyle=C.mapBg;ctx.fillRect(0,0,w,h);
    ctx.strokeStyle=C.road;ctx.lineWidth=0.5;
    for(let x=0;x<w;x+=19){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
    for(let y=0;y<h;y+=19){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
    ctx.strokeStyle=C.majorRoad;ctx.lineWidth=4;
    [h*0.28,h*0.52,h*0.78].forEach(y=>{ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();});
    [w*0.22,w*0.55,w*0.82].forEach(x=>{ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();});
    for(const p of pRef.current){
      const hv=st.hoveredId===p.id,sel=st.selectedId===p.id,col=gc(p,st.layer);
      ctx.globalAlpha=sel?0.9:hv?0.75:0.4;ctx.fillStyle=col;ctx.fillRect(p.x,p.y,p.w,p.h);ctx.globalAlpha=1;
      if(sel){ctx.strokeStyle=C.red;ctx.lineWidth=2.5;ctx.strokeRect(p.x-1,p.y-1,p.w+2,p.h+2);}
      else if(hv){ctx.strokeStyle=C.red;ctx.lineWidth=1.5;ctx.strokeRect(p.x-0.5,p.y-0.5,p.w+1,p.h+1);}
      else{ctx.strokeStyle=col;ctx.globalAlpha=0.3;ctx.lineWidth=0.5;ctx.strokeRect(p.x,p.y,p.w,p.h);ctx.globalAlpha=1;}
    }
  },[gc]);

  useEffect(()=>{draw();},[parcels,hoveredId,selectedId,layer,draw]);
  useEffect(()=>{window.addEventListener("resize",draw);return()=>window.removeEventListener("resize",draw);},[draw]);

  const ht=useCallback(e=>{
    const cv=canvasRef.current;if(!cv)return null;
    const rect=cv.getBoundingClientRect(),mx=e.clientX-rect.left,my=e.clientY-rect.top;
    for(let i=pRef.current.length-1;i>=0;i--){const p=pRef.current[i];if(mx>=p.x&&mx<=p.x+p.w&&my>=p.y&&my<=p.y+p.h)return p;}
    return null;
  },[]);

  return(<canvas ref={canvasRef}
    onMouseMove={e=>{const p=ht(e);onHover(p?.id??null);onHoverPos(p?{x:e.clientX,y:e.clientY}:null);if(canvasRef.current)canvasRef.current.style.cursor=p?"pointer":"default";}}
    onClick={e=>{const p=ht(e);onSelect(p?.id??null);}}
    onMouseLeave={()=>{onHover(null);onHoverPos(null);}}
    style={{width:"100%",height:"100%",display:"block"}}/>);
}

function HoverTooltip({parcel,pos}){
  if(!parcel||!pos)return null;
  return(<div style={{position:"fixed",left:pos.x+16,top:pos.y-8,zIndex:200,background:C.white,borderRadius:6,padding:"10px 14px",boxShadow:"0 4px 16px rgba(0,0,0,0.15)",border:"1px solid #e5e5e5",pointerEvents:"none",maxWidth:260}}>
    <div style={{fontFamily:F.serif,fontSize:16,fontWeight:600}}>{parcel.address}</div>
    <div style={{fontFamily:F.mono,fontSize:10,color:C.grayLight,marginTop:2}}>{parcel.neighborhood} · {parcel.zip}</div>
    <div style={{fontFamily:F.mono,fontSize:10,color:C.grayLight,marginTop:6}}><b style={{color:C.black}}>{parcel.units}</b> unit{parcel.units!==1?"s":""} · {parcel.type} · Built {parcel.yearBuilt}</div>
  </div>);
}

function Sidepanel({open,onClose,children}){
  return(<>
    <div onClick={onClose} style={{position:"fixed",inset:0,zIndex:149,background:"rgba(0,0,0,0.08)",opacity:open?1:0,pointerEvents:open?"auto":"none",transition:"opacity 0.25s"}}/>
    <div style={{position:"fixed",top:56,right:0,bottom:0,zIndex:150,width:"min(440px,85vw)",background:C.white,transform:open?"translateX(0)":"translateX(100%)",transition:"transform 0.3s cubic-bezier(0.32,0.72,0,1)",boxShadow:open?"-8px 0 30px rgba(0,0,0,0.1)":"none",display:"flex",flexDirection:"column",borderTopLeftRadius:12}}>
      <div style={{padding:"12px 16px 0",display:"flex",justifyContent:"flex-end"}}>
        <button onClick={onClose} style={{background:"#f3f3f3",border:"none",borderRadius:6,width:32,height:32,cursor:"pointer",fontSize:16,display:"flex",alignItems:"center",justifyContent:"center",color:C.grayLight,fontWeight:700}}>✕</button>
      </div>
      <div style={{flex:1,overflowY:"auto",padding:"0 20px 24px"}}>{children}</div>
    </div>
  </>);
}

function MC({label,value}){return(<div style={{background:"#f8f8f8",borderRadius:8,padding:"10px 12px"}}><span style={{fontFamily:F.mono,fontSize:9,color:C.grayLight,textTransform:"uppercase",letterSpacing:0.3}}>{label}</span><div style={{fontFamily:F.sans,fontSize:14,fontWeight:600,marginTop:2}}>{value}</div></div>);}
function SCard({source,color,value,detail}){return(<div style={{background:C.cream,borderRadius:8,padding:"12px 14px",borderLeft:`3px solid ${color}`,marginBottom:8,flex:1,minWidth:160}}><span style={{fontFamily:F.mono,fontSize:10,color:C.grayLight}}>{source}</span><div style={{fontFamily:F.serif,fontSize:22,fontWeight:600,marginTop:2}}>{value}</div><span style={{fontFamily:F.mono,fontSize:9,color:C.grayLight}}>{detail}</span></div>);}

function ParcelDetail({parcel}){
  if(!parcel)return null;const p=parcel;
  const gp=p.registeredRent?Math.round((p.askingRent-p.registeredRent)/p.registeredRent*100):null;
  return(<div style={{display:"flex",flexDirection:"column",gap:16}}>
    <div style={{textAlign:"center",paddingBottom:12,borderBottom:"1px solid #eee"}}>
      <h2 style={{fontFamily:F.serif,fontSize:22,fontWeight:600,margin:0}}>{p.address}</h2>
      <p style={{fontFamily:F.mono,fontSize:11,color:C.grayLight,marginTop:4}}>{p.neighborhood} · {p.city}, {p.state} {p.zip}</p>
      <p style={{fontFamily:F.mono,fontSize:11,color:C.grayLight,marginTop:2}}>Built {p.yearBuilt} · {fmtN(p.landArea)} sqft</p>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
      <MC label="Property Use" value={p.type}/><MC label="Assessed Value" value={fmt(p.assessedValue)}/>
      <MC label="Total Units" value={p.units}/><MC label="Bedrooms" value={p.bedrooms}/>
    </div>
    <div style={{background:p.isControlled?"rgba(59,130,246,0.06)":"rgba(245,158,11,0.06)",border:`1px solid ${p.isControlled?"rgba(59,130,246,0.2)":"rgba(245,158,11,0.2)"}`,borderRadius:8,padding:14}}>
      <div style={{display:"flex",alignItems:"center",gap:8}}>
        <span style={{width:8,height:8,borderRadius:"50%",background:p.isControlled?C.controlled:C.exempt}}/>
        <span style={{fontFamily:F.mono,fontSize:11,fontWeight:600,textTransform:"uppercase"}}>{p.isControlled?"Rent Controlled":"Exempt from Rent Control"}</span>
      </div>
      <p style={{fontFamily:F.sans,fontSize:12,color:C.grayLight,marginTop:6,lineHeight:1.5}}>{p.isControlled?`Built in ${p.yearBuilt}, subject to local rent stabilization with a 3% annual cap.`:`Built in ${p.yearBuilt}${p.yearBuilt>=1995?", exempt due to post-1995 construction":""}. May be subject to statewide protections.`}</p>
    </div>
    <div>
      <h3 style={{fontFamily:F.sans,fontSize:14,fontWeight:600,marginBottom:8}}>Unit Level Data</h3>
      {p.registeredRent&&<SCard source="Rent Control Registry" color={C.rc} value={fmt(p.registeredRent)} detail={`Registered rent · ${p.units} unit${p.units!==1?"s":""}`}/>}
      <SCard source="Active Listing (Dwellsy)" color={C.dwellsy} value={fmt(p.askingRent)} detail="Current asking price"/>
    </div>
    {gp!==null&&(<div style={{background:gp>15?"rgba(224,86,90,0.06)":C.cream,borderRadius:8,padding:14,border:gp>15?"1px solid rgba(224,86,90,0.2)":"1px solid #eee"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span style={{fontFamily:F.mono,fontSize:10,textTransform:"uppercase",color:C.grayLight}}>Transparency Gap</span>
        <span style={{fontFamily:F.mono,fontSize:14,fontWeight:700,color:gp>20?C.red:gp>10?C.exempt:C.grayLight}}>+{gp}%</span>
      </div>
      <div style={{display:"flex",marginTop:8,height:8,borderRadius:4,overflow:"hidden"}}>
        <div style={{flex:p.registeredRent,background:C.rc,opacity:0.7}}/><div style={{flex:p.askingRent-p.registeredRent,background:`repeating-linear-gradient(45deg,${C.red}30,${C.red}30 3px,${C.red}50 3px,${C.red}50 6px)`}}/>
      </div>
      <div style={{display:"flex",justifyContent:"space-between",marginTop:4,fontFamily:F.mono,fontSize:9,color:C.grayLight}}><span>Registered: {fmt(p.registeredRent)}</span><span>Asking: {fmt(p.askingRent)}</span></div>
    </div>)}
    <div>
      <h3 style={{fontFamily:F.sans,fontSize:14,fontWeight:600,marginBottom:8}}>Aggregate Data</h3>
      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
        <SCard source="American Community Survey" color={C.acs} value={fmt(p.acsRent)} detail="2023 5-year estimates"/>
        <SCard source="Zillow Observed Rent Index" color={C.zillow} value={fmt(p.zoriRent)} detail={`Zip Code ${p.zip}`}/>
      </div>
    </div>
  </div>);
}

function GeoSummaryCard({parcels,filters,onDismiss}){
  const ct=parcels.filter(p=>p.isControlled).length,ex=parcels.length-ct;
  const pct=parcels.length>0?Math.round(ct/parcels.length*100):0;
  const tu=parcels.reduce((a,p)=>a+p.units,0);
  const sfh=parcels.filter(p=>p.type==="SFH").length,multi=parcels.filter(p=>p.type==="Multi 2-4"||p.type==="Multi 5+").length,adu=parcels.filter(p=>p.type==="ADU").length;
  const ar=parcels.length>0?Math.round(parcels.reduce((a,p)=>a+p.askingRent,0)/parcels.length):0;
  const rcs=parcels.filter(p=>p.registeredRent);
  const avgR=rcs.length>0?Math.round(rcs.reduce((a,p)=>a+p.registeredRent,0)/rcs.length):null;
  const pts=[];
  if(filters.neighborhood){const nl=GEO.neighborhoods[filters.city]||[];const n=nl.find(x=>x.id===filters.neighborhood);if(n)pts.push(n.label);}
  if(filters.city){const cl=GEO.cities[filters.county]||[];const c=cl.find(x=>x.id===filters.city);if(c)pts.push(c.label);}
  if(filters.county){const co=GEO.counties.find(x=>x.id===filters.county);if(co)pts.push(co.label);}
  const title=pts.length>0?pts.join(", "):"All Areas";

  return(<div style={{position:"absolute",top:10,right:16,zIndex:80,width:300,background:"rgba(255,255,255,0.96)",borderRadius:10,boxShadow:"0 4px 20px rgba(0,0,0,0.12)",border:"1px solid #e8e8e8",backdropFilter:"blur(6px)",overflow:"hidden",animation:"slideDown 0.3s cubic-bezier(0.32,0.72,0,1)"}}>
    <div style={{background:C.black,color:C.white,padding:"12px 14px",display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
      <div><span style={{fontFamily:F.mono,fontSize:9,color:C.yellow,textTransform:"uppercase",letterSpacing:1}}>Area Summary</span>
        <h3 style={{fontFamily:F.serif,fontSize:18,fontWeight:600,margin:"2px 0 0"}}>{title}</h3></div>
      <button onClick={onDismiss} style={{background:"rgba(255,255,255,0.15)",border:"none",borderRadius:4,width:24,height:24,cursor:"pointer",fontSize:12,color:C.white,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>✕</button>
    </div>
    <div style={{padding:"12px 14px",display:"flex",flexDirection:"column",gap:10}}>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6}}>
        <div style={{background:"#f8f8f8",borderRadius:6,padding:"8px 10px"}}><span style={{fontFamily:F.mono,fontSize:8,color:C.grayLight,textTransform:"uppercase"}}>Total Parcels</span><div style={{fontFamily:F.sans,fontSize:16,fontWeight:700}}>{fmtN(parcels.length)}</div></div>
        <div style={{background:"#f8f8f8",borderRadius:6,padding:"8px 10px"}}><span style={{fontFamily:F.mono,fontSize:8,color:C.grayLight,textTransform:"uppercase"}}>Total Units</span><div style={{fontFamily:F.sans,fontSize:16,fontWeight:700}}>{fmtN(tu)}</div></div>
      </div>
      <div>
        <div style={{display:"flex",justifyContent:"space-between",fontFamily:F.mono,fontSize:9,marginBottom:4}}>
          <span style={{color:C.controlled}}>Controlled: {fmtN(ct)} ({pct}%)</span><span style={{color:C.exempt}}>Exempt: {fmtN(ex)}</span>
        </div>
        <div style={{display:"flex",height:8,borderRadius:4,overflow:"hidden"}}><div style={{width:`${pct}%`,background:C.controlled,transition:"width 0.3s"}}/><div style={{flex:1,background:C.exempt}}/></div>
      </div>
      <div style={{display:"flex",gap:6}}>
        {[{l:"SFH",c:sfh,cl:"#10B981"},{l:"ADU",c:adu,cl:"#8B5CF6"},{l:"Multi",c:multi,cl:"#F59E0B"}].map(t=>(
          <div key={t.l} style={{flex:1,background:"#f8f8f8",borderRadius:6,padding:"6px 8px",textAlign:"center"}}>
            <span style={{fontFamily:F.mono,fontSize:8,color:C.grayLight}}>{t.l}</span>
            <div style={{fontFamily:F.sans,fontSize:13,fontWeight:600,color:t.cl}}>{fmtN(t.c)}</div></div>))}
      </div>
      <div style={{display:"flex",gap:6}}>
        <div style={{flex:1,background:C.cream,borderRadius:6,padding:"8px 10px",borderLeft:`3px solid ${C.dwellsy}`}}>
          <span style={{fontFamily:F.mono,fontSize:8,color:C.grayLight}}>Avg Asking</span>
          <div style={{fontFamily:F.serif,fontSize:16,fontWeight:600}}>{fmt(ar)}</div></div>
        {avgR&&(<div style={{flex:1,background:C.cream,borderRadius:6,padding:"8px 10px",borderLeft:`3px solid ${C.rc}`}}>
          <span style={{fontFamily:F.mono,fontSize:8,color:C.grayLight}}>Avg Registered</span>
          <div style={{fontFamily:F.serif,fontSize:16,fontWeight:600}}>{fmt(avgR)}</div></div>)}
      </div>
      {avgR&&(<div style={{fontFamily:F.mono,fontSize:9,color:C.red,textAlign:"center",padding:"4px 0"}}>
        Avg transparency gap: +{Math.round((ar-avgR)/avgR*100)}%</div>)}
    </div>
  </div>);
}

function PricePanel({open,onClose}){
  return(<>
    <div onClick={onClose} style={{position:"fixed",inset:0,zIndex:149,background:"rgba(0,0,0,0.08)",opacity:open?1:0,pointerEvents:open?"auto":"none",transition:"opacity 0.25s"}}/>
    <div style={{position:"fixed",top:56,left:0,bottom:0,zIndex:150,width:"min(460px,90vw)",background:C.white,transform:open?"translateX(0)":"translateX(-100%)",transition:"transform 0.3s cubic-bezier(0.32,0.72,0,1)",boxShadow:open?"8px 0 30px rgba(0,0,0,0.1)":"none",display:"flex",flexDirection:"column",borderTopRightRadius:12}}>
      <div style={{padding:"14px 20px 0",display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
        <div><span style={{fontFamily:F.mono,fontSize:10,color:C.red,textTransform:"uppercase",letterSpacing:1}}>Analysis</span>
          <h2 style={{fontFamily:F.serif,fontSize:20,fontWeight:600,margin:"4px 0 0"}}>Multi-Layered Price Comparison</h2>
          <p style={{fontFamily:F.sans,fontSize:12,color:C.grayLight,marginTop:4,lineHeight:1.4}}>Comparing registered rents, ACS benchmarks, and active listing prices.</p></div>
        <button onClick={onClose} style={{background:"#f3f3f3",border:"none",borderRadius:6,width:32,height:32,cursor:"pointer",fontSize:16,display:"flex",alignItems:"center",justifyContent:"center",color:C.grayLight,fontWeight:700,flexShrink:0}}>✕</button>
      </div>
      <div style={{flex:1,overflowY:"auto",padding:"16px 20px 24px"}}>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:20}}>
          {[{s:"Rent Control",v:"$1,180",c:C.rc,d:"Registry median"},{s:"ACS 5-Year",v:"$1,095",c:C.acs,d:"Census benchmark"},{s:"Zillow ZORI",v:"$1,420",c:C.zillow,d:"Observed index"},{s:"Dwellsy",v:"$1,540",c:C.dwellsy,d:"Active asking"}].map(d=>(
            <div key={d.s} style={{background:C.cream,borderRadius:8,padding:"10px 12px",borderLeft:`3px solid ${d.c}`}}>
              <span style={{fontFamily:F.mono,fontSize:9,color:C.grayLight}}>{d.s}</span>
              <div style={{fontFamily:F.serif,fontSize:20,fontWeight:600}}>{d.v}</div>
              <span style={{fontFamily:F.mono,fontSize:8,color:C.grayLight}}>{d.d}</span></div>))}
        </div>
        <h3 style={{fontFamily:F.sans,fontSize:13,fontWeight:600,marginBottom:8}}>Price Timeline</h3>
        <div style={{height:200,marginBottom:20}}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={priceTimeline} margin={{left:0,right:5,top:5,bottom:5}}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee"/>
              <XAxis dataKey="month" tick={{fontSize:9,fontFamily:F.mono}}/>
              <YAxis tick={{fontSize:9,fontFamily:F.mono}} domain={[900,1650]} tickFormatter={v=>`$${v}`}/>
              <RTooltip content={<ChartTip/>}/>
              <Line type="monotone" dataKey="dwellsy" name="Dwellsy" stroke={C.dwellsy} strokeWidth={2} dot={false}/>
              <Line type="monotone" dataKey="zillow" name="Zillow" stroke={C.zillow} strokeWidth={2} dot={false}/>
              <Line type="monotone" dataKey="rc" name="Registry" stroke={C.rc} strokeWidth={2} dot={false}/>
              <Line type="monotone" dataKey="acs" name="ACS" stroke={C.acs} strokeWidth={2} strokeDasharray="6 3" dot={false}/>
              <Legend iconType="line" wrapperStyle={{fontFamily:F.mono,fontSize:9}}/>
            </LineChart>
          </ResponsiveContainer>
        </div>
        <h3 style={{fontFamily:F.sans,fontSize:13,fontWeight:600,marginBottom:8}}>Transparency Gap by Tract</h3>
        <p style={{fontFamily:F.sans,fontSize:11,color:C.grayLight,marginBottom:10,lineHeight:1.4}}>Gaps above 20% flag potential non-compliance with the 3% cap.</p>
        {gapData.map(d=>(<div key={d.tract} style={{display:"flex",alignItems:"center",gap:10,padding:"7px 0",borderBottom:"1px solid #f5f5f5"}}>
          <span style={{fontFamily:F.mono,fontSize:10,width:55,color:C.grayLight}}>Tr {d.tract}</span>
          <div style={{flex:1,height:20,position:"relative",borderRadius:4,overflow:"hidden"}}>
            <div style={{position:"absolute",inset:0,background:"#f0f0f0"}}/>
            <div style={{position:"absolute",left:0,top:0,bottom:0,width:`${d.registered/16}%`,background:C.rc,opacity:0.6,display:"flex",alignItems:"center",paddingLeft:4,fontSize:9,fontFamily:F.mono,color:C.white}}>{fmt(d.registered)}</div>
            <div style={{position:"absolute",left:`${d.registered/16}%`,top:0,bottom:0,width:`${(d.asking-d.registered)/16}%`,background:`repeating-linear-gradient(45deg,${C.red}25,${C.red}25 3px,${C.red}45 3px,${C.red}45 6px)`,display:"flex",alignItems:"center",justifyContent:"flex-end",paddingRight:4,fontSize:9,fontFamily:F.mono,color:C.red}}>{fmt(d.asking)}</div>
          </div>
          <span style={{fontFamily:F.mono,fontSize:11,fontWeight:700,width:45,textAlign:"right",color:d.gap>20?C.red:d.gap>15?C.exempt:C.grayLight}}>+{d.gap}%</span>
        </div>))}
      </div>
    </div>
  </>);
}

function MapLegend({layer}){
  const items=useMemo(()=>{
    if(layer==="status")return[{color:C.controlled,label:"Rent Controlled"},{color:C.exempt,label:"Exempt"}];
    if(layer==="type")return[{color:"#10B981",label:"SFH"},{color:"#8B5CF6",label:"ADU"},{color:"#F59E0B",label:"Multi 2-4"},{color:"#EF4444",label:"Multi 5+"}];
    if(layer==="age")return[{color:"#1E40AF",label:"Pre-1960"},{color:"#3B82F6",label:"1960-79"},{color:"#60A5FA",label:"1980-94"},{color:"#FBBF24",label:"1995-09"},{color:"#F59E0B",label:"2010+"}];
    return[];
  },[layer]);
  return(<div style={{position:"absolute",bottom:16,left:16,zIndex:50,background:"rgba(255,255,255,0.94)",borderRadius:8,padding:"10px 14px",boxShadow:"0 2px 8px rgba(0,0,0,0.1)",display:"flex",gap:14,fontFamily:F.mono,fontSize:10,backdropFilter:"blur(4px)"}}>
    {items.map(i=>(<span key={i.label} style={{display:"flex",alignItems:"center",gap:5}}><span style={{width:10,height:10,borderRadius:2,background:i.color}}/>{i.label}</span>))}
  </div>);
}

export default function OpenRentDemo(){
  const[county,setCounty]=useState("ramsey");
  const[city,setCity]=useState("stpaul");
  const[zip,setZip]=useState("");
  const[district,setDistrict]=useState("");
  const[neighborhood,setNeighborhood]=useState("summit_u");
  const[layer,setLayer]=useState("status");
  const[hoveredId,setHoveredId]=useState(null);
  const[selectedId,setSelectedId]=useState(null);
  const[hoverPos,setHoverPos]=useState(null);
  const[priceOpen,setPriceOpen]=useState(false);
  const[geoCardDismissed,setGeoCardDismissed]=useState(false);
  const[mapSize,setMapSize]=useState({w:800,h:600});
  const mapWrapRef=useRef(null);

  const cityOpts=useMemo(()=>GEO.cities[county]||[],[county]);
  const zipOpts=useMemo(()=>GEO.zips[city]||[],[city]);
  const distOpts=useMemo(()=>GEO.districts[city]||[],[city]);
  const nOpts=useMemo(()=>GEO.neighborhoods[city]||[],[city]);

  const hCounty=v=>{setCounty(v);setCity("");setZip("");setDistrict("");setNeighborhood("");setSelectedId(null);setGeoCardDismissed(false);};
  const hCity=v=>{setCity(v);setZip("");setDistrict("");setNeighborhood("");setSelectedId(null);setGeoCardDismissed(false);};
  const hZip=v=>{setZip(v);setSelectedId(null);setGeoCardDismissed(false);};
  const hDist=v=>{setDistrict(v);setSelectedId(null);setGeoCardDismissed(false);};
  const hNeigh=v=>{setNeighborhood(v);setSelectedId(null);setGeoCardDismissed(false);};

  useEffect(()=>{const el=mapWrapRef.current;if(!el)return;const ro=new ResizeObserver(e=>{const{width,height}=e[0].contentRect;setMapSize({w:Math.round(width),h:Math.round(height)});});ro.observe(el);return()=>ro.disconnect();},[]);
  useEffect(()=>{if(city&&nOpts.length>0&&!neighborhood)setNeighborhood(nOpts[0].id);},[city,nOpts,neighborhood]);

  const activeN=neighborhood||(nOpts.length>0?nOpts[0].id:"summit_u");
  const parcels=useMemo(()=>genParcels(activeN,county,city,zip,mapSize.w,mapSize.h),[activeN,county,city,zip,mapSize.w,mapSize.h]);
  const hovP=useMemo(()=>parcels.find(p=>p.id===hoveredId),[parcels,hoveredId]);
  const selP=useMemo(()=>parcels.find(p=>p.id===selectedId),[parcels,selectedId]);
  const panelOpen=selectedId!==null;
  const showGeo=!geoCardDismissed&&(county||city||neighborhood);

  return(<div style={{height:"100vh",display:"flex",flexDirection:"column",fontFamily:F.sans,overflow:"hidden"}}>
    <nav style={{background:C.black,color:C.white,height:56,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 16px",flexShrink:0,zIndex:200}}>
      <span style={{fontFamily:F.serif,fontSize:28,fontWeight:500,letterSpacing:-0.5}}>Open Rent</span>
      <span style={{fontFamily:F.mono,fontSize:10,color:C.yellow,textTransform:"uppercase",letterSpacing:1}}>Prototype Demo</span>
    </nav>

    <div style={{borderBottom:`1px solid ${C.black}`,background:C.white,padding:"10px 16px",flexShrink:0,zIndex:100,display:"flex",gap:10,alignItems:"flex-end",overflowX:"auto"}}>
      <FilterSelect label="County" value={county} onChange={hCounty} options={GEO.counties}/>
      <FilterSelect label="City" value={city} onChange={hCity} options={cityOpts} disabled={!county}/>
      <FilterSelect label="Zip Code" value={zip} onChange={hZip} options={zipOpts} disabled={!city}/>
      <FilterSelect label="Council District" value={district} onChange={hDist} options={distOpts} disabled={!city}/>
      <FilterSelect label="Neighborhood" value={neighborhood} onChange={hNeigh} options={nOpts} disabled={!city}/>
      <div style={{width:1,height:36,background:"#ddd",flexShrink:0}}/>
      <button onClick={()=>setPriceOpen(!priceOpen)} style={{fontFamily:F.mono,fontSize:10,padding:"6px 12px",borderRadius:6,cursor:"pointer",whiteSpace:"nowrap",border:`1px solid ${priceOpen?C.red:"#ddd"}`,background:priceOpen?C.red:C.white,color:priceOpen?C.white:C.gray,transition:"all 0.15s",textTransform:"uppercase",letterSpacing:0.5,alignSelf:"flex-end",marginBottom:1}}>◆ Price Comparison</button>
    </div>

    <div style={{position:"absolute",top:56+62+10,left:16,zIndex:50,display:"flex",gap:4}}>
      {LAYERS.map(l=>(<button key={l.id} onClick={()=>setLayer(l.id)} style={{fontFamily:F.mono,fontSize:10,padding:"6px 10px",borderRadius:6,cursor:"pointer",border:`1px solid ${layer===l.id?C.black:"rgba(0,0,0,0.15)"}`,background:layer===l.id?"rgba(18,18,18,0.9)":"rgba(255,255,255,0.9)",color:layer===l.id?C.yellow:C.gray,backdropFilter:"blur(4px)",transition:"all 0.15s"}}>{l.label}</button>))}
    </div>

    <div ref={mapWrapRef} style={{flex:1,position:"relative",overflow:"hidden"}}>
      <InteractiveMap parcels={parcels} layer={layer} hoveredId={hoveredId} selectedId={selectedId} onHover={setHoveredId} onSelect={setSelectedId} onHoverPos={setHoverPos}/>
      <MapLegend layer={layer}/>
      {showGeo&&<GeoSummaryCard parcels={parcels} filters={{county,city,zip,district,neighborhood:activeN}} onDismiss={()=>setGeoCardDismissed(true)}/>}
    </div>

    <HoverTooltip parcel={hovP} pos={hoverPos}/>
    <Sidepanel open={panelOpen} onClose={()=>setSelectedId(null)}><ParcelDetail parcel={selP}/></Sidepanel>
    <PricePanel open={priceOpen} onClose={()=>setPriceOpen(false)}/>

    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Work+Sans:wght@300;400;500;600;700&family=Roboto+Mono:wght@300;400;500;600;700&display=swap');
      *{box-sizing:border-box;margin:0;}body{overflow:hidden;}
      @keyframes slideDown{from{opacity:0;transform:translateY(-12px);}to{opacity:1;transform:translateY(0);}}
    `}</style>
  </div>);
}
