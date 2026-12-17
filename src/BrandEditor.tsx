import { useState, type CSSProperties } from 'react';
import { CalendarDays, MapPin, ImagePlus } from 'lucide-react';
import { defaultBrand, readableText, validateImage, type EventBrand } from './lib/branding';
type BrandEvent = { id: string; name: string; place: string; date: string; brand: EventBrand };
export default function BrandEditor({ events, selected, onSelect, onChange }: {
 events: BrandEvent[]; selected: string; onSelect: (id: string) => void; onChange: (brand: Partial<EventBrand>) => void;
}) {
 const [tab, setTab] = useState('Web del evento');
 const [error,setError] = useState('');
 const event = events.find(e=>e.id===selected)!;
 const brand = event.brand;
 const style = { '--event-accent': brand.accent, '--event-surface': brand.background, '--event-on-accent': readableText(brand.accent), '--event-on-surface': readableText(brand.background), '--event-font': brand.font==='serif'?'Georgia, serif':'Inter, sans-serif' } as CSSProperties;
 function update(patch: Partial<EventBrand>) { onChange(patch); }
 async function upload(file: File | undefined, field: 'logo' | 'cover') {
  if (!file) return;
  const problem = validateImage(file); if(problem) {setError(problem);return;}
  // Una carga en curso no puede acabar aplicada al cambiar de evento.
  const formEvent = event.id;
  setError('');
  const reader = new FileReader();
  reader.onerror=()=>setError('No se pudo leer la imagen. Prueba otro archivo.');
  reader.onload=()=>{ const img=new Image(); img.onerror=()=>setError('El archivo no contiene una imagen válida.'); img.onload=()=>{if(document.querySelector<HTMLSelectElement>('#brand-event')?.value===formEvent) update({[field]:String(reader.result)});}; img.src=String(reader.result); };
  reader.readAsDataURL(file);
 }
 return <section className="identity-workspace">
  <div className="corporate-note"><strong>DAV+ · Identidad de la organización</strong><p>El panel y el control de accesos mantienen la marca de DAV+. Los cambios de este editor afectan solo al evento seleccionado.</p><small>Marca DAV+ con una interfaz diseñada para organizar eventos y gestionar accesos.</small></div>
  <div className="brand-layout"><form className="brand-controls" onSubmit={e=>e.preventDefault()}>
   <h2>Identidad del evento</h2><p className="muted">Cambios locales, sin publicar. Se reinician al recargar.</p>
   <label htmlFor="brand-event">Evento</label><select id="brand-event" value={selected} onChange={e=>{onSelect(e.target.value);setError('');}}>{events.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select>
   <label htmlFor="headline">Titular de portada</label><input id="headline" value={brand.headline} maxLength={140} onChange={e=>update({headline:e.target.value})}/>
   <label htmlFor="description">Presentación</label><textarea id="description" value={brand.description} maxLength={600} rows={4} onChange={e=>update({description:e.target.value})}/>
   <div className="color-fields"><label>Color principal<input type="color" value={brand.accent} onChange={e=>update({accent:e.target.value})}/></label><label>Fondo de portada<input type="color" value={brand.background} onChange={e=>update({background:e.target.value})}/></label></div>
   <label htmlFor="event-font">Tipografía del evento</label><select id="event-font" value={brand.font} onChange={e=>update({font:e.target.value as EventBrand['font']})}><option value="sans">Contemporánea · Inter</option><option value="serif">Editorial · Georgia</option></select>
   {(['logo','cover'] as const).map(field=><div className="upload-field" key={field}><label htmlFor={'upload-'+field}><ImagePlus size={16}/> {field==='logo'?'Logotipo del evento':'Imagen de portada'}</label><input key={event.id+field} id={'upload-'+field} type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{void upload(e.target.files?.[0],field);e.target.value='';}}/>{brand[field]&&<button type="button" className="text-button" onClick={()=>update({[field]:''})}>Quitar imagen</button>}</div>)}
   <small className="muted">PNG, JPG o WebP. Máximo 2 MB por imagen. No se suben archivos a ningún servicio.</small>
   {error&&<p role="alert" className="upload-error">{error}</p>}
   <button className="secondary reset-brand" type="button" onClick={()=>{onChange(defaultBrand());setError('');}}>Restablecer identidad del evento</button>
  </form>
  <div className="brand-preview"><div className="preview-tabs" role="group" aria-label="Tipo de vista previa">{['Web del evento','Acreditación','Correo'].map(t=><button type="button" key={t} aria-pressed={tab===t} className={tab===t?'selected':''} onClick={()=>setTab(t)}>{t}</button>)}</div>
   <p className="preview-caption">Vista previa ilustrativa · No publica ni genera una acreditación válida.</p>
   <div className="event-theme" style={style}>
    {tab==='Web del evento'&&<><div className="public-nav"><span>{brand.logo?<img src={brand.logo} alt={'Logotipo de '+event.name}/>:event.name}</span><small className="organizer-lockup">Organiza <img src="/brand/dav-plus-logo.jpg" alt="DAV+"/></small></div><div className="public-hero">{brand.cover&&<img className="public-cover" src={brand.cover} alt=""/>}<div className="hero-copy"><span className="public-date">{new Date(event.date+'T12:00:00').toLocaleDateString('es',{day:'numeric',month:'long',year:'numeric'})}</span><h2>{brand.headline||event.name}</h2><p>{brand.description}</p><div className="event-preview-cta">Inscripciones · Próximamente</div></div></div><div className="public-detail"><h3>{event.name}</h3><p><MapPin size={16}/>{event.place}</p><div className="public-program"><h3>Programa y participación</h3><p>Ponencias, mesas redondas y entrevistas grupales a oyentes.</p><small>Contenidos ilustrativos para este evento financiero.</small></div></div></>}
    {tab==='Acreditación'&&<div className="badge-preview"><div className="badge-top">{brand.logo&&<img src={brand.logo} alt="Logotipo del evento"/>}<p>{event.name}</p></div><div className="badge-content"><span>Acreditación de ejemplo</span><h2>Lucía Martín</h2><p>Asistente · Entrada general</p><div className="qr-placeholder"><CalendarDays size={48}/><span>Espacio reservado al QR</span></div><small>No válida para acceso</small></div><div className="badge-organizer"><span>Organiza</span><img src="/brand/dav-plus-logo.jpg" alt="DAV+"/></div></div>}
    {tab==='Correo'&&<div className="email-preview"><div className="email-brand">{brand.logo?<img src={brand.logo} alt="Logotipo del evento"/>:event.name}</div><div className="email-content"><span>Ejemplo de correo · Sin envío</span><h2>Tu inscripción está confirmada</h2><p>Hola, Lucía:</p><p>Este es un ejemplo de la confirmación que recibirás para <strong>{event.name}</strong>.</p><p>{event.place} · {new Date(event.date+'T12:00:00').toLocaleDateString('es')}</p><div className="event-preview-cta">Aquí aparecerá el enlace a tu acreditación</div><small className="email-organizer">Organiza <img src="/brand/dav-plus-logo.jpg" alt="DAV+"/> · Mensaje ilustrativo</small></div></div>}
   </div>
  </div></div>
 </section>;
}
