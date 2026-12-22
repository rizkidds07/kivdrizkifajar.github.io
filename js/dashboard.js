(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = val => String(val ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm = v => String(v || '').trim().toLowerCase().replace(/\b\p{L}/gu,c=>c.toUpperCase());
  const integer = n => new Intl.NumberFormat('id-ID').format(n);
  const decimal = n => Number.isFinite(n)? new Intl.NumberFormat('id-ID',{minimumFractionDigits:1,maximumFractionDigits:2}).format(n):'—';
  const pct = (n,t) => t? Math.round(n/t*100):0;
  const count = (arr,fn) => arr.filter(fn).length;
  const elements=['search','district','category','price','rating','access'];
  const cats = [['Restoran','#dc2626'],['Kafe','#d97706'],['Kedai','#16834d'],['Jajanan','#9333ea']];
  const prices = [['low','≤ Rp50 rb','#d95c2a'],['mid','>50–100 rb','#e5a434'],['high','> Rp100 rb','#516b94'],['unknown','Tidak diketahui','#9ca9b3']];
  const ratings = [['48','≥ 4,8','#bd850a'],['45','4,5–4,7','#50878b'],['under','< 4,5','#8294a9'],['unknown','Tidak diketahui','#bcc5ca']];
  const accesses = [['Ya','Tersedia','#16834d'],['Tidak','Tidak tersedia','#8797a5'],['unknown','Tidak diketahui','#c2cbd0']];
  if(typeof json_Titik_Kuliner_Jakpus_2==='undefined'||typeof json_Kecamatan_JAKPUS_LN_1==='undefined'||typeof L==='undefined'){
    $('result').textContent='Data atau library peta tidak ditemukan. Pastikan folder proyek lengkap.'; return;
  }
  const boundaries = json_Kecamatan_JAKPUS_LN_1;
  const districts = [...new Set(boundaries.features.map(f=>norm(f.properties.WADMKC)))].sort((a,b)=>a.localeCompare(b,'id'));
  function maximumPrice(h){const n=(String(h||'').replace(/\./g,'').match(/\d+/g)||[]).map(Number);return n.length?Math.max(...n):null;}
  const priceGroup=n=>n===null?'unknown':n<=50000?'low':n<=100000?'mid':'high';
  const ratingGroup=n=>n===null?'unknown':n>=4.8?'48':n>=4.5?'45':'under';
  const tokens=v=>String(v||'').split(',').map(x=>x.trim()).filter(x=>x&&x!=='-');
  const data = json_Titik_Kuliner_Jakpus_2.features.map((f,i)=>{
    const p=f.properties,coords=f.geometry.coordinates;
    const rating=p.Rating!==null&&p.Rating!==''&&Number.isFinite(Number(p.Rating))&&Number(p.Rating)>=0&&Number(p.Rating)<=5?Number(p.Rating):null;
    return {id:String(p.id??i),name:p.Nama||'Tanpa nama',district:norm(p.Kecamatan),category:p.Kategori||'Lainnya',price:p.Harga||'—',maxPrice:maximumPrice(p.Harga),rating,access:['Ya','Tidak'].includes(p['Akses Disabilitas'])?p['Akses Disabilitas']:'unknown',facilities:tokens(p.Fasilitas),services:tokens(p.Layanan),lat:coords[1],lng:coords[0],properties:p};
  });
  districts.forEach(k=>$('district').add(new Option(k,k)));
  cats.forEach(([k])=>$('category').add(new Option(k,k)));
  let filtered=data.slice(),selectedMarker=null,markers=new Map();
  const map=L.map('dash-map',{scrollWheelZoom:false,maxZoom:19,zoomControl:true});
  map.attributionControl.setPrefix('Leaflet');
  map.attributionControl.addAttribution('Batas: Lapak GIS 2024');
  L.control.scale({imperial:false,position:'bottomleft'}).addTo(map);
  const boundariesLayer=L.geoJSON(boundaries,{style:{color:'#708b86',weight:1.5,opacity:.92,dashArray:'4 3'},onEachFeature:(f,layer)=>{
    const label=norm(f.properties.WADMKC);
    layer.bindTooltip(label,{permanent:false,sticky:true,className:'district-label'});
    layer.on('click',()=>toggle('district',label));
  }}).addTo(map);
  const bounds=boundariesLayer.getBounds();
  const markerGroup=L.layerGroup().addTo(map);
  const labels=L.layerGroup().addTo(map);
  // Gunakan pusat bbox sebagai label pendek untuk layer batas garis, bukan centroid poligon.
  boundariesLayer.eachLayer(l=>{
    const name=norm(l.feature.properties.WADMKC);
    L.marker(l.getBounds().getCenter(),{icon:L.divIcon({className:'district-label',html:esc(name),iconSize:[90,18],iconAnchor:[45,9]}),interactive:false,keyboard:false,zIndexOffset:-500}).addTo(labels);
  });
  let tile=null;
  function changeBasemap(){
    if(tile){map.removeLayer(tile);tile=null;}
    const mode=$('basemap').value;
    if(mode==='local'){$('map-notice').textContent='Peta wilayah lokal · tanpa jaringan jalan';return;}
    const service=mode==='road'?'World_Street_Map':'World_Imagery';
    const next=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/'+service+'/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:mode==='road'?'Tiles &copy; Esri, HERE, Garmin, USGS, NGA, EPA, NPS':'Imagery &copy; Esri, Maxar, Earthstar Geographics'});
    tile=next; $('map-notice').textContent='Memuat basemap Esri…';
    let received=false;
    next.on('tileload',()=>{if(tile===next){received=true;$('map-notice').textContent='Basemap Esri · data batas dan titik lokal';}});
    next.on('tileerror',()=>{if(tile===next&&!received)$('map-notice').textContent='Tile Esri tidak tersedia · batas dan titik lokal tetap tampil';});
    next.addTo(map);
  }
  $('basemap').addEventListener('change',changeBasemap);
  function fit(){
    const target=filtered.length?L.latLngBounds(filtered.map(d=>[d.lat,d.lng])):bounds;
    const district=$('district').value;
    if(!district && filtered.length===data.length){map.fitBounds(bounds,{padding:[23,23],animate:false});return;}
    if(district&&!filtered.length){let found=null;boundariesLayer.eachLayer(l=>{if(norm(l.feature.properties.WADMKC)===district)found=l.getBounds()});if(found){map.fitBounds(found,{padding:[30,30],animate:false,maxZoom:15});return;}}
    map.fitBounds(target,{padding:[35,35],maxZoom:15,animate:false});
  }
  $('fit').addEventListener('click',fit);
  function getMode(){return $('theme').value;}
  function groupsForMode(mode){if(mode==='price')return prices;if(mode==='rating')return ratings;if(mode==='access')return accesses;return cats.map(([k,c])=>[k,k,c]);}
  function keyForMode(d,mode){return mode==='price'?priceGroup(d.maxPrice):mode==='rating'?ratingGroup(d.rating):mode==='access'?d.access:d.category;}
  function renderMap(refit){
    const mode=getMode(), group=groupsForMode(mode);
    const color=d=>group.find(x=>x[0]===keyForMode(d,mode))?.[2]||'#8797a5';
    $('map-legend').innerHTML=group.map(([,label,c])=>'<span class="legend-item"><span class="dot" style="--c:'+c+'"></span>'+esc(label)+'</span>').join('')+'<span class="legend-item">┄ Batas kecamatan</span>';
    markerGroup.clearLayers();markers.clear();selectedMarker=null;
    boundariesLayer.eachLayer(l=>l.setStyle({color:$('district').value===norm(l.feature.properties.WADMKC)?'#c84d20':'#708b86',weight:$('district').value===norm(l.feature.properties.WADMKC)?3:1.5}));
    filtered.forEach(d=>{
      const m=L.circleMarker([d.lat,d.lng],{radius:7.8,color:'#fff',weight:2,fillColor:color(d),fillOpacity:1,bubblingMouseEvents:false});
      const p=d.properties;
      m.bindTooltip(esc(d.name),{direction:'top'});
      const access=d.access==='Ya'?'Tersedia':d.access==='Tidak'?'Tidak tersedia':'Tidak diketahui';
      const details=[['Kategori',d.category],['Kecamatan',d.district],['Harga',d.price],['Rating',decimal(d.rating)],['Akses disabilitas',access],['Jam buka',p['Jam Buka']],['Fasilitas',p.Fasilitas],['Layanan',p.Layanan],['Alamat',p.Alamat]];
      m.bindPopup('<div class="popup-name">'+esc(d.name)+'</div><div class="popup-details">'+details.filter(x=>x[1]).map(([k,v])=>'<div><b>'+esc(k)+':</b> '+esc(v)+'</div>').join('')+'</div><p><a target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/dir/?api=1&amp;destination='+d.lat+','+d.lng+'">Buka petunjuk arah ↗</a></p>',{maxWidth:280});
      m.addTo(markerGroup);markers.set(d.id,m);
    });
    $('map-count').textContent=filtered.length+' titik';
    if(refit)fit();
  }
  $('theme').addEventListener('change',()=>renderMap(false));
  function toggle(field,key){
    if(!field)return;
    $(field).value=$(field).value===key?'':key;
    update(true);
  }
  function bars(el,groups,field,maxDenom=null){
    const max=Math.max(1,maxDenom||0,...groups.map(x=>x.n));
    $(el).innerHTML=groups.map(row=>{
      const style='--c:'+row.c+';width:'+(100*row.n/max)+'%';
      const children='<span class="bar-label">'+esc(row.label)+'</span><span class="bar-track"><span class="bar-fill" style="'+style+'"></span></span><span class="bar-num">'+row.n+'</span>';
      if(!field)return '<div class="bar-row" aria-label="'+esc(row.label)+': '+row.n+'">'+children+'</div>';
      return '<button type="button" class="bar-row" data-key="'+esc(row.key)+'" aria-pressed="'+($(field).value===row.key)+'" title="Filter '+esc(row.label)+'">'+children+'</button>';
    }).join('');
    if(field)$(el).querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>toggle(field,b.dataset.key)));
  }
  function grouped(def,fn){return def.map(([key,label,c])=>({key,label,c,n:count(filtered,d=>fn(d)===key)}));}
  function multivalue(key){
    const vals=[...new Set(data.flatMap(d=>d[key]))].sort((a,b)=>a.localeCompare(b,'id'));
    return vals.map(v=>({label:v,c:key==='facilities'?'#537b92':'#8b725e',n:count(filtered,d=>d[key].includes(v))})).sort((a,b)=>b.n-a.n||a.label.localeCompare(b.label,'id'));
  }
  function getCounts(){
    const valid=filtered.filter(d=>d.rating!==null);
    const yes=count(filtered,d=>d.access==='Ya'),represented=new Set(filtered.map(d=>d.district)).size;
    $('k-total').textContent=integer(filtered.length);$('k-total-sub').textContent='dari '+data.length+' titik dalam proyek';
    $('k-district').textContent=integer(represented);$('k-district-sub').textContent='dari '+districts.length+' kecamatan administratif';
    $('k-rating').textContent=valid.length?decimal(valid.reduce((s,d)=>s+d.rating,0)/valid.length):'—';$('k-rating-sub').textContent=valid.length+' lokasi memiliki data rating';
    $('k-access').textContent=filtered.length?pct(yes,filtered.length)+'%':'—';$('k-access-sub').textContent=yes+' dari '+filtered.length+' titik terpilih';
    const rank=districts.map(k=>({key:k,label:k,c:'#638b9b',n:count(filtered,d=>d.district===k)})).sort((a,b)=>b.n-a.n||a.label.localeCompare(b.label,'id'));
    if(rank[0]?.n)rank[0].c='#d95c2a';
    bars('district-chart',rank,'district');
    const catGroups=grouped(cats.map(([k,c])=>[k,k,c]),d=>d.category).sort((a,b)=>b.n-a.n);
    let cumulative=0;
    const stops=catGroups.filter(g=>g.n).map(g=>{const start=cumulative;cumulative+=g.n/filtered.length*100;return g.c+' '+start+'% '+cumulative+'%';});
    $('category-donut').style.background=stops.length?'conic-gradient('+stops.join(',')+')':'#e9ecef';
    $('category-donut').setAttribute('aria-label',catGroups.map(g=>g.label+': '+g.n).join(', '));
    $('donut-total').textContent=filtered.length;
    $('category-chart').innerHTML=catGroups.map(g=>'<button class="legend-button" data-key="'+esc(g.key)+'" aria-pressed="'+($('category').value===g.key)+'"><span class="dot" style="--c:'+g.c+'"></span><span>'+esc(g.label)+'</span><strong>'+g.n+'</strong></button>').join('');
    $('category-chart').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>toggle('category',b.dataset.key)));
    bars('price-chart',grouped(prices,d=>priceGroup(d.maxPrice)),'price');
    bars('rating-chart',grouped(ratings,d=>ratingGroup(d.rating)),'rating');
    const high=count(filtered,d=>d.rating!==null&&d.rating>=4.8);
    $('rating-note').textContent=high+' tempat dengan rating minimal 4,8.';
    const ag=grouped(accesses,d=>d.access);
    bars('access-chart',ag,'access');
    $('access-split').innerHTML=ag.map(g=>'<span style="background:'+g.c+';width:'+(filtered.length?g.n/filtered.length*100:0)+'%"></span>').join('');
    bars('facility-chart',multivalue('facilities'),null);
    bars('service-chart',multivalue('services'),null);
    const max=rank[0]?.n||0,top=rank.filter(g=>g.n===max&&max>0).map(g=>g.label);
    const maxCat=catGroups[0]?.n||0,topCat=catGroups.filter(g=>g.n===maxCat&&maxCat>0).map(g=>g.label);
    $('insight').textContent=filtered.length?('Terdapat '+filtered.length+' titik dalam pilihan ini. '+top.join(', ')+' memiliki jumlah titik terbanyak ('+max+'); '+topCat.join(', ')+' menjadi kategori terbanyak ('+maxCat+'). Sebanyak '+pct(yes,filtered.length)+'% tercatat memiliki akses disabilitas ('+yes+' titik).'):'Tidak ada titik yang cocok. Ubah atau reset filter untuk menjelajahi data lainnya.';
  }
  function renderTable(){
    const sort=$('sort').value;
    const sorted=filtered.slice().sort((a,b)=>sort==='rating'?(b.rating??-1)-(a.rating??-1)||a.name.localeCompare(b.name,'id'):sort==='price'?(a.maxPrice??Infinity)-(b.maxPrice??Infinity)||a.name.localeCompare(b.name,'id'):sort==='district'?a.district.localeCompare(b.district,'id')||a.name.localeCompare(b.name,'id'):a.name.localeCompare(b.name,'id'));
    $('table-desc').textContent=filtered.length+' lokasi sesuai filter';
    $('table-foot').textContent='Menampilkan '+filtered.length+' dari '+data.length+' lokasi.';
    $('rows').innerHTML=sorted.length?sorted.map(d=>'<tr><td><button class="place-name" data-id="'+esc(d.id)+'">'+esc(d.name)+'</button></td><td>'+esc(d.district)+'</td><td><span class="legend-item"><span class="dot" style="--c:'+(cats.find(x=>x[0]===d.category)?.[1]||'#8797a5')+'"></span>'+esc(d.category)+'</span></td><td>'+esc(d.price)+'</td><td class="rating">'+(d.rating===null?'—':'★ '+decimal(d.rating))+'</td><td><span class="access '+(d.access==='Ya'?'yes':'')+'">'+esc(d.access==='unknown'?'Tidak diketahui':d.access)+'</span></td></tr>').join(''):'<tr><td colspan="6" class="empty">Tidak ada lokasi yang cocok dengan filter.</td></tr>';
    $('rows').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{
      const d=filtered.find(x=>x.id===b.dataset.id),m=markers.get(b.dataset.id);
      if(d&&m){if(selectedMarker)selectedMarker.setRadius(7.8); selectedMarker=m;m.setRadius(10); $('map-title').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});map.setView([d.lat,d.lng],16,{animate:false});m.openPopup();}
    }));
  }
  $('sort').addEventListener('change',renderTable);
  function update(refit){
    const q=$('search').value.trim().toLowerCase(),di=$('district').value,ca=$('category').value,pr=$('price').value,ra=$('rating').value,ac=$('access').value;
    filtered=data.filter(d=>(!q||d.name.toLowerCase().includes(q))&&(!di||d.district===di)&&(!ca||d.category===ca)&&(!pr||priceGroup(d.maxPrice)===pr)&&(!ra||ratingGroup(d.rating)===ra)&&(!ac||d.access===ac));
    const active=elements.filter(k=>$(k).value.trim()).length;
    $('result').textContent=filtered.length+' dari '+data.length+' lokasi ditampilkan';
    $('active-filters').textContent=active?active+' filter aktif':'Semua data';
    $('export').disabled=$('export-table').disabled=!filtered.length;
    getCounts();renderMap(refit);renderTable();
  }
  elements.forEach(id=>$(id).addEventListener(id==='search'?'input':'change',()=>update(true)));
  $('reset').addEventListener('click',()=>{elements.forEach(k=>$(k).value='');update(true);});
  function csv(){
    if(!filtered.length)return;
    const cols=['Nama','Kategori','Kecamatan','Alamat','Harga','Rating','Jam Buka','Akses Disabilitas','Fasilitas','Layanan','Deskripsi','latitude','longitude'];
    const quote=v=>{let s=String(v??'');if(typeof v==='string'&&/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
    const rows=filtered.map(d=>cols.map(k=>quote(k==='latitude'?d.lat:k==='longitude'?d.lng:d.properties[k])).join(','));
    const blob=new Blob(['\ufeff'+cols.map(quote).join(',')+'\r\n'+rows.join('\r\n')],{type:'text/csv;charset=utf-8;'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='kuliner-jakpus-terfilter.csv';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
  }
  $('export').addEventListener('click',csv); $('export-table').addEventListener('click',csv);
  update(true);
  if('ResizeObserver' in window)new ResizeObserver(()=>map.invalidateSize({pan:false})).observe($('dash-map'));
})();
