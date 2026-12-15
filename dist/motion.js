(() => {
  const $=selector=>document.querySelector(selector);
  const root=document.documentElement, header=$('.site-header'), mast=$('.mast');
  const field=$('.composition'), silk=$('.silk');
  const band=$('.ribbon'), track=$('.ribbon-track'), run=$('.ribbon-run');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const dismiss=()=>root.classList.remove('unfold');
  setTimeout(dismiss,1650);
  for(const type of ['wheel','pointerdown','keydown']) window.addEventListener(type,dismiss,{once:true,passive:true});
  // A few flecks sit on a different plane from the moving contours.
  let seed=4362;
  function random(){seed=seed*16807%2147483647;return seed/2147483647}
  const tones=['#fd7651','#ffad32','#ed5a91','#ac76ef'];
  const particles=[];
  for(let k=0;k<95;k++){
    let x=random()*860, y=random()*710;
    let inside=Math.hypot((x-415)/375,(y-375)/305);
    if(inside<.85|| (y<150 && x<105))continue;
    const shade=tones[Math.floor(random()*4)];
    const r=.55+random()**4*2.2;
    particles.push('<circle cx="'+Math.round(x)+'" cy="'+Math.round(y)+'" r="'+r.toFixed(1)+'" fill="'+shade+'" opacity="'+(.22+random()*.68).toFixed(2)+'"/>');
  }
  for(const [x,y,r,c] of [[113,220,12,1],[744,394,14,0],[767,377,6,2],[58,376,5,2],[427,66,8,3],[86,643,7,3]]){
    particles.push('<path transform="translate('+x+' '+y+') scale('+r+')" d="M0 -1.2Q.08 -.08 1 0 Q.08 .08 0 1.2 Q-.08 .08 -1 0 Q-.08 -.08 0 -1.2" fill="'+tones[c]+'"/>');
  }
  $('.motes').innerHTML=particles.join('');
  // Only the original strip is in the tab order. Duplicates keep the edges seamless.
  for(let i=0;i<2;i++){
    const copy=run.cloneNode(true);
    copy.setAttribute('aria-hidden','true');
    for(const link of copy.querySelectorAll('a')){
      link.tabIndex=-1;
      link.addEventListener('click',()=>{if($(link.hash).hidden) selectCategory('all')});
    }
    track.append(copy);
  }
  let over=false,focused=false;
  band.addEventListener('pointerenter',()=>over=true);
  band.addEventListener('pointerleave',()=>over=false);
  band.addEventListener('focusin',e=>focused=e.target.matches(':focus-visible'));
  band.addEventListener('focusout',()=>focused=false);

  const trail=$('.pollen'), ctx=trail.getContext('2d'), spectrum=$('.spectrum');
  let spots=[],prevX=-100,prevY=0;
  let px=0,py=0,x=0,y=0,glide=0,clock=0,old=0,handle=0;
  let isHome=true,inBand=false,bandWidth=run.offsetWidth;
  const set=(node,key,value,unit='')=>node.style.setProperty('--'+key,value.toFixed(3)+unit);
  // Open pen paths. The two stems have independent tangents and share a
  // shallow slant. Their cross-strokes and hairlines continue past the grid.
  const svgNS='http://www.w3.org/2000/svg';
  const defs=silk.querySelector('defs');
  const palette={
    stemL:[142,-147,360,365,[[.06,'#ffb144',0],[.25,'#ffae2c',.21],[.61,'#ff9020'],[.81,'#ff5d27'],[.97,'#ff4b49']]],
    legL:[94,0,1220,0,[[0,'#ff4b49'],[.29,'#ff4a68'],[.49,'#fd609d',.86],[.71,'#bf74f6',.53],[1,'#81acfa',0]]],
    stemJ:[0,-180,0,634,[[0,'#ff996b',0],[.21,'#ff785f',.13],[.39,'#ff4c79'],[.58,'#eb419f'],[.84,'#b455ef'],[1,'#896bf6']]],
    hook:[0,655,0,481,[[0,'#896bf6'],[.38,'#777dff',.92],[.71,'#5caafa',.48],[1,'#62c7ff',0]]],
    bar:[412,43,1050,78,[[0,'#ffaa50',0],[.22,'#ff7c31',.86],[.42,'#ff5254'],[.64,'#ff5b76',.59],[1,'#ff8694',0]]],
    echo:[210,510,216,1190,[[0,'#ff8c56',0],[.23,'#fa6096',.43],[.55,'#ab84f5',.27],[.88,'#6ab8ff',.15],[1,'#7daeff',0]]]
  };
  const segments={};
  for(const [id,[x1,y1,x2,y2,stops]] of Object.entries(palette)){
    const grad=document.createElementNS(svgNS,'linearGradient');
    const sid='ink-'+id;
    for(const [key,value] of Object.entries({id:sid,x1,y1,x2,y2,gradientUnits:'userSpaceOnUse'}))grad.setAttribute(key,value);
    for(const [offset,color,alpha=1] of stops){
      const stop=document.createElementNS(svgNS,'stop');
      stop.setAttribute('offset',offset);
      stop.setAttribute('stop-color',color);
      stop.setAttribute('stop-opacity',alpha);
      grad.append(stop);
    }
    defs.append(grad);
    const group=document.createElementNS(svgNS,'g');
    group.setAttribute('stroke','url(#'+sid+')');
    silk.append(group);
    segments[id]=group;
  }
  const narrow=matchMedia('(max-width:740px)');
  let strokes=[],lastPaint=-1;
  function buildMonogram(){
    strokes=[];
    const head=defs.querySelector('#ink-stemL');
    head.setAttribute('y1',narrow.matches?'-38':'-147');
    head.setAttribute('x2',narrow.matches?'265':'360');
    head.setAttribute('y2',narrow.matches?'426':'365');
    for(const group of Object.values(segments))group.replaceChildren();
    const count=narrow.matches?16:22;
    for(let i=-3;i<=count+3;i++){
      const u=i/count-.5, distance=Math.abs(u)*2;
      const outer=distance>1;
      const row={u};
      for(const [key,group] of Object.entries(segments)){
        if(key==='echo' && i%2!==0)continue;
        const path=document.createElementNS(svgNS,'path');
        const alpha=outer? .38-(distance-1)*.83 : .84-.44*distance**3;
        const width=outer||key==='echo'? .95 : (i%5===0?2.4:1.98);
        path.setAttribute('opacity',alpha.toFixed(2));
        path.setAttribute('stroke-width',width*(narrow.matches?1.5:1));
        group.append(path);
        row[key]=path;
      }
      strokes.push(row);
    }
  }
  buildMonogram();
  function drawContours(t,x,y){
    const a=Math.sin(t*.74), b=Math.cos(t*.66), c=Math.sin(t*.8+1);
    const dx=38*x+11*a, dy=32*y+8*b;
    const k=20*x+16*c, v=28*y+12*a;
    for(const row of strokes){
      const u=row.u;
      const swell=Math.sin(u*2.6+t*.7);
      const p=dx+swell*(6+8*x), q=dy+Math.cos(u*3+t*.85)*6;
      const topX=293+106*u+p, topY=145+q;
      const heelX=106+71*u+dx*.68+9*b, heelY=436-19*u+q*.66;
      const lowX=317-53*u+p, lowY=655+88*u+q*.84;
      // A light wind moves each group of filaments by a different amount.
      const tangentX=105+9*u+k, tangentY=-283-30*u;
      row.stemL.setAttribute('d',
        'M-932 '+(-55+268*u+v)+' C'+(14+101*u)+' '+(-220+73*u+v)+' '+(topX+tangentX)+' '+(topY+tangentY)+' '+topX+' '+topY+
        ' S'+(206+82*u+p*.62)+' '+(375+v-14*u)+' '+heelX+' '+heelY);
      row.legL.setAttribute('d',
        'M'+heelX+' '+heelY+' C'+(378-49*u+dx)+' '+(334+42*u+q+v)+' '+(598+dx)+' '+(734+223*u-v*1.4)+' 1304 '+(208+572*u+q));
      const sx=633+103*u+p*.82, sy=198+q;
      row.stemJ.setAttribute('d',
        'M'+(953+300*u)+' -365 C'+(776+165*u+k)+' -184 '+(sx+83-47*u+k)+' '+(sy-239)+' '+sx+' '+sy+
        ' S'+(lowX+205+108*u+k)+' '+(lowY-47-23*u)+' '+lowX+' '+lowY);
      row.hook.setAttribute('d',
        'M'+lowX+' '+lowY+' c'+(-205-108*u-k)+' '+(47+23*u)+' '+(-237-48*u-k)+' '+(-28+v*.37)+' '+(-173+28*u-k)+' '+(-247-72*u));
      row.bar.setAttribute('d',
        'M'+(219+p)+' '+(80+192*u+v)+' C'+(517+p)+' '+(265+51*u+q+v)+' '+(704+p)+' '+(-96+69*u+q)+' 1288 '+(94+477*u-v));
      if(row.echo)row.echo.setAttribute('d',
        'M'+(1057+u*187)+' '+(346+u*136)+' C'+(815+165*u)+' '+(787+q+180*u)+' '+(198+dx)+' '+(589-228*u+v)+' '+(54+105*u)+' '+(833+218*u+dy)+
        ' S-516 '+(1190-u*460)+' -1370 '+(836+108*u));
    }
  }
  narrow.addEventListener('change',()=>{buildMonogram();drawContours(clock,x,y)});

  function resize(){
    const dpr=Math.min(devicePixelRatio,1.5);
    trail.width=Math.ceil(innerWidth*dpr);
    trail.height=Math.ceil(innerHeight*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    bandWidth=run.offsetWidth;
    drawContours(clock,x,y);
  }
  resize();
  new ResizeObserver(resize).observe(run);
  window.addEventListener('resize',resize);
  function cursor(e){
    if(reduced.matches)return;
    px=e.clientX/innerWidth*2-1;
    py=e.clientY/innerHeight*2-1;
    if(e.pointerType!=='touch' && Math.hypot(e.clientX-prevX,e.clientY-prevY)>9){
      prevX=e.clientX;prevY=e.clientY;
      set(spectrum,'mx',prevX,'px');
      set(spectrum,'my',prevY,'px');
      spots.push({x:prevX,y:prevY,r:1.6+Math.random()*3.3,drift:Math.random()-.5,star:Math.random()<.24,start:performance.now(),shade:tones[Math.floor(Math.random()*4)]});
      if(spots.length>29)spots.shift();
    }
    requestTick();
  }
  window.addEventListener('pointermove',cursor,{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{px=py=0});
  function paint(now){
    ctx.clearRect(0,0,innerWidth,innerHeight);
    spots=spots.filter(p=>now-p.start<550);
    for(const p of spots){
      const u=Math.max(0,(now-p.start)/550);
      let r=(1-u)*p.r;
      ctx.save();
      ctx.translate(p.x+p.drift*u*23,p.y-30*u);
      ctx.globalAlpha=(1-u)*.86;
      ctx.fillStyle=p.shade;
      ctx.beginPath();
      if(p.star){
        ctx.rotate(u*1.4);
        r*=1.65;
        ctx.moveTo(0,-r);
        for(let k=0;k<4;k++){ctx.quadraticCurveTo(.12*r,-.12*r,r,0);ctx.rotate(Math.PI/2)}
      }else ctx.arc(0,0,r*.61,0,Math.PI*2);
      ctx.fill();
      ctx.restore();
    }
  }
  function requestTick(){
    if(!handle&&!document.hidden&&!reduced.matches) handle=requestAnimationFrame(tick);
  }
  function tick(now){
    handle=0;
    if(reduced.matches)return;
    const dt=Math.min(50,now-old);old=now;
    const adjust=1-Math.exp(-dt/84);
    x+=(px-x)*adjust;y+=(py-y)*adjust;
    if(isHome){
      clock+=dt*.001;
      const t=clock, c=Math.cos(t*1.23), s=Math.sin(t*1.23);
      // Draw at most 30 fps at rest. Pointer response uses the full frame rate.
      if(now-lastPaint>=32 || Math.abs(x-px)+Math.abs(y-py)>.006){
        drawContours(t,x,y);
        lastPaint=now;
      }
      set(field,'glow-x',x*104,'px');
      set(field,'glow-y',y*86,'px');
      set(field,'sx',-x*26+7*c,'px');
      set(field,'sy',-y*29+s*9,'px');
      set(mast,'star-turn',x*35,'deg');
      set(mast,'shine',50-x*50,'%');
    }
    if(inBand&&bandWidth&&!focused){
      if(!over) glide=(glide+dt*.023)%bandWidth;
      track.style.transform='translate3d('+(-glide)+'px,0,0)';
      set(track,'swirl',glide*.5+x*44,'deg');
    }
    if(spots.length)paint(now);
    if(isHome||spots.length||(inBand&&!focused&&!over))requestTick();
  }
  const watch=new IntersectionObserver(entries=>{
    entries.forEach(item=>{
      if(item.target===mast)isHome=item.isIntersecting;
      else inBand=item.isIntersecting;
    });
    requestTick();
  });
  watch.observe(mast);watch.observe(band);
  for(const ev of ['pointerleave','focusout'])band.addEventListener(ev,requestTick);
  document.addEventListener('visibilitychange',requestTick);
  function allowMotion(){
    if(reduced.matches){
      dismiss();
      ctx.clearRect(0,0,innerWidth,innerHeight);
      spots=[];
      for(const el of [mast,field,track])el.removeAttribute('style');
      clock=x=y=px=py=0;
      drawContours(0,0,0);
    }else requestTick();
  }
  reduced.addEventListener('change',allowMotion);
  allowMotion();
  const pages=[...header.querySelectorAll('nav a[href^="#"]')];
  const targets=['top','work','approach','impact','report','contact'].map(id=>document.getElementById(id));
  function highlight(){
    spectrum.style.opacity=Math.min(1,scrollY/innerHeight).toFixed(2);
    header.classList.toggle('down',scrollY>18);
    let active='top';
    for(const node of targets) if(!node.hidden&&node.getBoundingClientRect().top<innerHeight*.32) active=node.id;
    if(active==='report') active='work';
    pages.forEach(a=>{
      if(a.hash==='#'+active) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll',highlight,{passive:true});
  window.addEventListener('load',highlight);
  highlight();
})();
const impactObserver=new IntersectionObserver(entries=>{
  if(entries[0].isIntersecting){
    entries[0].target.classList.add('ready');
    impactObserver.disconnect();
  }
},{threshold:.12});
impactObserver.observe(document.querySelector('#impact'));
