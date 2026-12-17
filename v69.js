(()=>{'use strict';
const app=document.querySelector('#app'),home=app.querySelector('.r7Home'),quick=home.querySelector('.r7Quick'),tabs=app.querySelector('.tabs'),header=app.querySelector('header');
const release=header.querySelector('.v60-release');release.textContent='V69.1 · PREMIUM';
const attendance=document.createElement('button');attendance.type='button';attendance.textContent='✓ Asistencia';attendance.onclick=()=>{if(!teacher)return;app.classList.add('v69-attendance');document.querySelector('#todayclasses').scrollIntoView({block:'start'});};quick.prepend(attendance);
for(const key of ['novedades','historial','sat','vicerrectorado','academic45']){const target=tabs.querySelector(`[data-tab="${key}"]`);if(!target)continue;const b=document.createElement('button');b.type='button';b.innerHTML=target.querySelector('.nav-icon')?.innerHTML||'';const label=document.createElement('span');label.textContent=target.querySelector('span:last-child')?.textContent||key;b.append(label);b.onclick=()=>target.click();quick.append(b);const sync=()=>{b.hidden=target.classList.contains('hide');b.disabled=target.disabled};new MutationObserver(sync).observe(target,{attributes:true,attributeFilter:['class','disabled']});sync();}
const back=document.createElement('button');back.type='button';back.className='v69-back';back.textContent='← Inicio';back.onclick=()=>{app.classList.remove('v69-attendance');window.scrollTo(0,0)};document.querySelector('#hoy').prepend(back);
const syncHome=()=>{attendance.hidden=!teacher;for(const b of quick.querySelectorAll('button')){if(b===attendance)continue;const target=[...tabs.querySelectorAll('[data-tab]')].find(t=>t.querySelector('span:last-child')?.textContent.trim()===b.textContent.trim());if(target)b.disabled=target.disabled;}};new MutationObserver(syncHome).observe(app,{attributes:true,attributeFilter:['class']});syncHome();window.addEventListener('online',syncHome);window.addEventListener('offline',syncHome);
for(const target of tabs.querySelectorAll('[data-tab]')){target.addEventListener('click',()=>{app.classList.remove('v69-attendance');requestAnimationFrame(()=>window.scrollTo(0,0));});}
const details=document.createElement('details');details.className='v69-profile';const summary=document.createElement('summary');summary.textContent='Mi perfil';details.append(summary);const panel=document.createElement('div');panel.className='v69-profile-panel';details.append(panel);panel.append(header.querySelector('#who'),header.querySelector('#signout'));header.append(details);
const toggle=header.querySelector('#r7NavToggle');if(toggle)toggle.textContent='☰ Menú';
// Preserve the existing seasonal preference and its event handler, outside the header layout.
const moveSeason=()=>{const b=header.querySelector('.app-brand .ms-toggle');if(b){const existing=panel.querySelector('.ms-toggle');if(existing)existing.remove();panel.append(b)}};moveSeason();new MutationObserver(moveSeason).observe(header.querySelector('.app-brand'),{childList:true,subtree:true});
const old=window.v65Welcome;window.v65Welcome=async()=>{await old?.();syncHome()};
})();

(()=>{'use strict';
const app=document.querySelector('#app'),tabs=app.querySelector('.tabs'),quick=app.querySelector('.r7Quick');
const admin=tabs.querySelector('[data-tab="admin"]');
if(!admin||!quick)return;
const nav=document.createElement('button');nav.type='button';nav.className='tab hide';nav.textContent='Secretaría';
const shortcut=document.createElement('button');shortcut.type='button';shortcut.textContent='Secretaría';shortcut.hidden=true;
const open=()=>{if(!r7Admin()||admin.classList.contains('hide')||admin.disabled)return;admin.click();showStudents();};
nav.onclick=open;shortcut.onclick=open;tabs.append(nav);quick.append(shortcut);
const sync=()=>{const visible=r7Admin()&&!admin.classList.contains('hide');nav.classList.toggle('hide',!visible);shortcut.hidden=!visible;nav.disabled=shortcut.disabled=admin.disabled;};
new MutationObserver(sync).observe(admin,{attributes:true,attributeFilter:['class','disabled']});new MutationObserver(sync).observe(app,{attributes:true,attributeFilter:['class']});sync();
app.querySelector('.v60-release').textContent='V69.2 · PREMIUM';
})();
