import {professionLabel} from '../../../services/payload/src/features/profile/policy';
import {renderProfile} from './profile';
import {installPracticeSettings} from './practice';
const sectionLabels:Record<string,string>={overview:'Hoy',profile:'Perfil',documents:'Documentos',invoices:'Facturación',calendar:'Agenda',files:'Archivos',integrations:'Integraciones',team:'Usuarios',settings:'Configuración'};
import {defaultPalette,paletteKeys} from '../../../services/payload/src/features/company/palette';
import {installPresentation} from './presentation';
import {isAdmin,sections} from '@/lib/permissions';
import {roleOptions} from '../../../services/payload/src/roles';
const escape=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const field=(name:string,label:string,value:unknown='',type='text')=>`<label>${label}<input name="${name}" type="${type}" value="${escape(value)}" ${type==='password'?'autocomplete="new-password"':''}/></label>`;
const form=(id:string,body:string,button='Guardar')=>`<form id="${id}" class="account-section">${body}<button class="button primary">${button}</button><p role="status" data-form-status></p></form>`;
export async function installAccount(area:string,api:(path:string,init?:RequestInit)=>Promise<any>,notify:(text:string)=>void){
 const root=document.querySelector<HTMLElement>('#account-content')!;
 const submit = (id:string, handler:(data:FormData,form:HTMLFormElement)=>Promise<void | false>) => {
   const f = root.querySelector<HTMLFormElement>('#'+id);
   if (!f) return;
   const button = f.querySelector<HTMLButtonElement>('button[type=submit],button:not([type])')!;
   const status = f.querySelector<HTMLElement>('[data-form-status]')!;
   let revision = 0;
   f.addEventListener('input', () => {
     revision++;
     status.dataset.state = 'dirty';
     status.textContent = 'Cambios sin guardar';
   });
   f.addEventListener('submit', async event => {
     event.preventDefault();
     if (button.disabled) return;
     const submitted = revision;
     button.disabled = true;
     status.dataset.state = 'saving';
     status.textContent = 'Guardando…';
     try {
       const saved = await handler(new FormData(f), f);
       if (revision === submitted) {
         status.dataset.state = saved === false ? 'dirty' : 'saved';
         status.textContent = saved === false ? 'Cambios sin guardar' : 'Guardado.';
       }
     } catch (e) {
       status.dataset.state = 'error';
       status.textContent = e instanceof Error ? e.message : 'No pudimos guardar los cambios.';
     } finally {
       button.disabled = false;
     }
   });
 };
 const send=(path:string,method:string,data:unknown)=>api(path,{method,body:JSON.stringify(data)});
 try{
 if(area==='profile'){
 const {user}=await api('profile');root.innerHTML=renderProfile(user);
 if(isAdmin(user)&&document.body.dataset.agendaEnabled==='true')void installPresentation(root,api,user.name||user.firstName||'');
 submit('profile-form',async d=>{let avatarData=user.avatarData||'';const file=d.get('avatar') as File;if(file?.size){if(file.size>250000)throw Error('La imagen debe pesar menos de 250 KB.');avatarData=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});}if(d.has('removeAvatar'))avatarData='';const jobTitle=String(d.get('jobTitle')||user.jobTitle||'');await send('profile','PATCH',{firstName:d.get('firstName'),lastName:d.get('lastName'),phone:d.get('phone'),jobTitle,avatarData});user.jobTitle=jobTitle;document.body.dataset.practitionerProfession=professionLabel(jobTitle);});
 submit('password-form',async(d,f)=>{await send('profile/password','POST',{currentPassword:d.get('currentPassword'),password:d.get('password')});f.reset();});
 }else if(area==='company'){
 const docs=await api('documents');const previous=docs.docs.find((d:any)=>d.key==='settings')?.value||{};
 root.innerHTML=form('company-form',`${field('name','Nombre del negocio',previous.name)}${field('rut','RUT',previous.rut)}${field('phone','Teléfono',previous.phone,'tel')}${field('email','Correo de contacto',previous.email,'email')}${field('address','Dirección',previous.address)}${field('currency','Moneda',previous.currency||'CLP')}${field('timezone','Zona horaria',previous.timezone||'America/Santiago')}<label>Logo<input type="file" name="logo" accept="image/png,image/jpeg,image/webp,image/svg+xml"/></label><label class="inline-check"><input type="checkbox" name="removeLogo"/>Quitar logo</label>${previous.logoData?`<img src="${escape(previous.logoData)}" alt="Logo actual" class="account-logo"/>`:''}<details><summary>Colores y enlaces del negocio</summary><label class="inline-check"><input name="usePalette" type="checkbox" ${previous.palette?'checked':''}/>Personalizar colores</label>${(['light','dark'] as const).map(mode=>`<fieldset><legend>${mode==='light'?'Tema claro':'Tema oscuro'}</legend>${paletteKeys.map(key=>field('palette-'+mode+'-'+key,({accent:'Acción principal',background:'Fondo',surface:'Superficies',text:'Texto',sidebar:'Navegación',secondary:'Acción secundaria',outline:'Bordes'})[key],previous.palette?.[mode]?.[key]||defaultPalette[mode][key]||'#737373','color')).join('')}</fieldset>`).join('')}${['instagram','facebook','linkedin','youtube'].map(k=>field(k,k,previous.socialLinks?.[k],'url')).join('')}</details>`);
 submit('company-form',async d=>{const value={...previous};for(const k of ['name','rut','phone','email','address','currency','timezone'])value[k]=String(d.get(k)||'');try{new Intl.DateTimeFormat('es-CL',{timeZone:value.timezone}).format();new Intl.NumberFormat('es-CL',{style:'currency',currency:value.currency}).format(0);}catch{throw Error('Revisa la moneda y zona horaria.');}if(d.has('usePalette')){value.palette={};for(const mode of ['light','dark'])value.palette[mode]=Object.fromEntries(paletteKeys.map(key=>[key,String(d.get('palette-'+mode+'-'+key))]));}else delete value.palette;for(const k of ['instagram','facebook','linkedin','youtube']){value.socialLinks={...value.socialLinks,[k]:String(d.get(k)||'')};}const file=d.get('logo') as File;if(file?.size){if(file.size>300000)throw Error('El logo debe pesar menos de 300 KB.');value.logoData=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});}if(d.has('removeLogo'))value.logoData='';await send('documents','PUT',{key:'settings',value});});
 }else if(area==='integrations'){
 const status=await api('integrations');root.innerHTML=`<p>Conectadas: ${status.connected.map(escape).join(', ')||'Ninguna'}. Las claves guardadas no se muestran.</p><div class="account-grid">${form('openai-form',`<h2>Asistente</h2>${field('apiKey','API key de OpenAI','','password')}${field('model','Modelo')}<p>La conexión se verifica antes de guardarla. El uso depende de tu proveedor.</p>`,'Verificar y guardar')}${form('email-form',`<h2>Correo transaccional</h2>${field('token','API key de Resend','','password')}${field('from','Remitente','','email')}${field('to','Destinatario de prueba','','email')}`)}<section class="account-section"><h2>Google Calendar y Meet</h2><a class="button" href="#" id="connect-google">Conectar Google</a><button class="button" id="google-events">Consultar próximos eventos</button><div id="google-results"></div></section><section class="account-section"><h2>WhatsApp</h2><p>Meta WhatsApp Cloud API se configura en reservas públicas.</p><a href="/app/agendamiento/reservas-publicas">Configurar confirmaciones y recordatorios</a></section></div>`;
 for(const provider of ['openai','email'])submit(provider+'-form',async(d,f)=>{await send('integrations','POST',{provider,credentials:Object.fromEntries(d)});f.reset();notify('Conexión guardada.');});
 root.querySelector('#connect-google')?.addEventListener('click',async event=>{event.preventDefault();try{const result=await send('google/start','POST',{});location.assign(result.url);}catch(e){notify((e as Error).message);}});
 root.querySelector('#google-events')?.addEventListener('click',async()=>{try{const result=await api('google/events');root.querySelector('#google-results')!.textContent=JSON.stringify(result.events||result.items||result);}catch(e){notify((e as Error).message);}});
 }else if(area==='members'){
 const result=await api('team');const activeSections=sections.filter(s=>!['canvas','tasks','pages','vault','orders','customers','analytics'].includes(s));root.innerHTML=form('invite-form',`<h2>Invitar usuario</h2>${field('name','Nombre')}${field('email','Correo electrónico','','email')}<label>Rol<select name="role">${roleOptions.map(r=>`<option value="${r.value}">${r.label}</option>`).join('')}</select></label>`,'Enviar invitación')+`<div class="account-section table-panel"><table><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Acceso</th></tr></thead><tbody>${result.docs.map((u:any)=>`<tr><td>${escape(u.name)}</td><td>${escape(u.email)}</td><td>${escape(u.role)}</td><td><button type="button" data-member="${escape(u.id)}">Gestionar</button></td></tr>`).join('')}</tbody></table><div id="member-editor"></div></div>`;
 submit('invite-form',async(d,f)=>{await send('team','POST',{...Object.fromEntries(d),permissions:['overview','calendar','files']});f.reset();});
 root.querySelectorAll<HTMLButtonElement>('[data-member]').forEach(b=>b.onclick=()=>{const u=result.docs.find((u:any)=>u.id===b.dataset.member);root.querySelector('#member-editor')!.innerHTML=form('member-form',`<h2>${escape(u.name)}</h2><label>Rol<select name="role">${roleOptions.map(r=>`<option value="${r.value}" ${r.value===u.role?'selected':''}>${r.label}</option>`).join('')}</select></label>${activeSections.map(s=>`<label class="inline-check"><input name="permission" type="checkbox" value="${s}" ${u.permissions.includes(s)?'checked':''}/>${escape(sectionLabels[s]||s)}</label>`).join('')}<label class="inline-check"><input name="disabled" type="checkbox" ${u.disabled?'checked':''}/>Acceso desactivado</label>`);submit('member-form',async d=>{await send('team','PATCH',{id:u.id,role:d.get('role'),permissions:d.getAll('permission'),disabled:d.has('disabled')});});});
 }else if(area==='reminders'){
 const {user}=await api('profile');const data=await api('documents');const previous=data.docs.find((d:any)=>d.key==='focus:'+user.id)?.value||{};const reminders=previous.reminders||[];const people=await api('team?directory=notifications');root.innerHTML=form('reminder-form',`${field('title','Qué necesitas recordar')}${field('at','Fecha y hora','','datetime-local')}<label>Destinatarios<select name="recipients" multiple>${people.docs.map((p:any)=>`<option value="${escape(p.id)}" ${String(p.id)===String(user.id)?'selected':''}>${escape(p.name)}</option>`).join('')}</select></label>`,'Revisar recordatorio')+`<div class="account-section"><h2>Recordatorios guardados</h2>${reminders.map((v:any)=>`<p>${escape(v.title)} · ${escape(new Date(v.at).toLocaleString('es-CL'))} · ${v.done?'Completado':'Pendiente'} <button data-reminder="${escape(v.id)}">${v.done?'Marcar pendiente':'Completar'}</button></p>`).join('')||'<p>No hay recordatorios.</p>'}</div>`;
 submit('reminder-form',async(d)=>{const title=String(d.get('title')||'').trim(),at=new Date(String(d.get('at')));if(!title||!Number.isFinite(+at)||+at<=Date.now())throw Error('Escribe un título y una fecha futura.');const recipients=d.getAll('recipients').map(String);if(!recipients.length)throw Error('Selecciona al menos un destinatario.');if(!confirm(`Crear recordatorio «${title}» para ${at.toLocaleString('es-CL')} y ${recipients.length} destinatario(s)?`))return false;await send('documents','PUT',{key:'focus:'+user.id,value:{...previous,reminders:[...reminders,{id:crypto.randomUUID(),title,at:at.toISOString(),recipients}]}});await installAccount(area,api,notify);});
 root.querySelectorAll<HTMLButtonElement>('[data-reminder]').forEach(b=>b.onclick=async()=>{try{await send('documents','PUT',{key:'focus:'+user.id,value:{...previous,reminders:reminders.map((v:any)=>v.id===b.dataset.reminder?{...v,done:!v.done}:v)}});await installAccount(area,api,notify);}catch(e){notify((e as Error).message);}});
 }else if(area==='documents'){
 const {docs}=await api('files');root.innerHTML=`<div class="account-section table-panel"><h2>Documentos guardados</h2><p>Documentos de empresa y comprobantes históricos.</p><ul>${docs.map((d:any)=>`<li><a href="/api/saas/files?id=${Number(d.id)}&download=1">${escape(d.title||d.filename)}</a></li>`).join('')||'<li>No hay documentos.</li>'}</ul><a href="/app/empresa/archivos">Subir y organizar archivos</a></div>`;
 }else if(area==='notifications'){
 const {docs}=await api('notifications');root.innerHTML=`<div class="account-section">${docs.map((d:any)=>`<p>${escape(d.text)} · ${escape(new Date(d.createdAt).toLocaleString('es-CL'))} ${!d.readAt?`<button data-notification="${escape(d.id)}">Marcar como leído</button>`:'Leído'}</p>`).join('')||'<p>No tienes notificaciones.</p>'}</div>`;root.querySelectorAll<HTMLButtonElement>('[data-notification]').forEach(b=>b.onclick=async()=>{try{await send('notifications','PATCH',{id:b.dataset.notification});await installAccount(area,api,notify);}catch(e){notify((e as Error).message);}});
 }else{
 await installPracticeSettings(root,api);
 }
 }catch(e){root.innerHTML=`<p role="alert">${escape((e as Error).message)}</p><button type="button" id="account-retry">Reintentar</button>`;root.querySelector('#account-retry')?.addEventListener('click',()=>void installAccount(area,api,notify));}finally{root.setAttribute('aria-busy','false');}
}
