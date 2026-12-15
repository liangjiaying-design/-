const onPortfolioHome = document.body.dataset.page === 'home';
const homeAnchor = fragment => (onPortfolioHome ? '' : 'index.html') + '#' + fragment;

const mainNavigation = document.querySelector('.site-header');
mainNavigation.innerHTML = `
  <div class="header-inner">
    <a class="wordmark" href="${homeAnchor('top')}" aria-label="梁嘉颖，回到首页">
      <img src="jl.svg" alt=""><span>Jiaying Liang</span>
    </a>
    <nav aria-label="主导航">
      <a href="${homeAnchor('top')}">首页</a><a href="${homeAnchor('approach')}">能力</a><a href="${homeAnchor('work')}">作品</a><a href="${homeAnchor('impact')}">成效</a><a href="resume.html">履历</a>
    </nav>
    <a class="say-hi" href="${homeAnchor('contact')}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4.5" width="20" height="15" rx="3"/><path d="m3 6 9 7 9-7"/></svg><span>联系我</span></a>
    <button type="button" class="menu" aria-label="展开导航" aria-expanded="false" aria-controls="nav"><i></i><i></i></button>
  </div>`;

if (document.body.dataset.page === 'resume') mainNavigation.querySelector('[href="resume.html"]').setAttribute('aria-current','page');

const contact = document.querySelector('.site-footer');
contact.innerHTML = `
  <div class="footer-inner">
    <div class="footer-name"><span>联系方式</span><strong>梁嘉颖</strong></div>
    <address class="footer-contact">
      <div><span>手机</span><a href="tel:+8618948009909">189 4800 9909</a></div>
      <div><span>邮箱</span><a href="mailto:605621803@qq.com">605621803@qq.com</a></div>
    </address>
  </div>`;

const navPanel = mainNavigation.querySelector('nav');
navPanel.id = 'nav';
const menu = mainNavigation.querySelector('.menu');
function expandMenu(show) {
  mainNavigation.classList.toggle('expanded',show);
  menu.setAttribute('aria-expanded',String(show));
  menu.setAttribute('aria-label',show?'收起导航':'展开导航');
}
menu.addEventListener('click',()=>{
  const open=!mainNavigation.classList.contains('expanded');
  expandMenu(open);
  if (open) navPanel.querySelector('a').focus({preventScroll:true});
});
document.addEventListener('click',event=>{ if(!menu.contains(event.target)) expandMenu(false); });
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && mainNavigation.classList.contains('expanded')) { expandMenu(false);menu.focus(); }
});
mainNavigation.addEventListener('focusout',event=>{ if(event.relatedTarget && !mainNavigation.contains(event.relatedTarget)) expandMenu(false); });
