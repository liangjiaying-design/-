const homeQuery = new URLSearchParams(location.search);

function action(label, className, handler) {
  const button = element('button', className, label);
  button.type = 'button';
  button.addEventListener('click', handler);
  return button;
}

function resultBadge(metric) {
  const badge = element('span', 'result-badge');
  badge.append(element('strong', '', metric.value), element('span', '', metric.label));
  return badge;
}

function projectLink(project, label, className, source = projectIndex.get(project.id).section) {
  const link = element('a', className, label);
  link.href = projectUrl(project, source);
  link.target = '_blank';
  link.rel = 'noopener';
  link.setAttribute('aria-description', '在新标签页打开');
  return link;
}

// Show the full project dates on the case pages and keep the cover free of year ranges.
function cardTag(project) {
  return project.tag.replace(/^2025–2026 · /, '');
}

function card(project, inDeck = false, source) {
  const button = projectLink(project, '', inDeck ? 'project deck-card' : 'project', source);
  button.dataset.project = project.id;
  const cover = project.images[project.coverIndex ?? 0];
  const artwork = element('span', cover.w / cover.h < 1.13 ? 'artwork framed' : 'artwork');
  const thumbnail = picture(cover, { alt: '' });
  if (source === 'featured' && cover.w > cover.h) {
    artwork.classList.add('landscape');
    artwork.style.setProperty('--cover-art', 'url("' + thumbnail.src + '")');
  } else if (!inDeck && artwork.classList.contains('framed')) {
    thumbnail.addEventListener('load',()=>artwork.style.setProperty('--cover-art','url("'+thumbnail.src+'")'),{once:true});
  }
  artwork.append(thumbnail);
  const text = element('span', 'project-copy');
  text.append(element('span', 'project-title', project.title), element('span', 'project-meta', inDeck ? cardTag(project).split(' · ')[0] : cardTag(project)));
  if (project.metrics) text.append(resultBadge(project.metrics[0]));
  button.append(artwork, text);
  return button;
}

function railControls(id, previous, next) {
  const bar = element('div', 'rail-bar');
  const count = element('span', 'rail-count');
  const controls = element('div', 'rail-buttons');
  const buttons = [previous, next].map(label => {
    const button = element('button', '', label);
    button.type = 'button';
    button.setAttribute('aria-controls', id);
    return button;
  });
  controls.append(...buttons);
  bar.append(count, controls);
  return { bar, count, buttons };
}

function connectRail(rail, buttons, count, unit, { single = false, active } = {}) {
  const cards = [...rail.children];
  let dragOrigin, preventClickUntil = 0;
  rail.addEventListener('dragstart',event=>event.preventDefault());
  rail.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse' && event.button===0) dragOrigin={x:event.clientX,offset:rail.scrollLeft};
  });
  rail.addEventListener('pointermove',event=>{
    if(!dragOrigin || !event.buttons) return;
    const dx=event.clientX-dragOrigin.x;
    if(Math.abs(dx)<7 && !rail.hasPointerCapture(event.pointerId))return;
    rail.setPointerCapture(event.pointerId);
    rail.classList.add('dragging');
    rail.scrollLeft=dragOrigin.offset-dx;
  });
  function finishDrag(event){
    if(!dragOrigin)return;
    dragOrigin=null;
    if(!rail.classList.contains('dragging'))return;
    preventClickUntil=performance.now()+250;
    if(rail.hasPointerCapture(event.pointerId))rail.releasePointerCapture(event.pointerId);
    rail.classList.remove('dragging');
    update();
    move(0);
  }
  for(const type of ['pointerup','pointercancel','pointerleave'])rail.addEventListener(type,finishDrag);
  rail.addEventListener('click',event=>{if(performance.now()<preventClickUntil)event.preventDefault();},true);
  let current = -1;
  function update() {
    const start = rail.scrollLeft;
    const width = rail.clientWidth;
    if (!width) return;
    const end = rail.scrollWidth - width;
    const stride = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : width;
    const first = Math.min(cards.length - 1, Math.floor((start + 5) / (stride || 1)));
    const last = Math.min(cards.length, Math.floor((start + width - 1) / (stride || 1)) + 1);
    const index = Math.min(cards.length - 1, Math.round(start / (stride || 1)));
    const range = first + 1 === last ? last : (first + 1) + '–' + last;
    count.textContent = (active ? index + 1 : range) + ' / ' + cards.length + ' ' + unit;
    buttons[0].disabled = start <= 3;
    buttons[1].disabled = start >= end - 3;
    if (active) active(index);
    current = index;
  }
  function move(direction) {
    if (cards.length < 2) return;
    const stride = cards[1].offsetLeft - cards[0].offsetLeft;
    const step = single ? 1 : Math.max(1, Math.floor(rail.clientWidth / stride));
    rail.scrollTo({ left: Math.max(0, current + step * direction) * stride });
  }
  const previous = () => move(-1);
  const next = () => move(1);
  function onKey(event) {
    if (event.target === rail && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault();
      move(event.key === 'ArrowRight' ? 1 : -1);
    }
  }
  buttons[0].addEventListener('click', previous);
  buttons[1].addEventListener('click', next);
  rail.addEventListener('keydown', onKey);
  rail.addEventListener('scroll', update, { passive: true });
  const observer = new ResizeObserver(update);
  observer.observe(rail);
  update();
  return () => {
    observer.disconnect();
    rail.removeEventListener('scroll', update);
    rail.removeEventListener('keydown', onKey);
    buttons[0].removeEventListener('click', previous);
    buttons[1].removeEventListener('click', next);
  };
}

function showDeck(chapter, section) {
  const area = element('div', 'deck-layout');
  const focus = element('div', 'deck-focus');
  const panel = element('div', 'deck-panel');
  const rail = element('div', 'deck-rail');
  rail.id = chapter.id + '-rail';
  rail.tabIndex = 0;
  rail.setAttribute('aria-label', chapter.title + '作品卡，横向滚动');
  const cards = chapter.items.map(project => card(project, true));
  rail.append(...cards);
  const nav = railControls(rail.id, '上一张', '下一张');
  panel.append(nav.bar, rail);
  area.append(focus, panel);
  section.append(area);
  let shown=-1;
  function preview(index){
      if(shown===index)return;
      shown=index;
      nav.count.textContent=(index+1)+' / '+cards.length+' 个项目';
      const project = chapter.items[index];
      cards.forEach((item, i) => {
        if (i === index) item.setAttribute('aria-current', 'true');
        else item.removeAttribute('aria-current');
      });
      focus.replaceChildren(element('p', 'eyebrow', cardTag(project)), element('h3', '', project.title), element('p', 'deck-summary', project.desc));
      if (project.metrics) focus.append(resultBadge(project.metrics[0]));
      if (project.plan) focus.append(planList(project.plan));
      focus.append(projectLink(project, '查看完整项目', 'secondary'));
  }
  rail.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse'||event.buttons)return;
    const tile=event.target.closest('.deck-card');
    const index=cards.indexOf(tile);
    if(index>=0)preview(index);
  });
  cards.forEach((tile,i)=>tile.addEventListener('focus',()=>preview(i)));
  connectRail(rail,nav.buttons,nav.count,'个项目',{single:true,active:preview});
}

function leadCard(project) {
  const button = card(project);
  button.classList.add('showcase-lead');
  button.querySelector('.project-copy').append(element('span', 'project-summary', project.desc));
  return button;
}

const report = document.querySelector('#report');
for (const [id] of portfolioSections) {
  const chapter = portfolio.report.find(item => item.id === id);
  if (!chapter) {
    report.append(document.getElementById(id));
    continue;
  }
  const section = element('section', chapter.deck ? 'chapter deck-section wrap' : 'chapter wrap');
  section.id = chapter.id;
  const heading = element('header', 'section-lead');
  const title = element('div');
  const label = element('h2', '', chapter.title);
  label.id = chapter.id + '-title';
  section.setAttribute('aria-labelledby', label.id);
  title.append(element('p', 'eyebrow', chapter.en), label);
  heading.append(title, element('p', '', chapter.intro));
  section.append(heading);
  report.append(section);
  if (chapter.deck) {
    showDeck(chapter, section);
  } else {
    const [lead, ...others] = chapter.items;
    const grid = element('div', 'project-grid case-showcase');
    grid.append(leadCard(lead), ...others.map(project => card(project)));
    section.append(grid);
  }
}

const projectLookup = new Map(portfolio.report.flatMap(chapter => chapter.items).map(project => [project.id,project]));

function showImpact() {
  const region = ['guizhou','guangzhou-games','sichuan','nadam'].map(id => projectLookup.get(id));
  const compare = element('div', 'impact-compare');
  const chart = element('div', 'impact-chart');
  chart.append(element('h3', '', '区域活动业绩同比'));
  for (const project of region) {
    const metric = project.metrics[0];
    const row = projectLink(project, '', 'impact-row', 'impact');
    const track = element('span', 'impact-track');
    track.setAttribute('aria-hidden', 'true');
    const bar = element('span');
    bar.style.width = (parseFloat(metric.value) / 50 * 100) + '%';
    track.append(bar);
    row.append(element('span', '', project.title), track, element('strong', '', metric.value));
    chart.append(row);
  }
  const lead = region[0];
  const feature = projectLink(lead, '', 'impact-lead', 'impact');
  const featureCopy = element('span', 'impact-lead-copy');
  featureCopy.append(resultBadge(lead.metrics[0]), element('strong', '', lead.title), element('span', '', lead.desc));
  feature.append(picture(lead.images[0], { alt:'' }), featureCopy);
  compare.append(chart, feature);

  const signals = element('div', 'impact-signals');
  for (const id of ['kids','seed']) {
    const project = projectLookup.get(id);
    const button = projectLink(project, '', 'impact-signal', 'impact');
    button.append(resultBadge(project.metrics[0]), element('strong', '', project.title));
    signals.append(button);
  }

  const social = element('div', 'impact-social');
  social.append(element('h3', '', '小红书互动'));
  const entries = element('div', 'social-entries');
  for (const id of ['ruby','honor','monmon']) {
    const project = projectLookup.get(id);
    const button = projectLink(project, '', 'social-entry', 'impact');
    const numbers = project.metrics.map(metric => metric.value + ' ' + metric.label.replace('小红书','')).join(' · ');
    button.append(element('strong','',project.title),element('span','',numbers));
    entries.append(button);
  }
  social.append(entries);
  document.querySelector('.impact-content').append(compare, signals, social);
}
showImpact();

const categories = [['featured','精选项目'], ...portfolioSections.map(([id, title]) => [id, title])];
const filters = document.querySelector('.category-filters');
const status = document.querySelector('#filter-status');
function selectCategory(id) {
  for (const [category] of categories) document.getElementById(category).hidden = id !== 'all' && category !== id;
  document.querySelector('#impact').hidden = id !== 'all';
  for (const button of filters.children) button.setAttribute('aria-pressed', String(button.dataset.filter === id));
  if(id!=='all' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.getElementById(id).animate([{opacity:.1,translate:'0 15px'},{opacity:1,translate:'none'}],{duration:420,easing:'cubic-bezier(.22,.8,.2,1)'});
  }
  status.textContent = id === 'all' ? '显示全部作品' : '显示' + categories.find(([key]) => key === id)[1];
}
for (const [id, label] of [['all','全部'],...categories]) {
  const button = action(label, 'filter', () => {
    selectCategory(id);
    if(id!=='all' && id!=='featured') document.getElementById(id).scrollIntoView({block:'start'});
  });
  button.dataset.filter = id;
  button.setAttribute('aria-pressed', String(id === 'all'));
  filters.append(button);
}
for (const link of document.querySelectorAll('a[href^="#"]')) {
  link.addEventListener('click', () => {
    if (document.querySelector(link.hash)?.hidden) selectCategory('all');
  });
}
window.addEventListener('hashchange', () => {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.hidden) {
    selectCategory('all');
    target.scrollIntoView();
  }
});
function showProjectFan(projects, container, section, label, actionLabel) {
  const stage = element('div','fan-stage');
  stage.id=container.id+'-stage';
  stage.setAttribute('role','group');
  stage.setAttribute('aria-label',label+'，移动指针或左右滑动切换');
  const selected=element('div','fan-selected');
  const nav=railControls(stage.id,'上一张','下一张');
  const small=matchMedia('(max-width:740px)');
  const count=projects.length;
  const spread=section==='openings';
  const half=Math.floor(count/2);
  let shift=half;
  const slot=i=>(i+shift)%count;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let timer, visible=false, hovering=false, touching=false;
  function schedule(){
    clearTimeout(timer);
    if(!visible || hovering || touching || document.hidden || reduced.matches ||
       container.querySelector(':focus-visible') || count<2)return;
    timer=setTimeout(()=>{
      if(!small.matches) slide();
      activate(current+1);
    },3500);
  }
  function place(tile,i){
    const position=slot(i);
    if(spread){
      tile.style.setProperty('--at',(17+66*position/(count-1))+'%');
      return;
    }
    tile.style.order=position;
    const pos=2*position/(count-1)-1;
    tile.style.setProperty('--yaw',(-pos*31)+'deg');
    tile.style.setProperty('--ratio',(1+pos*pos*.28).toFixed(3));
    tile.style.setProperty('--breadth',(1+pos*pos*.14).toFixed(3));
  }
  function slide(){
    const previous=cards.map(card=>card.offsetLeft);
    shift=(shift+count-1)%count;
    cards.forEach(place);
    const delta=cards.map((card,i)=>previous[i]-card.offsetLeft);
    cards.forEach((card,i)=>{
      const wrap=slot(i)===count-1;
      card.animate([
        {translate:(wrap ? card.offsetWidth*.25 : delta[i])+'px',opacity:wrap?0:1},
        {translate:'0px',opacity:1}
      ],{duration:600,easing:'cubic-bezier(.22,.75,.25,1)'});
    });
  }
  let current=-1, drag, skipClick=0, lastWheel=0;
  const cards=projects.map((project,i)=>{
    const tile=card(project,true,section);
    tile.classList.add('fan-card');
    tile.dataset.index=i;
    place(tile,i);
    tile.addEventListener('click',event=>{
      if(performance.now()<skipClick) event.preventDefault();
      else if(small.matches && i!==current) {event.preventDefault();activate(i)}
    });
    tile.addEventListener('focus',()=>{if(!small.matches)activate(i)});
    return tile;
  });
  function activate(n, force=false){
    const next=(n+count)%count;
    if(current===next && !force)return;
    current=next;
    schedule();
    const project=projects[current];
    cards.forEach((card,i)=>{
      const mobile=small.matches;
      // Hover changes the selection without rearranging the posters.
      const offset=spread&&!mobile ? slot(i)-slot(next) : (i-next+count+half)%count-half;
      const angle=Math.max(-half,Math.min(half,offset));
      card.dataset.slot=offset;
      card.setAttribute('aria-current',String(i===next));
      card.setAttribute('aria-label',(mobile&&offset?'切换到':'打开')+projects[i].title);
      card.tabIndex=mobile&&offset?-1:0;
      card.toggleAttribute('inert',mobile&&Math.abs(offset)>1);
      card.style.zIndex=10-Math.abs(offset);
      card.style.setProperty('--delta',angle);
      card.style.setProperty('--turn',offset*-19+'deg');
      card.style.setProperty('--distance',Math.abs(angle));
      card.style.setProperty('--dx',Math.sign(i-current));
    });
    nav.count.textContent=(next+1)+' / '+count+' 个项目';
    selected.replaceChildren(
      element('p','eyebrow',project.tag),element('h3','',project.title),
      element('p','fan-description',project.desc),
      projectLink(project,actionLabel(project),'secondary',section)
    );
  }
  stage.addEventListener('pointermove',event=>{
    if(drag){
      const distance=event.clientX-drag.x;
      if(Math.abs(distance)>9){
        stage.setPointerCapture(event.pointerId);
        stage.style.setProperty('--pull',Math.max(-55,Math.min(55,distance*.32))+'px');
        drag.moved=true;
      }
      return;
    }
    if(event.pointerType!=='mouse'||small.matches||event.buttons)return;
    const rect=stage.getBoundingClientRect();
    // Keep the hit regions steady as the cards tip in response to the pointer.
    const relative=(event.clientX-rect.left)/rect.width;
    const index=Math.min(count-1,Math.max(0,Math.floor(relative*count)));
    const tile=event.target.closest('.fan-card');
    activate(tile ? Number(tile.dataset.index) : (index+count-shift)%count);
    stage.style.setProperty('--sweep',((.5-relative)*30).toFixed(2)+'px');
    stage.style.setProperty('--pitch',((.5-(event.clientY-rect.top)/rect.height)*14).toFixed(2)+'deg');
  });
  stage.addEventListener('dragstart',event=>event.preventDefault());
  stage.addEventListener('pointerdown',event=>{
    if(event.button===0) drag={x:event.clientX,moved:false};
  });
  function release(){
    drag=null;
    stage.style.removeProperty('--pull');
  }
  stage.addEventListener('pointercancel',release);
  stage.addEventListener('pointerleave',event=>{
    if(!stage.hasPointerCapture(event.pointerId))release();
    stage.style.removeProperty('--pitch');
    stage.style.removeProperty('--sweep');
  });
  stage.addEventListener('pointerup',event=>{
    if(!drag)return;
    const distance=event.clientX-drag.x;
    if(drag.moved)skipClick=performance.now()+300;
    if(Math.abs(distance)>32)activate(current+(distance<0?1:-1));
    release();
  });
  nav.buttons.forEach((btn,i)=>btn.addEventListener('click',()=>activate(current+(i?1:-1))));
  stage.addEventListener('keydown',event=>{
    const shift={ArrowLeft:-1,ArrowRight:1}[event.key];
    if(!shift)return;
    event.preventDefault();activate(current+shift);
    cards[current].focus({preventScroll:true});
  });
  stage.addEventListener('wheel',event=>{
    if(Math.abs(event.deltaX)<=Math.abs(event.deltaY))return;
    event.preventDefault();
    const now=performance.now();
    if(now-lastWheel>300 && Math.abs(event.deltaX)>8){
      activate(current+(event.deltaX>0?1:-1)); lastWheel=now;
    }
  },{passive:false});
  stage.append(...cards);
  container.append(stage,nav.bar,selected);
  container.addEventListener('pointerenter',e=>{
    if(e.pointerType==='mouse'){hovering=true;schedule()}
  });
  container.addEventListener('pointerleave',e=>{
    if(e.pointerType==='mouse'){hovering=false;schedule()}
  });
  container.addEventListener('pointerdown',()=>{touching=true;schedule()});
  const endTouch=()=>{if(touching){touching=false;schedule()}};
  window.addEventListener('pointerup',endTouch);
  window.addEventListener('pointercancel',endTouch);
  container.addEventListener('focusin',schedule);
  container.addEventListener('focusout',()=>queueMicrotask(schedule));
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener('change',schedule);
  new IntersectionObserver(([entry])=>{
    visible=entry.intersectionRatio>=.25;
    schedule();
  },{threshold:.25}).observe(stage);
  small.addEventListener('change',()=>activate(current,true));
  activate(Math.max(0,projects.findIndex(project=>project.id===homeQuery.get('focus'))));
}

function showArchive(container) {
  const projects = new Map(portfolio.archive.map(project => [project.id, project]));
  for (const [title, description, ids] of portfolio.archiveGroups) {
    const section = element('section', 'archive-collection');
    const header = element('div', 'archive-heading');
    header.append(element('h3', '', title), element('p', '', description));
    const entries = element('div', 'archive-entries');
    for (const id of ids) {
      const project = projects.get(id);
      const button = projectLink(project, '', 'archive-entry');
      button.dataset.project = project.id;
      const text = element('span', 'archive-entry-copy');
      text.append(element('strong', '', project.title), element('span', '', project.tag.split(' · ').at(-1)));
      button.append(picture(project.images[0], { alt:'' }), text);
      entries.append(button);
    }
    section.append(header, entries);
    container.append(section);
  }
}

const [offlineLead, ...offlineProjects] = portfolio.offline;
document.querySelector('#offline-grid').append(leadCard(offlineLead), ...offlineProjects.map(project => card(project)));
showArchive(document.querySelector('#archive-grid'));
const featuredProjects = ['summer','ruby','gary','nuomi','inflatables','hefei'].map(id => projectIndex.get(id).project);
showProjectFan(featuredProjects, document.querySelector('#featured-fan'), 'featured', '精选项目卡组', () => '查看项目');
showProjectFan(portfolio.openings, document.querySelector('#opening-fan'), 'openings', '开业主视觉卡组',
  project => project.images.length === 1 ? '查看封面' : '查看图集 · ' + project.images.length + ' 张');
const initialCategory = homeQuery.get('category');
if (!homeQuery.has('focus') && categories.some(([id]) => id === initialCategory)) selectCategory(initialCategory);
const initialTarget = document.getElementById(location.hash.slice(1));
if (initialTarget && !initialTarget.hidden) requestAnimationFrame(() => {
  const focusId = homeQuery.get('focus');
  const project = [...initialTarget.querySelectorAll('[data-project]')].find(link => link.dataset.project === focusId);
  const rail = project?.closest('.deck-rail');
  if (rail) rail.scrollTo({left:project.offsetLeft - rail.firstElementChild.offsetLeft,behavior:'instant'});
  const target = project && !rail && !project.closest('.fan-stage') ? project : initialTarget;
  target.scrollIntoView({behavior:'instant',block:'start'});
});
