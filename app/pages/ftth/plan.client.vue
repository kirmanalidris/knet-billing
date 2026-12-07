<template>
  <div class="ftth-planner-container">
    <div id="crosshair"><div class="crosshair-dot"></div></div>
    <div id="modeBar">🎯 Arahkan Pasbidik ke Kabel / Node</div>
    <button id="satBtn" class="btn-sat-toggle" @click="toggleSatelliteMode">🛰️ Mode Satelit</button>
    <div id="map"></div>

    <div id="drawerBackdrop" class="drawer-backdrop" @click="closeSideDrawer"></div>
    <div id="sideDrawer" aria-hidden="true">
      <div class="drawer-head">
        <div id="drawerIcon" class="drawer-icon">⚙️</div>
        <div>
          <div id="drawerTitle" class="drawer-title">Detail</div>
          <div id="drawerSubtitle" class="drawer-subtitle">Editor</div>
        </div>
        <button class="drawer-close" @click="closeSideDrawer" aria-label="Tutup">✕</button>
      </div>
      <div id="drawerBody" class="drawer-body"></div>
      <div id="drawerFooter" class="drawer-footer"></div>
    </div>

    <div id="hudControls" class="hud-controls"></div>

    <div class="bottom-left-group">
      <button class="btn-gps" @click="locateUserGPS">🎯 Lokasi Saya</button>
      <button class="btn-panel" style="background:#ca8a04; color:#fff; border:none;" @click="toggleMeasureMode">📏 Ukur Jarak</button>
      <button class="btn-panel" @click="togglePanel">⚙️ Parameter & Backup</button>
    </div>

    <div id="sidebar" class="panel-hidden">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <h3 style="font-size:.95rem;color:#38bdf8;">Settings & Project Storage</h3>
        <span @click="togglePanel" style="font-weight:bold;cursor:pointer;">✕</span>
      </div>

      <div class="card">
        <div class="card-title">Kustomisasi Tampilan Kabel</div>
        <div class="form-group">
          <label>Tebal Kabel (px):</label>
          <input type="number" id="cableWeight" value="1" min="1" max="10" @input="updateCableStyle">
        </div>
        <div class="form-group">
          <label>Warna Kabel:</label>
          <select id="cableColor" @change="updateCableStyle">
            <option value="#38bdf8">🔵 Sky Blue</option>
            <option value="#facc15">🟡 Kuning</option>
            <option value="#22c55e">🟢 Hijau</option>
            <option value="#ef4444">🔴 Merah</option>
            <option value="#a855f7">🟣 Ungu</option>
            <option value="#ffffff">⚪ Putih</option>
            <option value="#000000">⚫ Hitam</option>
          </select>
        </div>
      </div>

      <div class="card">
        <div class="card-title">Manajemen Data Project (JSON)</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px;">
          <button class="btn-action-panel" style="background:#16a34a;" @click="exportProjectData">💾 Export JSON</button>
          <button class="btn-action-panel" @click="triggerImportFile">📥 Import JSON</button>
        </div>
        <input type="file" id="importFileInput" accept=".json" style="display:none" @change="importProjectData">
        <button class="btn-action-panel" style="background:#dc2626;" @click="clearAllData">🗑️ Hapus Semua Data</button>
      </div>

      <div class="card">
        <div class="card-title">Aturan Loss Kabel & Splicing</div>
        <div class="form-group">
          <label>Redaman Kabel (dB/km):</label>
          <input type="number" id="lossPerKm" value="0.35" step="0.01" @input="calculateTopology">
        </div>
        <div class="form-group">
          <label>Loss Sambungan (dB/Splice):</label>
          <input type="number" id="lossSplice" value="0.1" step="0.05" @input="calculateTopology">
        </div>
        <div class="form-group">
          <label>Loss Adapter (dB/Node):</label>
          <input type="number" id="lossAdapter" value="0.4" step="0.1" @input="calculateTopology">
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount } from 'vue'

let L = null;
let map = null;
let streetTile = null;
let satelliteTile = null;
let isSatellite = false;

let nodes = {};
let cables = {};
let nodeCounter = { OLT:0, ODP:0, ONT:0, UPLINK:0 };

let isMeasuring = false;
let measurePoints = [];
let measurePolyline = null;
let measureTempPolyline = null;

let userLocationMarker = null, userAccuracyCircle = null;
let targetNodeId = null, targetCableId = null, targetPointIndex = -1;

let isMovingNodeMode = false;
let movingNodeId = null;
let oldNodeLatLng = null;

let isCableMode = false, isEditCableMode = false, isMovingPointMode = false, forceUnlock = false;
let cableSourcePort = 'DIRECT', cableSourceEndpoint = '';
let pendingCableTargetNodeId = null, pendingCableTargetEndpoint = null;
let editingCableId = null, startNodeId = null, currentCablePath = [];
let selectedCableCore = 1;
let physicalCableCounter = 0;

const CABLE_CORES = [
  {id:1,name:'Biru',color:'#2563eb'}, {id:2,name:'Orange',color:'#f97316'},
  {id:3,name:'Hijau',color:'#22c55e'}, {id:4,name:'Coklat',color:'#92400e'}
];

const ALL_SPLITTER_SPECS = [
  '1:2','1:4','1:8','1:16','1:32','1:99','2:98','3:97','4:96','5:95','6:94',
  '7:93','8:92','9:91','10:90','15:85','20:80','25:75','30:70','35:65','40:60','45:55','50:50'
];

let tempPolyline = null;
let tempMarkersGroup = null;
let measureMarkers = null;
let isDrawerOpenLocal = false;

function toggleSatelliteMode() {
  const btn = document.getElementById('satBtn');
  if(isSatellite){
    map.removeLayer(satelliteTile); streetTile.addTo(map); btn.innerText = "🛰️ Mode Satelit"; isSatellite = false;
  }else{
    map.removeLayer(streetTile); satelliteTile.addTo(map); btn.innerText = "🗺️ Mode Standard"; isSatellite = true;
  }
  saveToLocalStorage();
}

function ensureOdpComponents(n){
  if(!n || n.type!=='ODP') return;
  if(!n.components || Array.isArray(n.components)) n.components={};
  if(!Array.isArray(n.components.splitters)) n.components.splitters=[];
  if(!Array.isArray(n.components.connections)) n.components.connections=[];
  n.components.splitters.forEach((x,i)=>{ x.id=x.id||`S${i+1}`; x.enabled=x.enabled!==false; x.spec=x.spec||'1:8'; });
}

function endpointKey(nodeId, kind, id, port){ return `${nodeId}:${kind}:${id}:${port}`; }
function parseEndpoint(endpoint){
  if(!endpoint) return {nodeId:'', kind:'DIRECT', id:'', port:'OUT'};
  const p=String(endpoint).split(':');
  if(p[0]==='DIRECT') return { nodeId:p[1]||'', kind:'DIRECT', id:p[1]||'', port:p[2]||'OUT' };
  return { nodeId:p[0]||'', kind:p[1]||'DIRECT', id:p[2]||'', port:p.slice(3).join(':')||'OUT' };
}

function endpointLabel(n,endpoint){
  const e=parseEndpoint(endpoint);
  if(!n) return endpoint||'-';
  if(e.kind==='DIRECT') return n.type==='ONT' ? 'ONT IN' : n.type==='UPLINK' ? 'UPLINK OUT' : 'DIRECT OUT';
  if(e.kind==='UPLINK') return 'OLT UPLINK IN';
  if(e.kind==='COREPASS') return `Core ${e.id} • ${coreInfo(e.id).name} • PASS-${e.port}`;
  if(e.kind==='PON') return `PON ${e.port} OUT`;
  if(e.kind==='SPLITTER'){
    if(e.port==='IN') return `Splitter/Ratio ${e.id} IN`;
    if(e.port==='PASS') return `Splitter/Ratio ${e.id} PASS`;
    if(e.port==='BRANCH') return `Splitter/Ratio ${e.id} BRANCH`;
    return `Splitter ${e.id} OUT ${e.port}`;
  }
  return endpoint;
}

function corePassEndpoint(nodeId, coreId, dir){ return `COREPASS:${nodeId}:${Number(coreId)}:${dir}`; }
function getCorePassEndpoints(n, mode){
  if(!n || n.type!=='ODP') return [];
  const core=Number(selectedCableCore||1);
  return mode==='source'
    ? [{id:corePassEndpoint(n.id,core,'OUT'),label:`🔁 Core ${core} • ${coreInfo(core).name} • PASS-THROUGH OUT`,type:'COREPASS'}]
    : [{id:corePassEndpoint(n.id,core,'IN'),label:`🔁 Core ${core} • ${coreInfo(core).name} • PASS-THROUGH IN`,type:'COREPASS'}];
}

function getUniversalEndpoints(n,mode='source'){
  if(!n) return [];
  if(n.type==='UPLINK') return mode==='source' ? [{id:`DIRECT:${n.id}:OUT`,label:'🌐 TELKOM / UPLINK OUT',type:'DIRECT'}] : [];
  if(n.type==='OLT'){
    if(mode==='target') return [{id:`UPLINK:${n.id}:IN`,label:'🌐 UPLINK / INTERNET IN',type:'UPLINK'}];
    return [1,2,3].map(i=>({id:`PON:${n.id}:${i}`,label:`🟥 PON ${i} • FIBER OUT`,type:'PON'}));
  }
  if(n.type==='ONT') return [{id:`DIRECT:${n.id}:IN`,label:'🟩 ONT INPUT',type:'DIRECT'}];
  if(n.type!=='ODP') return [];
  ensureOdpComponents(n);
  const out=[];
  out.push(...getCorePassEndpoints(n,mode));
  n.components.splitters.filter(x=>x.enabled!==false).forEach(x=>{
    out.push({id:endpointKey(n.id,'SPLITTER',x.id,'IN'),label:`🟩 ${x.id} Spec ${x.spec} IN`,type:'SPLITTER'});
    getSplitterPorts(x.spec).forEach(port=>{
      out.push({ id:endpointKey(n.id,'SPLITTER',x.id,String(port.id)), label:`🟩 ${x.id} OUT ${port.label||port.id}`, type:'SPLITTER' });
    });
  });
  return out;
}

function getCableEndpointPair(c){
  if(!c) return {source:'', target:''};
  let source = String(c.sourceEndpoint || '');
  let target = String(c.targetEndpoint || '');
  if(!source){
    const sn = nodes[c.from];
    if(sn && (sn.type === 'OLT' || sn.type === 'UPLINK')) source = `DIRECT:${sn.id}:OUT`;
  }
  if(!target){
    const tn = nodes[c.to];
    if(tn && tn.type === 'ONT') target = `DIRECT:${tn.id}:IN`;
  }
  return { source, target };
}

function getEndpointUsageInfo(endpoint){
  const ep = String(endpoint || '');
  if(!ep) return {used:false, type:'', direction:'', cable:null, other:''};
  const cable = Object.values(cables).find(c => {
    const pair = getCableEndpointPair(c); return pair.source === ep || pair.target === ep;
  });
  if(cable){
    const pair = getCableEndpointPair(cable);
    const isSource = pair.source === ep;
    const direction = isSource ? '→' : '←';
    const otherEp = isSource ? pair.target : pair.source;
    return {used:true, type:'KABEL', direction, cable, other:otherEp};
  }
  for (const n of Object.values(nodes)) {
    if (n.type !== 'ODP') continue;
    const connections = getOdpConnections(n);
    const matchFrom = connections.find(x => String(x.from || '') === ep);
    if (matchFrom) return {used:true, type:'PATCH', direction:'→', cable:null, other:matchFrom.to};
    const matchTo = connections.find(x => String(x.to || '') === ep);
    if (matchTo) return {used:true, type:'PATCH', direction:'←', cable:null, other:matchTo.from};
  }
  return {used:false, type:'', direction:'', cable:null, other:''};
}

function renderPortStatusLine(n, endpoint){
  const usage = getEndpointUsageInfo(endpoint);
  const rx = getEndpointRx(n, endpoint);
  const hasRx = rx!==null && rx!==undefined && !Number.isNaN(Number(rx));
  const rxVal = hasRx ? Number(rx) : null;
  const rxClass = hasRx ? (rxVal>=-25?'val-good':rxVal>=-28?'val-warn':'val-bad') : '';
  let statusHtml;
  if(!usage.used){
    statusHtml = `<span class="port-status-badge free">🟢 KOSONG • BEBAS DIPAKAI</span>`;
  }else{
    let targetText = '';
    if(usage.other){
      const oe = parseEndpoint(usage.other);
      const targetNode = nodes[oe.nodeId] || nodes[oe.id];
      if(targetNode) targetText = ` ${usage.direction} ${targetNode.name}`;
      else if (n) targetText = ` ${usage.direction} ${endpointLabel(n, usage.other)}`;
    }
    const typeLabel = usage.type === 'PATCH' ? 'PATCH' : 'TERPAKAI';
    statusHtml = `<span class="port-status-badge used">🔴 ${typeLabel}${targetText}</span>`;
  }
  const signalHtml = hasRx ? `<span class="port-signal-line ${rxClass}">📶 ${rxVal.toFixed(2)} dBm</span>` : '';
  return { html: `${statusHtml}${signalHtml}`, isUsed: usage.used };
}

function isUniversalEndpointUsed(endpoint){
  const ep = String(endpoint || ''); if(!ep) return false; return getEndpointUsageInfo(ep).used;
}

function getEndpointRx(n,endpoint){
  if(!n) return null; n.endpointRx=n.endpointRx||{}; return n.endpointRx[endpoint] ?? null;
}

function setEndpointRx(n,endpoint,value){
  if(!n) return; n.endpointRx=n.endpointRx||{}; n.endpointRx[endpoint]=value;
}

function legacyPortFromEndpoint(endpoint){
  const e=parseEndpoint(endpoint);
  if(e.kind==='DIRECT') return 'DIRECT';
  if(e.kind==='PON') return `PON${e.port}`;
  if(e.kind==='UPLINK') return 'UPLINK';
  if(e.kind==='COREPASS') return `CORE${e.id}-${e.port}`;
  if(e.kind==='SPLITTER') return e.port;
  return endpoint;
}

function getOdpConnections(n){
  if(!n || n.type!=='ODP') return []; ensureOdpComponents(n);
  if(!Array.isArray(n.components.connections)) n.components.connections=[];
  return n.components.connections;
}

function getInternalConnection(endpoint){
  for(const n of Object.values(nodes)){
    if(n.type!=='ODP') continue;
    const hit=getOdpConnections(n).find(x=>x.from===endpoint);
    if(hit) return {node:n,connection:hit};
  }
  return null;
}

function connectOdpEndpoints(odpId,from,to){
  const n=nodes[odpId]; if(!n || n.type!=='ODP') return; ensureOdpComponents(n);
  if(from===to){ alert('Sumber dan tujuan tidak boleh sama.'); return; }
  const connections=getOdpConnections(n);
  if(connections.some(x=>x.from===from)){ alert('Port sumber sudah memiliki koneksi internal.'); return; }
  if(connections.some(x=>x.to===to)){ alert('Port tujuan sudah memiliki koneksi internal.'); return; }
  connections.push({id:'ic_'+Date.now(),from,to});
  calculateTopology(); openNodePopup(odpId);
}

function deleteOdpConnection(odpId,cid){
  const n=nodes[odpId]; if(!n) return;
  n.components.connections=getOdpConnections(n).filter(x=>x.id!==cid);
  calculateTopology(); openNodePopup(odpId);
}

function showOdpInternalConnect(n){
  const sources=getUniversalEndpoints(n,'source').filter(ep=>!getInternalConnection(ep.id));
  const targets=getUniversalEndpoints(n,'target').filter(ep=>!Object.values(nodes).some(nn=>nn.type==='ODP' && getOdpConnections(nn).some(c=>c.to===ep.id)));
  let html=`<div style="font-size:.88rem;font-weight:800;color:#38bdf8;margin-bottom:8px">🔗 HUBUNGKAN PORT (PATCH INTERNAL)</div>
    <div style="font-size:.7rem;color:#94a3b8;margin-bottom:10px">Hubungkan port secara internal di dalam ODP ini.</div>
    <div class="port-picker"><div class="port-picker-title">SUMBER / OUTPUT</div>
      <select id="internalFrom" class="pop-select" style="width:100%;margin-bottom:8px">
        ${sources.map(x=>`<option value="${x.id}">${x.label}</option>`).join('')}
      </select>
    </div>
    <div class="port-picker"><div class="port-picker-title">TUJUAN / INPUT</div>
      <select id="internalTo" class="pop-select" style="width:100%">
        ${targets.map(x=>`<option value="${x.id}">${x.label}</option>`).join('')}
      </select>
    </div>
    <button class="btn-action-panel btn-action-success" style="width:100%;margin-top:10px" onclick="connectOdpEndpoints('${n.id}',document.getElementById('internalFrom').value,document.getElementById('internalTo').value)">🔗 Sambungkan</button>
    <div class="port-picker" style="margin-top:10px"><div class="port-picker-title">KONEKSI TERPASANG</div>
      ${getOdpConnections(n).length ? getOdpConnections(n).map(c=>`<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px;background:#0f172a;border-radius:6px;margin-bottom:5px"><span style="font-size:.7rem">${endpointLabel(n,c.from)} →${endpointLabel(n,c.to)}</span><button class="btn-action-panel btn-action-danger" style="width:auto;padding:3px 8px;" onclick="deleteOdpConnection('${n.id}','${c.id}')">✕</button></div>`).join('') : '<div style="font-size:.7rem;color:#94a3b8">Belum ada patch internal.</div>'}
    </div>`;
  openSideDrawer('Patch Internal ODP',n.name,html,'🔧',`<button class="btn-action-panel" onclick="openNodePopup('${n.id}')">Kembali ke ODP</button>`);
}

function endpointTapAction(nodeId,endpoint){
  const n=nodes[nodeId]; if(!n) return;
  if(isCableMode && startNodeId!==nodeId){ selectUniversalTarget(nodeId,endpoint); return; }
  if(isUniversalEndpointUsed(endpoint)){ alert('Port tersebut sudah terpakai. Pilih port yang masih KOSONG.'); return; }
  selectUniversalSource(nodeId,endpoint);
}

function openSideDrawer(title,subtitle,html,icon='⚙️',footer=''){
  document.getElementById('drawerIcon').textContent=icon;
  document.getElementById('drawerTitle').textContent=title;
  document.getElementById('drawerSubtitle').textContent=subtitle||'';
  document.getElementById('drawerBody').innerHTML=html;
  document.getElementById('drawerFooter').innerHTML=footer||'';
  const drawer=document.getElementById('sideDrawer');
  drawer.classList.add('open'); document.getElementById('drawerBackdrop').classList.add('open');
  drawer.setAttribute('aria-hidden','false');
}

function closeSideDrawer(){
  const drawer=document.getElementById('sideDrawer'); if(drawer) drawer.classList.remove('open');
  const backdrop=document.getElementById('drawerBackdrop'); if(backdrop) backdrop.classList.remove('open');
  if(drawer) drawer.setAttribute('aria-hidden','true');
}

function coreInfo(id){ return CABLE_CORES.find(c=>c.id===Number(id)) || CABLE_CORES[0]; }
function coreBadge(id){ const c=coreInfo(id); return `<span class="core-pill"><i class="core-dot" style="background:${c.color}"></i> Core ${c.id} • ${c.name}</span>`; }
function renderCorePicker(n){
  const currentPhysical = window.__activePhysicalCableKey || '';
  const usedMap={};
  Object.values(cables).forEach(c=>{
    if(String(c.physicalCableKey||'')===String(currentPhysical) && c.id!==editingCableId) usedMap[Number(c.coreIndex||1)]=c;
  });
  return `<div class="core-grid">${CABLE_CORES.map(c=>{
    const used=!!usedMap[c.id]; const selected=Number(selectedCableCore)===c.id && !used;
    return `<button type="button" class="core-card ${selected?'selected':''} ${used?'used':''}" ${used?'disabled':''} onclick="selectCableCore(${c.id})">
      <div class="core-name"><i class="core-dot" style="background:${c.color}"></i> Core ${c.id} — ${c.name}</div>
      <div class="core-meta">${used?'🔴 Sudah terpakai':'🟢 Siap digunakan'}</div>
    </button>`;
  }).join('')}</div>`;
}

function selectCableCore(id){
  selectedCableCore=Number(id); const n=nodes[startNodeId];
  if(n) showUniversalSourceSelection(n);
}

function professionalSourceCard(n,ep){
  const usage=renderPortStatusLine(n,ep.id); const used=usage.isUsed;
  return `<button class="endpoint-card ${used?'used':''}" ${used?'disabled':''} onclick="${used?'return false;':`selectUniversalSource('${n.id}','${ep.id}')`}">
    <div class="endpoint-main">${used?'🔴':'🟢'} ${ep.label}</div>
    <div class="endpoint-sub">${used?'Port sudah digunakan':'Klik untuk menjadikan SUMBER kabel'}</div>
    <div class="port-status">${usage.html}</div>
  </button>`;
}

function professionalTargetCard(n,ep){
  const usage=renderPortStatusLine(n,ep.id); const used=usage.isUsed;
  return `<button class="endpoint-card ${used?'used':''}" ${used?'disabled':''} onclick="${used?'return false;':`selectUniversalTarget('${n.id}','${ep.id}')`}">
    <div class="endpoint-main">${used?'🔴':'🟢'} ${ep.label}</div>
    <div class="endpoint-sub">${used?'Port sudah digunakan':'Klik untuk menjadi TUJUAN kabel'}</div>
    <div class="port-status">${usage.html}</div>
  </button>`;
}

function showUniversalSourceSelection(n){
  const eps=getUniversalEndpoints(n,'source'); const core=coreInfo(selectedCableCore);
  const html=`<div class="cable-wizard">
    <div class="professional-hint">🧵 <b>MODE TARIK KABEL PROFESIONAL</b><br><b>Core bebas dipilih:</b> Biru/Orange/Hijau/Coklat.</div>
    <div class="wizard-step active">
      <div class="wizard-step-title"><span class="step-num">1</span> PILIH CORE KABEL</div>
      <div class="wizard-sub">Kabel fisik berisi 4 core. Satu core dipakai untuk satu jalur optik.</div>
      ${renderCorePicker(n)}
    </div>
    <div class="wizard-step ${core?'active':''}">
      <div class="wizard-step-title"><span class="step-num">2</span> SUMBER / DARI</div>
      <div class="wizard-sub">${coreBadge(selectedCableCore)}<br>${n.name} • pilih port sumber.</div>
      ${eps.length ? eps.map(ep=>professionalSourceCard(n,ep)).join('') : '<div class="professional-hint">Belum ada port sumber.</div>'}
    </div>
  </div>`;
  openSideDrawer('Mulai Tarik Kabel', `${n.name} • ${core.name} Core`, html, '🧵', `<button class="btn-action-panel" onclick="closeSideDrawer()">Batal</button>`);
}

function showUniversalTargetSelection(n){
  const eps=getUniversalEndpoints(n,'target'); const core=coreInfo(selectedCableCore); const source=nodes[startNodeId];
  const html=`<div class="cable-wizard">
    <div class="wizard-step done">
      <div class="wizard-step-title"><span class="step-num">✓</span> SUMBER TERKUNCI</div>
      <div class="wizard-route">${coreBadge(selectedCableCore)}<br><b>${source?.name||'-'}</b> <span class="route-arrow">→</span> <b>${endpointLabel(source,cableSourceEndpoint)}</b></div>
    </div>
    <div class="wizard-step active">
      <div class="wizard-step-title"><span class="step-num">3</span> PILIH TUJUAN / KE</div>
      <div class="wizard-sub">${n.name} • pilih INPUT yang menerima kabel.</div>
      ${eps.length ? eps.map(ep=>professionalTargetCard(n,ep)).join('') : '<div class="professional-hint">Tidak ada input yang tersedia pada node ini.</div>'}
    </div>
  </div>`;
  openSideDrawer('Pilih Tujuan Kabel', `${n.name} • ${core.name} Core`, html, '🎯', `<button class="btn-action-panel btn-action-danger" onclick="cancelPendingCableTarget()">Batalkan Tarikan</button>`);
}

function selectUniversalSource(nodeId, endpoint){
  const n = nodes[nodeId]; if(!n) return;
  if(isUniversalEndpointUsed(endpoint)){ alert('Port sumber tersebut sudah terpakai.'); return; }
  cableSourceEndpoint = endpoint; cableSourcePort = legacyPortFromEndpoint(endpoint); startNodeId = nodeId;
  closeSideDrawer(); beginCableDrawing(nodeId);
}

function selectUniversalTarget(nodeId, endpoint){
  if(!isCableMode) return;
  if(isUniversalEndpointUsed(endpoint)){ alert('Port tujuan tersebut sudah terpakai.'); return; }
  pendingCableTargetNodeId = nodeId; pendingCableTargetEndpoint = endpoint;
  closeSideDrawer(); createUniversalCable(nodeId, endpoint);
}

function cancelPendingCableTarget(){
  pendingCableTargetNodeId=null; pendingCableTargetEndpoint=null; closeSideDrawer(); resetCableModeUI();
}

function createUniversalCable(targetNodeId, targetEndpoint){
  const targetNode = nodes[targetNodeId], sourceNode = nodes[startNodeId];
  if(!sourceNode || !targetNode || targetNodeId === startNodeId) return;

  const currentSourceEp = cableSourceEndpoint; const currentTargetEp = targetEndpoint;
  if(!currentSourceEp || !currentTargetEp){ alert('Port sumber/tujuan tidak valid.'); resetCableModeUI(); return; }
  if(isUniversalEndpointUsed(currentSourceEp) || isUniversalEndpointUsed(currentTargetEp)){ alert('Port sumber/tujuan sudah terpakai.'); resetCableModeUI(); return; }

  const addingCore = !!window.__activePhysicalCableKey;
  if(!addingCore) currentCablePath.push(targetNode.latlng);
  else if(currentCablePath.length<2) currentCablePath.push(targetNode.latlng);
  
  const weight = parseInt(document.getElementById('cableWeight').value) || 1;
  const color = coreInfo(selectedCableCore).color;
  const isDrop = currentSourceEp.includes(':BRANCH');
  const cableId = 'cable_' + Date.now();
  if(!window.__activePhysicalCableKey){ physicalCableCounter++; window.__activePhysicalCableKey = `bundle_${Date.now()}_${physicalCableCounter}`; }
  const bundleKey = window.__activePhysicalCableKey; const bundleName = `Kabel FO 4 Core #${physicalCableCounter || 1}`;

  const polyline = L.polyline(currentCablePath, { color: isDrop ? '#facc15' : color, weight:Math.max(weight,3) }).addTo(map);

  cables[cableId] = {
    id: cableId, from: startNodeId, to: targetNode.id,
    sourceEndpoint: currentSourceEp, targetEndpoint: currentTargetEp, sourcePort: legacyPortFromEndpoint(currentSourceEp),
    path: [...currentCablePath], coreIndex: Number(selectedCableCore||1), coreName: coreInfo(selectedCableCore).name,
    coreColor: coreInfo(selectedCableCore).color, physicalCableKey: bundleKey, physicalCableName: bundleName, polyline
  };

  polyline.on('click', function(evt){ L.DomEvent.stopPropagation(evt); openCablePopup(cableId); });

  pendingCableTargetNodeId = null; pendingCableTargetEndpoint = null;
  resetCableModeUI(); calculateTopology();
}

function isAsymmetricRatio(str){ return str && str.includes(':') && (parseInt(str.split(':')[0])+parseInt(str.split(':')[1])===100); }
function getSplitterPorts(splitter){
  if(!splitter) splitter = '1:8';
  if(isAsymmetricRatio(splitter)){
    const p = splitter.split(':');
    return [ { id:'PASS', label:`PASS ${p[1]}%`, type:'PASS' }, { id:'BRANCH', label:`BRANCH ${p[0]}%`, type:'BRANCH' } ];
  }
  const match = String(splitter).match(/^1:(\d+)$/);
  if(!match) return [];
  const total = parseInt(match[1],10); const ports = [];
  for(let i=1;i<=total;i++){ ports.push({ id:String(i), label:`Port ${i}`, type:'SPLITTER' }); }
  return ports;
}

function togglePanel(){ document.getElementById('sidebar').classList.toggle('panel-hidden'); }
function getCrosshairContainerPoint() { return map.latLngToContainerPoint(map.getCenter()); }
function getCenterLatLng(){ return map.containerPointToLatLng(getCrosshairContainerPoint()); }
function formatDist(meters){ return meters >= 1000 ? (meters/1000).toFixed(2)+' km' : Math.round(meters)+' m'; }

function updateCableStyle(){
  const weight = parseInt(document.getElementById('cableWeight').value) || 1;
  const color = document.getElementById('cableColor').value || '#38bdf8';
  Object.values(cables).forEach(c=>{
    const isDrop = c.sourceEndpoint && c.sourceEndpoint.includes(':BRANCH');
    c.polyline.setStyle({ weight, color:isDrop ? '#facc15' : color });
  });
  saveToLocalStorage();
}

function locateUserGPS(){
  if(!navigator.geolocation){ alert("Browser tidak mendukung Geolocation!"); return; }
  document.getElementById('modeBar').innerText = "📡 Mencari Sinyal GPS...";
  navigator.geolocation.getCurrentPosition(
    pos=>{
      const ll = L.latLng(pos.coords.latitude, pos.coords.longitude); map.flyTo(ll,19,{ animate:true, duration:1 });
      if(userLocationMarker){ userLocationMarker.setLatLng(ll); userAccuracyCircle.setLatLng(ll).setRadius(pos.coords.accuracy); }
      else{
        userAccuracyCircle = L.circle(ll,{ radius:pos.coords.accuracy, color:'#38bdf8', fillColor:'#38bdf8', fillOpacity:.15, weight:1 }).addTo(map);
        userLocationMarker = L.circleMarker(ll,{ radius:8, fillColor:'#0284c7', color:'#fff', weight:3, fillOpacity:1 }).addTo(map);
      }
      document.getElementById('modeBar').innerText = `🎯 Lokasi Terkunci (Akurasi: ${Math.round(pos.coords.accuracy)}m)`;
    },
    ()=>{ alert("Gagal mengambil GPS!"); }, { enableHighAccuracy:true, timeout:10000, maximumAge:0 }
  );
}

function saveToLocalStorage(){
  const exportNodes = {}, exportCables = {};
  Object.keys(nodes).forEach(id=>{
    const n = nodes[id];
    exportNodes[id] = {
      id:n.id, type:n.type, name:n.name, lat:n.latlng.lat, lng:n.latlng.lng, txPower:n.txPower, ratioType:n.ratioType, localSplitter:n.localSplitter,
      components:n.components ? JSON.parse(JSON.stringify(n.components)) : undefined, customerName:n.customerName || '', customerId:n.customerId || '',
      packageName:n.packageName || '', onuType:n.onuType || 'ONT WiFi', serialNumber:n.serialNumber || ''
    };
  });
  Object.keys(cables).forEach(id=>{
    const c = cables[id];
    exportCables[id] = {
      id:c.id, from:c.from, to:c.to, sourcePort:c.sourcePort, sourceEndpoint:c.sourceEndpoint, targetEndpoint:c.targetEndpoint,
      coreIndex:c.coreIndex||1, coreName:c.coreName||coreInfo(c.coreIndex||1).name, coreColor:c.coreColor||coreInfo(c.coreIndex||1).color,
      physicalCableKey:c.physicalCableKey||'', physicalCableName:c.physicalCableName||'', path:c.path.map(pt=>({ lat:pt.lat, lng:pt.lng }))
    };
  });

  const projectData = {
    nodes:exportNodes, cables:exportCables, nodeCounter:nodeCounter, physicalCableCounter:physicalCableCounter, isSatellite:isSatellite,
    settings:{
      lossPerKm: document.getElementById('lossPerKm').value, lossSplice: document.getElementById('lossSplice').value,
      lossAdapter: document.getElementById('lossAdapter').value, cableWeight: document.getElementById('cableWeight').value,
      cableColor: document.getElementById('cableColor').value
    }
  };
  localStorage.setItem('FTTH_PLANNER_DATA', JSON.stringify(projectData));
}

function loadFromLocalStorage(){
  const raw = localStorage.getItem('FTTH_PLANNER_DATA'); if(!raw) return;
  try{
    const data = JSON.parse(raw);
    if(data.isSatellite !== undefined && data.isSatellite !== isSatellite) toggleSatelliteMode();
    renderProjectFromData(data);
  }catch(e){ console.error(e); }
}

function renderProjectFromData(data){
  if (data.nodes) {
    Object.values(data.nodes).forEach(n => {
      if (n.type === 'ODP' && n.components) { if (!n.components.splitters) n.components.splitters = []; }
    });
  }
  Object.values(nodes).forEach(n=>{ if(n.marker) map.removeLayer(n.marker); });
  Object.values(cables).forEach(c=>{ if(c.polyline) map.removeLayer(c.polyline); });
  nodes={}; cables={}; window.__activePhysicalCableKey='';
  if(data.nodeCounter) nodeCounter=data.nodeCounter; if(data.physicalCableCounter) physicalCableCounter=data.physicalCableCounter;

  if(data.settings){
    document.getElementById('lossPerKm').value = data.settings.lossPerKm || 0.35;
    document.getElementById('lossSplice').value = data.settings.lossSplice || 0.1;
    document.getElementById('lossAdapter').value = data.settings.lossAdapter || 0.4;
    document.getElementById('cableWeight').value = data.settings.cableWeight || 1;
    document.getElementById('cableColor').value = data.settings.cableColor || '#38bdf8';
  }

  const weight = parseInt(document.getElementById('cableWeight').value)||1;
  const color = document.getElementById('cableColor').value||'#38bdf8';

  if(data.nodes){
    Object.values(data.nodes).forEach(n=>{
      const latlng = L.latLng(n.lat,n.lng);
      const nodeColor = n.type==='OLT' ? '#ef4444' : n.type==='UPLINK' ? '#a855f7' : n.type==='ONT' ? '#22c55e' : '#3b82f6';
      const marker = L.circleMarker(latlng,{ radius:10, fillColor:nodeColor, color:'#fff', weight:2, fillOpacity:.9 }).addTo(map);

      nodes[n.id]={
        id:n.id, type:n.type, name:n.name, latlng, marker, txPower:parseFloat(n.txPower)||5, ratioType:n.ratioType||'10:90',
        localSplitter:n.localSplitter||'1:8', components:n.components || {splitters:[],connections:[]}, customerName:n.customerName||'',
        customerId:n.customerId||'', packageName:n.packageName||'', onuType:n.onuType||'ONT WiFi', serialNumber:n.serialNumber||'',
        inputRx:null, passRx:null, branchRx:null, finalDropRx:null, prevNodeName:'-'
      };
      marker.on('click',function(evt){ L.DomEvent.stopPropagation(evt); handleNodeMapClick(n.id); });
    });
  }

  if(data.cables){
    Object.values(data.cables).forEach(c=>{
      const path = c.path.map(pt => L.latLng(pt.lat,pt.lng));
      const sourceEndpoint = c.sourceEndpoint || `DIRECT:${c.from}:OUT`;
      const targetEndpoint = c.targetEndpoint || `DIRECT:${c.to}:IN`;
      const isDrop = sourceEndpoint.includes(':BRANCH');
      const polyline = L.polyline(path,{ color:isDrop ? '#facc15' : color, weight }).addTo(map);
      cables[c.id]={ id:c.id, from:c.from, to:c.to, sourcePort:c.sourcePort||'DIRECT', sourceEndpoint, targetEndpoint, path, polyline, coreIndex:Number(c.coreIndex||1), coreName:c.coreName||coreInfo(c.coreIndex||1).name, coreColor:c.coreColor||coreInfo(c.coreIndex||1).color, physicalCableKey:c.physicalCableKey||`${c.from}__${c.to}`, physicalCableName:c.physicalCableName||'Kabel FO 4 Core' };
      polyline.on('click',function(evt){ L.DomEvent.stopPropagation(evt); openCablePopup(c.id); });
    });
  }
  calculateTopology(false);
}

function exportProjectData(){
  saveToLocalStorage(); const raw = localStorage.getItem('FTTH_PLANNER_DATA'); if(!raw) return;
  const blob = new Blob([raw],{ type:'application/json' }); const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href=url; a.download = `FTTH_Planner_${Date.now()}.json`;
  a.click(); URL.revokeObjectURL(url);
}

function triggerImportFile(){ document.getElementById('importFileInput').click(); }
function importProjectData(event){
  const file = event.target.files[0]; if(!file) return;
  const reader = new FileReader();
  reader.onload=function(e){
    try{ const data = JSON.parse(e.target.result); renderProjectFromData(data); saveToLocalStorage(); alert("Import Data Sukses!"); }
    catch(err){ alert("File JSON bermasalah!"); }
  };
  reader.readAsText(file); event.target.value='';
}

function clearAllData(){
  if(confirm("Hapus seluruh project?")){ localStorage.removeItem('FTTH_PLANNER_DATA'); location.reload(); }
}

function checkCrosshairTarget() {
  if (isMeasuring) { updateMeasureTempLine(); return; }
  if (isMovingNodeMode && movingNodeId) {
    const n = nodes[movingNodeId];
    if (n) {
      n.latlng = getCenterLatLng(); n.marker.setLatLng(n.latlng);
      Object.values(cables).forEach(c => {
        let changed = false;
        if (c.from === movingNodeId) { c.path[0] = n.latlng; changed = true; }
        if (c.to === movingNodeId) { c.path[c.path.length - 1] = n.latlng; changed = true; }
        if (changed) c.polyline.setLatLngs(c.path);
      });
    }
    return;
  }
  if (isCableMode) { updateTempPolyline(); return; }
  if (isMovingPointMode && editingCableId && targetPointIndex > 0) {
    const c = cables[editingCableId]; c.path[targetPointIndex] = getCenterLatLng(); c.polyline.setLatLngs(c.path); renderPathWaypoints(c.path); calculateTopology(); return;
  }
  if (forceUnlock) { 
    targetNodeId = null; targetCableId = null; targetPointIndex = -1; 
    setCrosshairState('normal'); renderHUDMenu('EMPTY'); return; 
  }
  const center = getCrosshairContainerPoint(); let foundNode = null, minNodeDist = Infinity;
  Object.values(nodes).forEach(n => {
    const p = map.latLngToContainerPoint(n.latlng); const d = center.distanceTo(p);
    if (d < minNodeDist) { minNodeDist = d; foundNode = n; }
  });
  if (minNodeDist <= 24) {
    targetNodeId = foundNode.id; targetCableId = null; targetPointIndex = -1;
    setCrosshairState('locked'); renderHUDMenu('NODE'); return;
  }
  if (isEditCableMode && editingCableId) {
    const c = cables[editingCableId];
    for (let i = 1; i < c.path.length - 1; i++) {
      const p = map.latLngToContainerPoint(c.path[i]);
      if (center.distanceTo(p) <= 18) { targetPointIndex = i; setCrosshairState('locked'); renderHUDMenu('WAYPOINT'); return; }
    }
  }
  let bestCable = null; let minSegmentDist = Infinity;
  const userCableWeight = parseInt(document.getElementById('cableWeight').value) || 1;
  const KABEL_SNAP_RADIUS = Math.max(12, userCableWeight + 8); 
  Object.values(cables).forEach(c => {
    for (let i = 0; i < c.path.length - 1; i++) {
      const p1 = map.latLngToContainerPoint(c.path[i]); const p2 = map.latLngToContainerPoint(c.path[i + 1]);
      const dist = L.LineUtil.pointToSegmentDistance(center, p1, p2);
      if (dist < minSegmentDist) { minSegmentDist = dist; bestCable = c; }
    }
  });
  if (bestCable && minSegmentDist <= KABEL_SNAP_RADIUS) {
    targetCableId = bestCable.id; targetNodeId = null; targetPointIndex = -1;
    setCrosshairState('locked'); renderHUDMenu('CABLE'); return;
  }
  targetNodeId = null; targetCableId = null; targetPointIndex = -1;
  setCrosshairState('normal'); renderHUDMenu('EMPTY');
}

function setCrosshairState(state){
  const el = document.getElementById('crosshair'); el.classList.remove('locked', 'moving');
  if(state==='locked') el.classList.add('locked'); if(state==='moving') el.classList.add('moving');
}

function toggleForceUnlock(){
  forceUnlock=!forceUnlock;
  if(forceUnlock){ targetNodeId=null; targetCableId=null; targetPointIndex=-1; setCrosshairState('normal'); }
  renderHUDMenu(forceUnlock ? 'EMPTY' : 'NODE');
}

function startMoveNode(id) {
  const n = nodes[id]; if (!n) return;
  isMovingNodeMode = true; movingNodeId = id; oldNodeLatLng = L.latLng(n.latlng.lat, n.latlng.lng);
  setCrosshairState('moving'); closeSideDrawer(); renderHUDMenu();
}

function confirmMoveNode() {
  isMovingNodeMode = false; movingNodeId = null; oldNodeLatLng = null; calculateTopology();
  setCrosshairState('normal'); forceUnlock = false; checkCrosshairTarget();
}

function cancelMoveNode() {
  if (movingNodeId && oldNodeLatLng) {
    const n = nodes[movingNodeId]; n.latlng = oldNodeLatLng; n.marker.setLatLng(n.latlng);
    Object.values(cables).forEach(c => {
      let changed = false;
      if (c.from === movingNodeId) { c.path[0] = n.latlng; changed = true; }
      if (c.to === movingNodeId) { c.path[c.path.length - 1] = n.latlng; changed = true; }
      if (changed) c.polyline.setLatLngs(c.path);
    });
  }
  isMovingNodeMode = false; movingNodeId = null; oldNodeLatLng = null;
  calculateTopology(false); setCrosshairState('normal'); forceUnlock = false; checkCrosshairTarget();
}

function renderHUDMenu(type){
  const hud = document.getElementById('hudControls'); const bar = document.getElementById('modeBar');
  if(!hud || !bar) return;
  if(isMeasuring) {
    hud.innerHTML = `<button class="hud-btn hud-btn-success" onclick="addMeasurePoint()">📍 + Titik Ukur</button><button class="hud-btn hud-btn-warning" onclick="undoMeasurePoint()">↩️ Batal Titik</button><button class="hud-btn hud-btn-danger" onclick="toggleMeasureMode()">✕ Selesai / Tutup</button>`; return;
  }
  if (isMovingNodeMode) {
    const n = nodes[movingNodeId]; bar.innerText = `📍 Geser Peta ke Lokasi Baru untuk ${n ? n.name : 'Node'}`;
    hud.innerHTML=`<button class="hud-btn hud-btn-success" onclick="confirmMoveNode()">📌 Pasang Di Sini</button><button class="hud-btn hud-btn-danger" onclick="cancelMoveNode()">✕ Batal</button>`; return;
  }
  if(isMovingPointMode){
    bar.innerText = '📍 Geser Peta ke Belokan Baru ➔ Tap Pasang';
    hud.innerHTML=`<button class="hud-btn hud-btn-success" onclick="confirmMovePoint()">📌 Pasang Di Sini</button>`; return;
  }
  if(isCableMode){
    bar.innerText = `🔌 Tarik Kabel (${endpointLabel(nodes[startNodeId],cableSourceEndpoint)}) ➔ Pilih Tujuan`;
    hud.innerHTML=`<button class="hud-btn hud-btn-success" onclick="addCablePointAtCenter()">➕ Kunci Belokan</button><button class="hud-btn hud-btn-warning" onclick="undoLastPoint()">↩️ Batal Lekukan</button><button class="hud-btn hud-btn-success" onclick="finishCableAtCenter()">✅ Sambung Tujuan</button><button class="hud-btn hud-btn-danger" onclick="resetCableModeUI()">✕ Batal</button>`; return;
  }
  if(isEditCableMode){
    if(type==='WAYPOINT'){
      bar.innerText = `🎯 Belokan Kabel #${targetPointIndex}`;
      hud.innerHTML=`<button class="hud-btn hud-btn-warning" onclick="startMovingPoint()">📍 Geser Belokan</button><button class="hud-btn hud-btn-danger" onclick="deleteTargetPoint()">🗑️ Hapus Belokan</button><button class="hud-btn hud-btn-success" onclick="resetCableModeUI()">✅ Selesai</button>`;
    }else{
      bar.innerText = '✏️ Mode Edit Belokan Kabel';
      hud.innerHTML=`<button class="hud-btn hud-btn-success" onclick="addNewPointAtCenter()">➕ Tambah Belokan</button><button class="hud-btn hud-btn-success" onclick="resetCableModeUI()">✅ Selesai</button>`;
    } return;
  }
  if(type==='NODE'){
    const n=nodes[targetNodeId]; if(!n) return;
    bar.innerText = `🎯 TERKUNCI: ${n.name}`;
    hud.innerHTML=`<button class="hud-btn" onclick="openNodePopup('${n.id}')">⚙️ Detail & Setting</button><button class="hud-btn hud-btn-success" onclick="startCableModeFromNode('${n.id}')">🔌 Tarik Kabel</button><button class="hud-btn hud-btn-warning" onclick="startMoveNode('${n.id}')">📍 Geser Posisi</button><button class="hud-btn hud-btn-warning" onclick="toggleForceUnlock()">🔓 Lepas Kunci</button><button class="hud-btn hud-btn-danger" onclick="deleteNode('${n.id}')">🗑️ Hapus ${n.type}</button>`; return;
  }
  if(type==='CABLE'){
    const c=cables[targetCableId]; if(!c) return;
    bar.innerText = `🎯 Kabel ${nodes[c.from] ? nodes[c.from].name : ''} ➔ ${nodes[c.to] ? nodes[c.to].name : ''}`;
    hud.innerHTML=`<button class="hud-btn hud-btn-warning" onclick="startEditingCableHUD('${c.id}')">✏️ Edit Belokan</button><button class="hud-btn" onclick="openCablePopup('${c.id}')">📊 Info Kabel</button><button class="hud-btn hud-btn-danger" onclick="deleteCable('${c.id}')">🗑️ Hapus Kabel</button>`; return;
  }
  bar.innerText = forceUnlock ? '🔓 Mode Bebas Kunci' : '🎯 Arahkan Pasbidik ke Kabel / Node';
  hud.innerHTML=`<button class="hud-btn" onclick="addNodeAtCenter('UPLINK')">🌐 +Metro E / Sumber</button><button class="hud-btn" onclick="addNodeAtCenter('OLT')">🖥️ +SFP/OLT</button><button class="hud-btn" onclick="addNodeAtCenter('ODP')">🛜 +ODP</button><button class="hud-btn hud-btn-success" onclick="addNodeAtCenter('ONT')">📡 +ONT Pelanggan</button><button class="hud-btn hud-btn-warning" onclick="toggleForceUnlock()">🔓 Mode Bebas</button>`;
}

function toggleMeasureMode() {
  if (isMeasuring) {
    isMeasuring = false; measurePoints = [];
    if (measurePolyline) map.removeLayer(measurePolyline); if (measureTempPolyline) map.removeLayer(measureTempPolyline);
    measureMarkers.clearLayers(); measurePolyline = null; measureTempPolyline = null;
    forceUnlock = false; setCrosshairState('normal'); checkCrosshairTarget(); 
  } else {
    resetCableModeUI(); forceUnlock = true; isMeasuring = true;
    setCrosshairState('moving'); updateMeasureUI(); renderHUDMenu('MEASURE');
  }
}

function addMeasurePoint() {
  if (!isMeasuring) return;
  const center = getCenterLatLng(); measurePoints.push(center);
  L.circleMarker(center, { radius: 5, color: '#fff', fillColor: '#eab308', fillOpacity: 1, weight: 2 }).addTo(measureMarkers); updateMeasureUI();
}

function undoMeasurePoint() {
  if (!isMeasuring || measurePoints.length === 0) return;
  measurePoints.pop(); measureMarkers.clearLayers();
  measurePoints.forEach(pt => { L.circleMarker(pt, { radius: 5, color: '#fff', fillColor: '#eab308', fillOpacity: 1, weight: 2 }).addTo(measureMarkers); }); updateMeasureUI();
}

function updateMeasureUI() {
  if (!isMeasuring) return;
  if (measurePolyline) map.removeLayer(measurePolyline);
  if (measurePoints.length > 1) { measurePolyline = L.polyline(measurePoints, { color: '#eab308', weight: 4, dashArray: '8,8' }).addTo(map); } 
  else { measurePolyline = null; }
  const bar = document.getElementById('modeBar');
  if (measurePoints.length === 0) bar.innerHTML = `📏 Mode Ukur: Geser Pasbidik lalu Tap '+ Titik'`;
  updateMeasureTempLine();
}

function updateMeasureTempLine() {
  if (!isMeasuring) return;
  if (measureTempPolyline) map.removeLayer(measureTempPolyline);
  if (measurePoints.length > 0) {
    const center = getCenterLatLng(); const lastPt = measurePoints[measurePoints.length - 1];
    measureTempPolyline = L.polyline([lastPt, center], { color: '#eab308', weight: 3, dashArray: '5,5', opacity: 0.6 }).addTo(map);
    let baseDist = 0;
    if (measurePoints.length > 1) { for (let i = 0; i < measurePoints.length - 1; i++) { baseDist += measurePoints[i].distanceTo(measurePoints[i+1]); } }
    const currentDist = baseDist + lastPt.distanceTo(center);
    document.getElementById('modeBar').innerHTML = `📏 Total Jarak: <span style="color:#facc15;font-weight:900;font-size:0.9rem;">${formatDist(currentDist)}</span>`;
  }
}

function addNodeAtCenter(type){
  nodeCounter[type]++; const id = 'node_'+Date.now(), latlng = getCenterLatLng();
  const color = type==='OLT' ? '#ef4444' : type==='UPLINK' ? '#a855f7' : type==='ONT' ? '#22c55e' : '#3b82f6';
  const nodeProps={
    id, type, name: type+' '+nodeCounter[type], latlng, marker:null, txPower:5, ratioType:'10:90', localSplitter:'1:8', components:{splitters:[],connections:[]}, customerName:'', customerId:'', packageName:'', onuType:'ONT WiFi', serialNumber:'', inputRx:null, passRx:null, branchRx:null, finalDropRx:null, prevNodeName:'-'
  };
  const marker = L.circleMarker(latlng,{ radius:10, fillColor:color, color:'#fff', weight:2, fillOpacity:.9 }).addTo(map);
  nodeProps.marker=marker; nodes[id]=nodeProps;
  marker.on('click',function(evt){ L.DomEvent.stopPropagation(evt); handleNodeMapClick(id); });
  forceUnlock=false; calculateTopology(); openNodePopup(id);
}

function handleNodeMapClick(id){
  const n=nodes[id]; if(!n) return;
  if(isCableMode && id!==startNodeId){
    if(n.type==='ODP' || n.type==='OLT'){ showUniversalTargetSelection(n); return; }
    if(n.type==='ONT'){
      const ep=`DIRECT:${n.id}:IN`; if(!isUniversalEndpointUsed(ep)) createUniversalCable(n.id,ep); return;
    }
  }
  openNodePopup(id);
}

function startCableModeFromNode(id){
  const n = nodes[id]; if(!n) return;
  if(n.type==='ODP'){
    ensureOdpComponents(n); const available = getUniversalEndpoints(n,'source').filter(ep => !isUniversalEndpointUsed(ep.id));
    if(!available.length){ alert('Belum ada port Splitter/Ratio yang bebas. Tambahkan komponen Splitter/Ratio terlebih dahulu.'); return; }
    showUniversalSourceSelection(n); return;
  }
  if(n.type==='UPLINK'){ cableSourceEndpoint = `DIRECT:${id}:OUT`; cableSourcePort = 'DIRECT'; beginCableDrawing(id); return; }
  if(n.type==='OLT'){ showUniversalSourceSelection(n); return; }
  alert('Node ini tidak mempunyai output kabel.');
}

function beginCableDrawing(id){
  const n=nodes[id]; if(!n) return;
  isCableMode=true; startNodeId=id; currentCablePath=[n.latlng]; const core=coreInfo(selectedCableCore);
  updateTempPolyline(); document.getElementById('modeBar').innerText=`🧵 Core ${core.id} ${core.name} • ${n.name} / ${endpointLabel(n,cableSourceEndpoint)} → KLIK NODE TUJUAN`; renderHUDMenu('CABLE');
}

function updateTempPolyline(){
  if(!isCableMode) return;
  if(tempPolyline) map.removeLayer(tempPolyline);
  const weight = parseInt(document.getElementById('cableWeight').value)||1; const color = coreInfo(selectedCableCore).color;
  const isDrop = cableSourceEndpoint && cableSourceEndpoint.includes(':BRANCH'); const livePath=[ ...currentCablePath, getCenterLatLng() ];
  tempPolyline = L.polyline(livePath, { color: isDrop ? '#facc15' : color, weight:Math.max(weight,3), dashArray:'8,6' }).addTo(map);
}

function addCablePointAtCenter(){
  if(!isCableMode) return;
  const center=getCenterLatLng(); currentCablePath.push(center);
  L.circleMarker(center,{ radius:4, color:'#facc15', fillColor:'#fff', fillOpacity:1 }).addTo(tempMarkersGroup); updateTempPolyline();
}

function undoLastPoint(){
  if(isCableMode && currentCablePath.length>1){
    currentCablePath.pop(); tempMarkersGroup.clearLayers();
    for(let i=1;i<currentCablePath.length;i++){ L.circleMarker(currentCablePath[i], { radius:4, color:'#facc15', fillColor:'#fff', fillOpacity:1 }).addTo(tempMarkersGroup); }
    updateTempPolyline();
  }
}

function finishCableAtCenter(){
  let targetNode=null;
  if(targetNodeId && targetNodeId!==startNodeId){ targetNode=nodes[targetNodeId]; }
  else {
    const center=getCenterLatLng(); let minDist=Infinity;
    Object.values(nodes).forEach(n=>{ if(n.id===startNodeId) return; const d=center.distanceTo(n.latlng); if(d<minDist){ minDist=d; targetNode=n; } });
  }
  if(!targetNode){ alert("Arahkan pasbidik ke node tujuan!"); return; }
  if(targetNode.type==='ODP' || targetNode.type==='OLT'){ showUniversalTargetSelection(targetNode); return; }
  const targetEndpoint=`DIRECT:${targetNode.id}:IN`;
  if(isUniversalEndpointUsed(targetEndpoint)){ alert('Input tujuan sudah terpakai.'); return; }
  createUniversalCable(targetNode.id,targetEndpoint);
}

function resetCableModeUI(){
  isCableMode=false; isEditCableMode=false; isMovingPointMode=false; forceUnlock=false;
  isMovingNodeMode=false; movingNodeId=null; oldNodeLatLng=null; editingCableId=null; pendingCableTargetNodeId=null; pendingCableTargetEndpoint=null;
  cableSourceEndpoint=''; cableSourcePort='DIRECT'; startNodeId=null; selectedCableCore=1; window.__activePhysicalCableKey='';
  targetPointIndex=-1; currentCablePath=[];
  if(tempPolyline) map.removeLayer(tempPolyline); tempPolyline=null; tempMarkersGroup.clearLayers();
  setCrosshairState('normal'); renderHUDMenu('EMPTY');
}

function startEditingCableHUD(id){
  resetCableModeUI(); isEditCableMode=true; editingCableId=id;
  const c=cables[id]; if(!c) return;
  if(c.path.length<=2){
    const lat=(c.path[0].lat+c.path[1].lat)/2, lng=(c.path[0].lng+c.path[1].lng)/2; c.path.splice(1, 0, L.latLng(lat,lng)); c.polyline.setLatLngs(c.path);
  }
  renderPathWaypoints(c.path); renderHUDMenu('EDIT_CABLE');
}

function renderPathWaypoints(path){
  tempMarkersGroup.clearLayers();
  for(let i=1;i<path.length-1;i++){ L.circleMarker(path[i], { radius:7, color:'#facc15', fillColor:'#ef4444', fillOpacity:1 }).addTo(tempMarkersGroup); }
}

function startMovingPoint(){ isMovingPointMode=true; setCrosshairState('moving'); renderHUDMenu(); }
function confirmMovePoint(){ isMovingPointMode=false; calculateTopology(); renderHUDMenu('EDIT_CABLE'); }

function deleteTargetPoint(){
  if(editingCableId && targetPointIndex>0){
    const c=cables[editingCableId]; c.path.splice(targetPointIndex, 1); c.polyline.setLatLngs(c.path);
    renderPathWaypoints(c.path); calculateTopology(); targetPointIndex=-1; renderHUDMenu('EDIT_CABLE');
  }
}

function addNewPointAtCenter(){
  if(editingCableId){
    const c=cables[editingCableId]; c.path.splice(c.path.length-1, 0, getCenterLatLng()); c.polyline.setLatLngs(c.path);
    renderPathWaypoints(c.path); calculateTopology();
  }
}

function getSymmetricSplitterLoss(splitter){
  const losses={ '1:2':3.5, '1:4':7.5, '1:8':10.5, '1:16':13.8, '1:32':17.0 }; return losses[splitter] ?? 10.5;
}

function getRatioLoss(ratio){
  const losses={
    '1:99':{pass:0.2, branch:21.0}, '2:98':{pass:0.2, branch:18.0}, '3:97':{pass:0.3, branch:16.5}, '4:96':{pass:0.3, branch:15.2},
    '5:95':{pass:0.4, branch:14.2}, '6:94':{pass:0.4, branch:13.5}, '7:93':{pass:0.5, branch:12.8}, '8:92':{pass:0.5, branch:12.2},
    '9:91':{pass:0.6, branch:11.7}, '10:90':{pass:0.6, branch:11.2}, '15:85':{pass:0.9, branch:9.4}, '20:80':{pass:1.2, branch:7.9},
    '25:75':{pass:1.6, branch:6.8}, '30:70':{pass:1.9, branch:5.8}, '35:65':{pass:2.3, branch:5.1}, '40:60':{pass:2.7, branch:4.6},
    '45:55':{pass:3.1, branch:4.0}, '50:50':{pass:3.5, branch:3.5}
  }; return losses[ratio] || {pass:0.6,branch:11.2};
}

function calculatePolylinePathDist(path){
  let total=0; for(let i=0;i<path.length-1;i++){ total += path[i].distanceTo(path[i+1]); } return total;
}

function calculateTopology(triggerSave=true){
  Object.values(nodes).forEach(n=>{
    n.endpointRx = {};
    if(n.type!=='OLT'){ n.inputRx=null; n.passRx=null; n.branchRx=null; n.finalDropRx=null; n.prevNodeName='-'; }
    else{ n.inputRx=null; n.prevNodeName='-'; }
    if(n.type==='ODP') ensureOdpComponents(n);
  });

  const lossKm=parseFloat(document.getElementById('lossPerKm').value);
  const lossSplice=parseFloat(document.getElementById('lossSplice').value);
  const cableLossPerKm=Number.isFinite(lossKm)?lossKm:0.35;
  const spliceLoss=Number.isFinite(lossSplice)?lossSplice:0.05;
  const signalQueue=[]; const signalBest=new Map();

  function pushSignal(node,endpoint,power,prevName='-'){
    if(!node || !endpoint) return; const p=Number(power); if(!Number.isFinite(p)) return;
    const key=`${node.id}|${endpoint}`; const prev=signalBest.get(key); if(prev!==undefined && prev>=p-1e-9) return;
    signalBest.set(key,p); setEndpointRx(node,endpoint,p); if(prevName && prevName!=='-') node.prevNodeName=prevName;
    signalQueue.push({node,endpoint,power:p});
  }

  Object.values(nodes).filter(n=>n.type==='UPLINK').forEach(uplink=>{ const tx=Number(uplink.txPower); pushSignal(uplink, `DIRECT:${uplink.id}:OUT`, Number.isFinite(tx)?tx:5, 'UPLINK'); });
  Object.values(nodes).filter(n=>n.type==='OLT').forEach(olt=>{ const tx=Number(olt.txPower); const power=Number.isFinite(tx)?tx:5; [1,2,3].forEach(i=>{ pushSignal(olt,`PON:${olt.id}:${i}`,power,olt.name||'OLT'); }); });

  function getOutgoingEndpoints(node,inputEndpoint,power){
    if(!node || node.type!=='ODP') return []; ensureOdpComponents(node);
    const e=parseEndpoint(inputEndpoint); const out=[]; const adapterLoss = parseFloat(document.getElementById('lossAdapter')?.value) || 0.4;
    if(e.kind==='COREPASS' && e.port==='IN'){ out.push({ endpoint:corePassEndpoint(node.id,e.id,'OUT'), power }); }
    if(e.kind==='SPLITTER' && e.port==='IN'){
      const x=node.components.splitters.find(v=>String(v.id)===String(e.id) && v.enabled!==false);
      if(x){
        const spec=x.spec||'1:8';
        if(isAsymmetricRatio(spec)){
          const loss=getRatioLoss(spec); const passPower = power - Number(loss.pass||0) - adapterLoss; const branchPower = power - Number(loss.branch||0) - adapterLoss;
          out.push({ endpoint:endpointKey(node.id,'SPLITTER',x.id,'PASS'), power:passPower }); out.push({ endpoint:endpointKey(node.id,'SPLITTER',x.id,'BRANCH'), power:branchPower });
          node.passRx = passPower; node.branchRx = branchPower; node.finalDropRx = branchPower;
        }else{
          const loss=Number(getSymmetricSplitterLoss(spec)||0); const outPower = power - loss - adapterLoss; node.branchRx = outPower; node.finalDropRx = outPower;
          getSplitterPorts(spec).forEach(p=>{ out.push({ endpoint:endpointKey(node.id,'SPLITTER',x.id,String(p.id)), power:outPower }); });
        }
      }
    } return out;
  }
  
  while(signalQueue.length){
    const curr=signalQueue.shift(); const node=curr.node; const endpoint=String(curr.endpoint); const power=curr.power; const parsed=parseEndpoint(endpoint);
    if(node.type==='OLT' && parsed.kind==='UPLINK' && parsed.port==='IN'){ const oltPower=power; [1,2,3].forEach(i=>{ pushSignal(node,`PON:${node.id}:${i}`,oltPower,node.name||'OLT'); }); }
    if(node.type==='ODP'){
      getOutgoingEndpoints(node,endpoint,power).forEach(o=>{ pushSignal(node,o.endpoint,o.power,node.name||'ODP'); });
      getOdpConnections(node).filter(link=>String(link.from)===endpoint).forEach(link=>{ pushSignal(node,link.to,power,node.name||'ODP'); });
    }
    Object.values(cables).forEach(c=>{
      const pair=getCableEndpointPair(c); if(String(pair.source||'')!==endpoint) return;
      const target=nodes[c.to]; if(!target) return;
      const dist=calculatePolylinePathDist(c.path||[]); const cableLoss=(dist/1000)*cableLossPerKm+spliceLoss; const rx=power-cableLoss;
      const targetEndpoint=String(pair.target||`DIRECT:${target.id}:IN`);
      pushSignal(target,targetEndpoint,rx,node.name||'-'); target.inputRx=rx;
      if(target.type==='ODP'){ target.endpointRx=target.endpointRx||{}; target.endpointRx[targetEndpoint]=rx; } target.prevNodeName=node.name||'-';
    });
  }

  if(triggerSave) saveToLocalStorage();
  Object.values(nodes).forEach(n=>{
    const drawerTitle = document.getElementById('drawerTitle');
    if(isDrawerOpenLocal && drawerTitle && drawerTitle.textContent === n.name) openNodePopup(n.id);
  });
}

function openNodePopup(id){
  const n=nodes[id]; if(!n) return;
  let html=`
    <div class="pop-header">
      <input type="text" class="pop-input-text" value="${n.name}" onchange="updateNodeName('${id}',this.value)" placeholder="Nama Node">
      <button style="background:#dc2626;color:#fff;border:none;padding:4px 8px;border-radius:4px;font-weight:bold;cursor:pointer;" onclick="deleteNode('${id}')">Hapus</button>
    </div>
  `;

  if(n.type==='UPLINK'){
    html+=`
      <div class="port-box" style="border-color:#a855f7">
        <div style="font-size:.85rem;font-weight:900;color:#c084fc;margin-bottom:6px">🌐 SUMBER METRO E / TELKOM / UPLINK</div>
        <div class="pop-row"><span>Fungsi:</span><b>Sumber sinyal ke jaringan FO</b></div>
        <div class="pop-row"><span>Output:</span><b>🌐 UPLINK OUT</b></div>
        <div style="font-size:.68rem;color:#94a3b8;margin-top:7px">Pilih core apa saja saat menarik kabel.</div>
      </div>
    `;
  }
  else if(n.type==='OLT'){
    html+=`
      <div class="pop-row"><span>TX Power SFP:</span><div><input type="number" class="pop-input-num" value="${n.txPower}" step=".01" oninput="updateNodeParam('${id}','txPower',this.value)"><span>dBm</span></div></div>
    `;
  }
  else if(n.type==='ODP'){
    ensureOdpComponents(n); const splitterList=n.components.splitters.filter(x=>x.enabled!==false);
    const allPorts=getUniversalEndpoints(n,'source'); const rxEntries=Object.entries(n.endpointRx||{}).filter(([,v])=>v!==null&&v!==undefined);
    html+=`
      <div class="port-box" style="border-color:#38bdf8">
        <div style="font-size:.85rem;font-weight:900;color:#38bdf8;margin-bottom:6px">🛠️ KOMPONEN ODP</div>
        <div style="display:grid;grid-template-columns:1fr;gap:6px;"><button class="btn-action-panel btn-action-success" onclick="addOdpSplitter('${id}')">＋ Tambah Splitter / Ratio</button></div>
        <button class="btn-action-panel" style="margin-top:6px;background:#334155;" onclick="showOdpInternalConnect(nodes['${id}'])">🔗 Patch Internal Port</button>
      </div>
      <div class="port-box">
        <div style="font-size:.8rem;font-weight:800;color:#f8fafc;margin-bottom:6px">📦 KOMPONEN TERPASANG</div>
        ${splitterList.map(x=>`
          <div style="padding:8px;background:#0f172a;border-radius:7px;margin-bottom:6px">
            <div style="display:flex;align-items:center;gap:6px">
              <b style="color:#4ade80">${x.id}</b>
              <input type="text" class="pop-input-text" style="flex:1" placeholder="Nama/Label..." value="${x.name||''}" onchange="updateOdpComponentParam('${id}','splitter','${x.id}','name',this.value)">
              <select class="pop-select" style="width:90px" onchange="updateOdpComponentSpec('${id}','splitter','${x.id}',this.value)">${ALL_SPLITTER_SPECS.map(v=>`<option ${x.spec===v?'selected':''}>${v}</option>`).join('')}</select>
              <button class="btn-action-panel btn-action-danger" style="width:auto;padding:3px 8px;" onclick="removeOdpComponent('${id}','splitter','${x.id}')">✕</button>
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:6px">
              ${(() => {
                const inEp = endpointKey(n.id,'SPLITTER',x.id,'IN'); const inStatus = renderPortStatusLine(n, inEp); const inUsed = inStatus.isUsed; const inLabel = (x.portLabels && x.portLabels['IN']) ? x.portLabels['IN'] : '';
                return `<div style="display:flex;flex-direction:column;gap:2px"><button class="port-btn ${inUsed?'used':''}" ${inUsed?'disabled':''} onclick="${inUsed?'return false;':`endpointTapAction('${id}','${inEp}')`}">${inUsed?'🔴':'🟢'} INPUT<span class="port-status">${inStatus.html}</span></button><input type="text" style="background:#1e293b;border:1px solid #334155;color:#94a3b8;font-size:0.6rem;padding:3px;border-radius:4px;width:100%" placeholder="Label port..." value="${inLabel}" onchange="updateOdpPortLabel('${id}','splitter','${x.id}','IN',this.value)"></div>`;
              })()}
              ${getSplitterPorts(x.spec).map(pt=>{
                const ep=endpointKey(n.id,'SPLITTER',x.id,String(pt.id)); const statusObj = renderPortStatusLine(n, ep); const used = statusObj.isUsed; const portLabel = (x.portLabels && x.portLabels[pt.id]) ? x.portLabels[pt.id] : '';
                return `<div style="display:flex;flex-direction:column;gap:2px"><button class="port-btn ${used?'used':''}" ${used?'disabled':''} onclick="${used?'return false;':`endpointTapAction('${id}','${ep}')`}">${used?'🔴':'🟢'} ${pt.label}<span class="port-status">${statusObj.html}</span></button><input type="text" style="background:#1e293b;border:1px solid #334155;color:#94a3b8;font-size:0.6rem;padding:3px;border-radius:4px;width:100%" placeholder="Label port..." value="${portLabel}" onchange="updateOdpPortLabel('${id}','splitter','${x.id}','${pt.id}',this.value)"></div>`;
              }).join('')}
            </div>
          </div>
        `).join('')}
        ${!splitterList.length?'<div style="font-size:.7rem;color:#94a3b8">Belum ada splitter/ratio.</div>':''}
      </div>
      <div class="port-box">
        <div style="font-size:.8rem;font-weight:800;color:#facc15;margin-bottom:6px">📶 DETAIL SINYAL / ARAH PORT</div>
        ${rxEntries.length ? rxEntries.map(([ep,v])=>`<div class="pop-row"><span>${endpointLabel(n,ep)}${isUniversalEndpointUsed(ep)?' <span style="color:#f87171;font-weight:800">•TERPAKAI</span>':' <span style="color:#4ade80;font-weight:800">•KOSONG</span>'}:</span><b class="${Number(v)>=-25?'val-good':Number(v)>=-28?'val-warn':'val-bad'}">${Number(v).toFixed(2)} dBm</b></div>`).join('') : '<div style="font-size:.7rem;color:#94a3b8">Belum ada sinyal masuk.</div>'}
        <div class="pop-row"><span>Input RX node:</span><b>${n.inputRx!==null?n.inputRx.toFixed(2)+' dBm':'-'}</b></div>
      </div>
    `;
  }
  else if(n.type==='ONT'){
    const rx = n.inputRx!==null ? n.inputRx.toFixed(2)+' dBm' : null;
    html+=`
      <div class="port-box" style="border-color:#22c55e;">
        <div style="font-size:.78rem;font-weight:800;color:#22c55e;margin-bottom:7px;">📡 DATA ONT PELANGGAN</div>
        <div class="pop-row"><span>Nama:</span><input class="pop-input-text" value="${n.customerName||''}" onchange="updateNodeParam('${id}','customerName',this.value)"></div>
        <div class="pop-row"><span>ID:</span><input class="pop-input-text" value="${n.customerId||''}" onchange="updateNodeParam('${id}','customerId',this.value)"></div>
        <div class="pop-row"><span>Tipe:</span><select class="pop-select" onchange="updateNodeParam('${id}','onuType',this.value)"><option ${n.onuType==='ONT WiFi'?'selected':''}>ONT WiFi</option><option ${n.onuType==='ONU'?'selected':''}>ONU</option></select></div>
      </div>
      <div class="port-box">
        <div class="pop-row"><span>Status:</span><b class="${rx ? 'val-good' : 'val-bad'}">${rx ? 'ONLINE' : 'OFFLINE'}</b></div>
        <div class="pop-row"><span>RX ONT:</span><b class="${rx && n.inputRx>=-25 ? 'val-good' : 'val-bad'}">${rx||'-'}</b></div>
      </div>
    `;
  }
  isDrawerOpenLocal = true;
  openSideDrawer(n.name, n.type, html, n.type==='OLT'?'🟥':n.type==='ODP'?'🟦':'🟩', `<button class="btn-action-panel" onclick="closeSideDrawer()">Tutup</button>`);
}

function getBundleSegments(bundleKey){ return Object.values(cables).filter(c=>String(c.physicalCableKey||'')===String(bundleKey)); }
function getBundleCoreSegments(bundleKey, coreId){ return getBundleSegments(bundleKey).filter(c=>Number(c.coreIndex||1)===Number(coreId)); }
function getBundleUsedCores(bundleKey){ const out={}; getBundleSegments(bundleKey).forEach(c=>out[Number(c.coreIndex||1)]=c); return out; }

function startAddCoreToCable(id){
  const c=cables[id]; if(!c) return; const src=nodes[c.from], dst=nodes[c.to]; if(!src||!dst) return;
  const bundleKey=c.physicalCableKey||`${c.from}__${c.to}`; window.__activePhysicalCableKey=bundleKey; const used=getBundleUsedCores(bundleKey);
  const coreCards=CABLE_CORES.map(core=>{
    const seg=used[core.id];
    return `<button class="core-card ${seg?'used':''}" ${seg?'disabled':''} onclick="startSameSegmentCore('${id}',${core.id})"><div class="core-name"><i class="core-dot" style="background:${core.color}"></i> Core ${core.id} — ${core.name}</div></button>`;
  }).join('');
  const usedCores=CABLE_CORES.filter(x=>!!used[x.id]).map(core=>`<button class="endpoint-card" onclick="startContinueCore('${id}',${core.id})"><div class="endpoint-main">${coreBadge(core.id)}</div></button>`).join('');
  const html=`<div class="cable-wizard"><div class="wizard-step active"><div class="wizard-step-title">1. CORE DI SEGMEN INI</div><div class="core-grid">${coreCards}</div></div><div class="wizard-step active"><div class="wizard-step-title">2. LANJUTKAN JALUR CORE</div>${usedCores || '<div class="professional-hint">Belum ada core aktif.</div>'}</div></div>`;
  openSideDrawer('Kelola Kabel 4 Core', `${src.name} → ${dst.name}`, html, '🧵', `<button class="btn-action-panel" onclick="openCablePopup('${id}')">Kembali ke Kabel</button>`);
}

function startSameSegmentCore(id, coreId){
  const c=cables[id]; if(!c) return; window.__activePhysicalCableKey=c.physicalCableKey; selectedCableCore=coreId; editingCableId=null; startNodeId=c.from; currentCablePath=[...c.path]; isCableMode=true; cableSourceEndpoint=''; showUniversalSourceSelection(nodes[c.from]);
}

function startContinueCore(id, coreId){
  const c=cables[id]; if(!c) return; const dst=nodes[c.to]; if(!dst) return; window.__activePhysicalCableKey=c.physicalCableKey; selectedCableCore=coreId; editingCableId=null; startNodeId=dst.id; currentCablePath=[dst.latlng]; isCableMode=true; cableSourceEndpoint=''; showUniversalSourceSelection(dst);
}

function updateCableEndpoint(cableId, endpointType, newEndpoint) {
  const c = cables[cableId]; if (!c) return;
  if (endpointType === 'source') {
    if (isUniversalEndpointUsed(newEndpoint) && c.sourceEndpoint !== newEndpoint) { alert('Port sumber yang dipilih sudah digunakan!'); return; }
    c.sourceEndpoint = newEndpoint; c.sourcePort = legacyPortFromEndpoint(newEndpoint);
  } else if (endpointType === 'target') {
    if (isUniversalEndpointUsed(newEndpoint) && c.targetEndpoint !== newEndpoint) { alert('Port tujuan yang dipilih sudah digunakan!'); return; }
    c.targetEndpoint = newEndpoint;
  }
  calculateTopology(); openCablePopup(cableId);
}

function deleteNode(id) {
  if (nodes[id] && nodes[id].marker) map.removeLayer(nodes[id].marker);
  Object.values(cables).forEach(c => {
    if (c.from === id || c.to === id) { if (c.polyline) map.removeLayer(c.polyline); delete cables[c.id]; }
  });
  delete nodes[id]; resetCableModeUI(); calculateTopology(); closeSideDrawer();
}

function deleteCable(id) {
  if (cables[id] && cables[id].polyline) map.removeLayer(cables[id].polyline);
  delete cables[id]; resetCableModeUI(); calculateTopology(); closeSideDrawer();
}

function updateNodeName(id, name) { if (nodes[id]) { nodes[id].name = name; calculateTopology(); } }
function updateNodeParam(id, key, value) { if (nodes[id]) { nodes[id][key] = value; calculateTopology(); openNodePopup(id); } }
function addOdpSplitter(id) {
  const n = nodes[id]; if (!n) return; ensureOdpComponents(n);
  let maxS = 0; n.components.splitters.forEach(s => { const num = parseInt(s.id.replace(/\D/g, '')); if (!isNaN(num) && num > maxS) maxS = num; });
  n.components.splitters.push({ id: `S${maxS + 1}`, enabled: true, spec: '1:8' });
  calculateTopology(); openNodePopup(id);
}
function updateOdpComponentParam(id, type, cid, key, value) {
  const n = nodes[id]; if (!n) return; ensureOdpComponents(n);
  const c = n.components.splitters.find(x => x.id === cid); if (!c) return; c[key] = value; saveToLocalStorage();
}
function updateOdpComponentSpec(id, type, cid, value) {
  const n = nodes[id]; if (!n) return; ensureOdpComponents(n);
  const c = n.components.splitters.find(x => x.id === cid); if (!c) return; c.spec = value; calculateTopology(); openNodePopup(id);
}
function updateOdpPortLabel(id, type, cid, portId, value) {
  const n = nodes[id]; if (!n) return; ensureOdpComponents(n);
  const c = n.components.splitters.find(x => x.id === cid); if (!c) return;
  if (!c.portLabels) c.portLabels = {}; c.portLabels[portId] = value; saveToLocalStorage();
}
function removeOdpComponent(id, type, cid) {
  const n = nodes[id]; if (!n || n.type !== 'ODP') return; ensureOdpComponents(n);
  const comp = n.components.splitters.find(x => String(x.id) === String(cid)); if (!comp) return;
  const targetEndpoints = [endpointKey(n.id, 'SPLITTER', cid, 'IN')];
  getSplitterPorts(comp.spec).forEach(p => targetEndpoints.push(endpointKey(n.id, 'SPLITTER', cid, String(p.id))));
  const usedCable = Object.values(cables).some(c => { const pair = getCableEndpointPair(c); return targetEndpoints.includes(pair.source) || targetEndpoints.includes(pair.target); });
  const usedPatch = getOdpConnections(n).some(x => targetEndpoints.includes(x.from) || targetEndpoints.includes(x.to));
  if (usedCable || usedPatch) { alert(`Komponen sedang digunakan. Hapus kabel/patch dulu.`); return; }
  n.components.splitters = n.components.splitters.filter(x => String(x.id) !== String(cid));
  if (n.endpointRx) { targetEndpoints.forEach(ep => delete n.endpointRx[ep]); }
  calculateTopology(); openNodePopup(id);
}

function openCablePopup(id) {
  const c = cables[id]; if (!c) return;
  const dist = calculatePolylinePathDist(c.path); const source = nodes[c.from], target = nodes[c.to];
  const pair = getCableEndpointPair(c);
  const lossKm = parseFloat(document.getElementById('lossPerKm').value) || 0.35;
  const cableLoss = (dist / 1000) * lossKm + (parseFloat(document.getElementById('lossSplice').value) || 0.05);

  const html = `
    <div class="pop-header"><span style="font-weight:bold;">Detail Kabel</span><button style="background:#dc2626;color:#fff;border:none;padding:4px 8px;" onclick="deleteCable('${id}')">Hapus</button></div>
    <div class="port-box" style="border-color:#38bdf8;margin-top:8px"><div class="pop-row"><span>Dari:</span><b>${source?.name||'-'}</b></div><div class="pop-row"><span>Ke:</span><b>${target?.name||'-'}</b></div><div class="pop-row"><span>Core:</span>${coreBadge(c.coreIndex||1)}</div><div class="pop-row"><span>Panjang:</span><b style="color:#facc15">${formatDist(dist)}</b></div></div>
    <button class="btn-action-panel btn-action-success" style="width:100%;margin-top:8px" onclick="startAddCoreToCable('${id}')">🧵 Kelola 4 Core</button>
    <div class="port-box" style="border-color:#38bdf8;margin-top:8px"><div style="font-size:.75rem;font-weight:bold;color:#38bdf8;">🔌 PORT SUMBER</div><select class="pop-select" style="width:100%;" onchange="updateCableEndpoint('${id}','source',this.value)">${(source ? getUniversalEndpoints(source,'source') : []).map(ep=>`<option value="${ep.id}" ${ep.id===pair.source?'selected':''}>${ep.label}</option>`).join('')}</select></div>
    <div class="port-box" style="border-color:#4ade80;margin-top:8px"><div style="font-size:.75rem;font-weight:bold;color:#4ade80;">🎯 PORT TUJUAN</div><select class="pop-select" style="width:100%;" onchange="updateCableEndpoint('${id}','target',this.value)">${(target ? getUniversalEndpoints(target,'target') : []).map(ep=>`<option value="${ep.id}" ${ep.id===pair.target?'selected':''}>${ep.label}</option>`).join('')}</select></div>
  `;
  isDrawerOpenLocal = true; openSideDrawer('Detail Jalur', `${source ? source.name : '-'} → ${target ? target.name : '-'}`, html, '🧵', `<button class="btn-action-panel" onclick="closeSideDrawer()">Tutup</button>`);
}

// ------------------------------------------------------------------
// MENGUBAH SEMUA FUNGSI AGAR BISA DIPANGGIL LEAFLET POPUP
// ------------------------------------------------------------------
onMounted(async () => {
  if (typeof window !== 'undefined') {
    Object.assign(window, {
      toggleSatelliteMode, locateUserGPS, toggleMeasureMode, togglePanel, updateCableStyle, exportProjectData, triggerImportFile, importProjectData, clearAllData, closeSideDrawer, addMeasurePoint, undoMeasurePoint, confirmMoveNode, cancelMoveNode, confirmMovePoint, addCablePointAtCenter, undoLastPoint, finishCableAtCenter, resetCableModeUI, startMovingPoint, deleteTargetPoint, addNewPointAtCenter, openNodePopup, startCableModeFromNode, startMoveNode, toggleForceUnlock, deleteNode, startEditingCableHUD, openCablePopup, deleteCable, addNodeAtCenter, updateNodeName, updateNodeParam, addOdpSplitter, updateOdpComponentParam, updateOdpComponentSpec, removeOdpComponent, updateOdpPortLabel, showOdpInternalConnect, connectOdpEndpoints, deleteOdpConnection, endpointTapAction, selectUniversalSource, selectUniversalTarget, cancelPendingCableTarget, selectCableCore, startAddCoreToCable, startSameSegmentCore, startContinueCore, updateCableEndpoint, nodes
    });
  }

  // DYNAMIC IMPORT UNTUK MENCEGAH "window is not defined" DI NUXT SSR
  L = (await import('leaflet')).default;
  await import('leaflet/dist/leaflet.css');

  map = L.map('map', { zoomControl:false }).setView([-6.921,106.926],18);
  streetTile = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom:22, maxNativeZoom:19 }).addTo(map);
  satelliteTile = L.tileLayer('https://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', { maxZoom:22, maxNativeZoom:20, subdomains:['mt0','mt1','mt2','mt3'] });
  tempMarkersGroup = L.layerGroup().addTo(map); measureMarkers = L.layerGroup().addTo(map);
  
  map.on('move viewreset zoomend resize', checkCrosshairTarget);
  loadFromLocalStorage(); renderHUDMenu('EMPTY');
});

onBeforeUnmount(() => { if(map) map.remove(); });
</script>

<style>
* { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
.ftth-planner-container { height: 100vh; width: 100vw; overflow: hidden; background: #0f172a; position: relative; }
#map { height: 100%; width: 100%; z-index: 1; }
#crosshair { position: absolute; top: 50%; left: 50%; width: 0px; height: 0px; z-index: 999; pointer-events: none; display: flex; align-items: center; justify-content: center; }
#crosshair::before { content: ''; position: absolute; width: 2px; height: 32px; background: #facc15; box-shadow: 0 0 3px #000; top: -16px; left: -1px; }
#crosshair::after { content: ''; position: absolute; width: 32px; height: 2px; background: #facc15; box-shadow: 0 0 3px #000; top: -1px; left: -16px; }
.crosshair-dot { position: absolute; width: 8px; height: 8px; top: -4px; left: -4px; background: #ef4444; border: 2px solid #fff; border-radius: 50%; z-index: 1000; transition: transform .15s ease, background .15s ease; }
#crosshair.locked .crosshair-dot { background: #22c55e; transform: scale(1.8); box-shadow: 0 0 15px #22c55e; }
#crosshair.locked::before, #crosshair.locked::after { background: #22c55e; }
#crosshair.moving .crosshair-dot { background: #38bdf8; transform: scale(1.8); box-shadow: 0 0 12px #38bdf8; }
#modeBar { position: absolute; top: 12px; left: 50%; transform: translateX(-50%); z-index: 1001; background: rgba(15,23,42,.95); border: 1.5px solid #38bdf8; color: #fff; padding: 8px 16px; border-radius: 20px; font-size: .78rem; font-weight: bold; box-shadow: 0 4px 15px rgba(0,0,0,.5); pointer-events: none; text-align: center; max-width: 90%; }
.btn-sat-toggle { position: absolute; top: 12px; right: 12px; z-index: 1001; background: rgba(15,23,42,.9); color: #facc15; border: 1px solid #facc15; padding: 8px 14px; border-radius: 20px; font-weight: bold; font-size: .78rem; box-shadow: 0 4px 12px rgba(0,0,0,.5); cursor: pointer; }
.hud-controls { position: absolute; right: 12px; bottom: 50px; transform: translateY(-50%); z-index: 1001; display: flex; flex-direction: column; gap: 8px; align-items: flex-end; max-width: calc(100vw - 24px); }
.hud-btn { background: #0284c7; color: #fff; border: 1px solid #38bdf8; padding: 10px 14px; border-radius: 25px; font-size: .8rem; font-weight: bold; display: flex; align-items: center; gap: 6px; box-shadow: 0 4px 12px rgba(0,0,0,.5); cursor: pointer; white-space: nowrap; }
.hud-btn-success { background: #16a34a; border-color: #4ade80; }
.hud-btn-warning { background: #d97706; border-color: #fcd34d; }
.hud-btn-danger { background: #dc2626; border-color: #fca5a5; }
.bottom-left-group { position: absolute; bottom: 15px; left: 15px; z-index: 1001; display: flex; flex-direction: column; gap: 8px; }
.btn-gps, .btn-panel { padding: 10px 16px; border-radius: 20px; font-weight: bold; font-size: .8rem; cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,.4); }
.btn-gps { background: #38bdf8; color: #0f172a; border: none; }
.btn-panel { background: #334155; color: #fff; border: 1px solid #475569; }
#sidebar { position: absolute; bottom: 0; left: 0; right: 0; max-height: 60vh; background: rgba(15,23,42,.98); color: #f8fafc; padding: 14px; border-top-left-radius: 18px; border-top-right-radius: 18px; box-shadow: 0 -5px 25px rgba(0,0,0,.6); z-index: 2000; overflow-y: auto; border-top: 1px solid #334155; transition: transform .3s ease; }
#sidebar.panel-hidden { transform: translateY(100%); }
.card { background: #1e293b; padding: 10px; border-radius: 8px; margin-bottom: 8px; border: 1px solid #334155; }
.card-title { font-weight: bold; color: #38bdf8; margin-bottom: 6px; font-size: .72rem; text-transform: uppercase; }
.form-group { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; font-size: .78rem; }
input, select { background: #0f172a; border: 1px solid #475569; color: #fff; padding: 5px 8px; border-radius: 5px; outline: none; width: 130px; font-size: .78rem; }
.btn-action-panel { background: #0284c7; color: white; border: none; padding: 8px 12px; border-radius: 6px; font-weight: bold; font-size: .78rem; cursor: pointer; width: 100%; }
.btn-action-success { background: #16a34a; }
.btn-action-danger { background: #dc2626; }
#sideDrawer { position: absolute; top: 0; right: 0; width: min(430px, 94vw); height: 100vh; background: rgba(15,23,42,.985); color: #f8fafc; z-index: 3000; border-left: 1px solid #334155; box-shadow: -12px 0 35px rgba(0,0,0,.55); transform: translateX(105%); transition: transform .28s ease; display: flex; flex-direction: column; overflow: hidden; }
#sideDrawer.open { transform: translateX(0); }
.drawer-backdrop { position: absolute; inset: 0; background: rgba(2,6,23,.38); z-index: 2999; opacity: 0; pointer-events: none; transition: opacity .25s ease; }
.drawer-backdrop.open { opacity: 1; pointer-events: auto; }
.drawer-head { min-height: 58px; padding: 10px 12px; display: flex; align-items: center; gap: 9px; border-bottom: 1px solid #334155; background: #111c30; flex: none; }
.drawer-icon { width: 34px; height: 34px; border-radius: 9px; background: #0c4a6e; display: grid; place-items: center; font-size: 18px; }
.drawer-title { font-size: .9rem; font-weight: 800; line-height: 1.15; flex: 1; }
.drawer-subtitle { font-size: .65rem; color: #94a3b8; margin-top: 3px; }
.drawer-close { width: 34px; height: 34px; border: 1px solid #475569; background: #1e293b; color: #fff; border-radius: 8px; font-size: 18px; cursor: pointer; }
.drawer-body { padding: 12px; overflow-y: auto; flex: 1; }
.drawer-footer { padding: 10px 12px; border-top: 1px solid #334155; background: #111c30; display: flex; gap: 7px; flex: none; }
.drawer-footer button { flex: 1; }
.pop-header { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #334155; padding-bottom: 6px; margin-bottom: 6px; gap: 5px; }
.pop-row { display: flex; justify-content: space-between; align-items: center; font-size: .75rem; margin-bottom: 5px; gap: 5px; }
.pop-input-text { background: #0f172a; border: 1px solid #475569; color: #fff; padding: 4px; border-radius: 4px; font-size: .78rem; width: 120px; }
.pop-input-num { background: #0f172a; border: 1px solid #475569; color: #facc15; padding: 4px; border-radius: 4px; font-size: .78rem; width: 80px; text-align: center; font-weight: bold; }
.pop-select { background: #0f172a; border: 1px solid #475569; color: #fff; padding: 4px; border-radius: 4px; font-size: .75rem; width: 175px; }
.port-box { background: #0f172a; border: 1px solid #334155; padding: 8px; border-radius: 6px; margin-top: 6px; }
.val-good { color: #4ade80; font-weight: bold; }
.val-warn { color: #facc15; font-weight: bold; }
.val-bad { color: #f87171; font-weight: bold; }
.port-picker { background: #0f172a; border: 1px solid #334155; border-radius: 8px; padding: 8px; margin-top: 8px; }
.port-picker-title { color: #38bdf8; font-size: .75rem; font-weight: 800; margin-bottom: 7px; }
.port-btn { min-height: 54px; border-radius: 8px; border: 1.5px solid #22c55e; background: #14532d; color: #fff; font-size: .7rem; font-weight: 800; cursor: pointer; padding: 6px; text-align: left; transition: all 0.2s ease; }
.port-btn:hover { background: #166534; }
.port-btn.used { border-color: #ef4444 !important; background: #450a0a !important; color: #fca5a5 !important; cursor: not-allowed !important; }
.port-status-badge { display: block; font-size: .62rem; font-weight: 800; margin-top: 2px; }
.port-status-badge.free { color: #86efac; }
.port-status-badge.used { color: #fecaca; }
.port-signal-line { display: flex; align-items: center; gap: 3px; font-size: .6rem; margin-top: 4px; font-weight: 700; padding-top: 3px; border-top: 1px dashed rgba(248, 250, 252, 0.2); }
.port-hint { display: block; font-size: .56rem; color: #7dd3fc; margin-top: 2px; opacity: .85; }
.port-signal-note { font-size: .6rem; color: #94a3b8; background: rgba(56,189,248,.08); border: 1px solid rgba(56,189,248,.2); border-radius: 6px; padding: 6px 7px; margin: 6px 0; line-height: 1.4; }
.cable-wizard { display:flex; flex-direction:column; gap:10px; }
.wizard-step { background:#0b1220; border:1px solid #263449; border-radius:12px; padding:10px; }
.wizard-step.active { border-color:#38bdf8; box-shadow:0 0 0 1px rgba(56,189,248,.12); }
.wizard-step.done { border-color:#22c55e; }
.wizard-step-title { display:flex; align-items:center; gap:8px; font-size:.78rem; font-weight:900; margin-bottom:8px; }
.step-num { width:23px;height:23px;border-radius:50%;display:grid;place-items:center;background:#1e293b;color:#cbd5e1;font-size:.7rem; }
.active .step-num { background:#0284c7;color:#fff; }
.done .step-num { background:#16a34a;color:#fff; }
.wizard-sub { font-size:.65rem;color:#94a3b8;line-height:1.45;margin-bottom:8px; }
.core-grid { display:grid;grid-template-columns:1fr 1fr;gap:7px; }
.core-card { border:1.5px solid #334155;background:#111827;border-radius:10px;padding:9px;cursor:pointer;color:#fff;text-align:left; }
.core-card:hover { border-color:#38bdf8;background:#172033; }
.core-card.selected { border-color:#38bdf8;background:#082f49;box-shadow:0 0 0 1px #38bdf8; }
.core-card.used { opacity:.42;cursor:not-allowed;border-color:#7f1d1d;background:#1c0b0b; }
.core-name { display:flex;align-items:center;gap:7px;font-size:.76rem;font-weight:900; }
.core-dot { width:14px;height:14px;border-radius:50%;border:2px solid rgba(255,255,255,.7);display:inline-block;flex:none; }
.core-meta { font-size:.58rem;color:#94a3b8;margin-top:4px; }
.endpoint-card { display:block;width:100%;text-align:left;border:1px solid #334155;background:#111827;color:#fff;border-radius:9px;padding:9px;margin-top:6px;cursor:pointer; }
.endpoint-card:hover { border-color:#38bdf8;background:#172033; }
.endpoint-card.used { opacity:.42;cursor:not-allowed;border-color:#7f1d1d; }
.endpoint-main { font-size:.72rem;font-weight:900; }
.endpoint-sub { font-size:.59rem;color:#94a3b8;margin-top:3px; }
.wizard-route { background:#020617;border:1px solid #334155;border-radius:10px;padding:9px;font-size:.66rem;line-height:1.55; }
.wizard-route b { color:#fff; }
.route-arrow { color:#38bdf8;font-weight:900;margin:0 4px; }
.bundle-summary { border:1px solid #334155; background:#0b1220; border-radius:10px; padding:9px; margin-top:8px; }
.bundle-title { display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:.75rem; font-weight:900; }
.bundle-grid { display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-top:8px; }
.bundle-core { border:1px solid #334155; border-radius:8px; padding:7px; background:#111827; }
.bundle-core.free { border-color:#166534; }
.bundle-core.used { border-color:#7f1d1d; }
.bundle-core small { display:block; color:#94a3b8; margin-top:3px; font-size:.56rem; line-height:1.35; }
.segment-list { display:flex; flex-direction:column; gap:6px; margin-top:7px; }
.segment-item { border:1px solid #334155; background:#0f172a; border-radius:8px; padding:7px; font-size:.64rem; }
.segment-item b { color:#e2e8f0; }
.route-chip { display:inline-flex; align-items:center; gap:5px; padding:3px 6px; border-radius:999px; background:#172033; border:1px solid #334155; font-size:.58rem; font-weight:800; }
.core-pill { display:inline-flex;align-items:center;gap:5px;border:1px solid #475569;border-radius:999px;padding:4px 8px;font-size:.62rem;font-weight:900; }
.professional-hint { background:rgba(56,189,248,.07);border:1px solid rgba(56,189,248,.2);border-radius:9px;padding:8px;font-size:.62rem;color:#cbd5e1;line-height:1.5; }
</style>