import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { Save, Trash2, Plus, FileUp, CalendarDays, Network, History, ListFilter, Users, ShieldCheck } from 'lucide-react';
import { AdminShell, Stat } from '@/components/safqa/admin';
import { Btn, Field, Segmented } from '@/components/safqa/ui';
import { Attachments } from '@/components/safqa/attachments';
import { useApp, loadAdminOperations, saveAdminRecord, removeAdminRecord, uploadPrivateAttachment, saveDetailedTask } from '@/lib/store';
import { recordData, type RecordKind } from '@/lib/admin-operations';
import { leastLoadedEmployee, searchText } from '@/lib/admin-rules';
import { dateAr } from '@/lib/format';
import { seo } from '@/lib/seo';
import branches from '@/assets/office-branches.webp';

export const Route = createFileRoute('/admin/workspace')({ head: () => seo('ساحة المتابعة', 'متابعة الطلبات والفروع والمستندات وسجل إجراءات الإدارة.'), component: Workspace });
const modes = [{ id:'followup',label:'طلبات بلا عروض' },{id:'branch',label:'الفروع'},{id:'document',label:'صلاحية المستندات'},{id:'filter',label:'البحث المحفوظ'},{id:'audit',label:'سجل الإجراءات'},{id:'load',label:'عبء الفريق'}];
const field='h-11 rounded-lg border bg-card px-3';
function Workspace() {
  const app=useApp();
  const ops=useQuery({ queryKey:['admin-operations'],queryFn:loadAdminOperations,enabled:app.ready && app.role==='admin' && !!app.cloudUser });
  const [tab,setTab]=useState('followup'); const [q,setQ]=useState('');
  const [subject,setSubject]=useState(''); const [parent,setParent]=useState(''); const [name,setName]=useState(''); const [employee,setEmployee]=useState(''); const [due,setDue]=useState(''); const [days,setDays]=useState(''); const [path,setPath]=useState(''); const [busy,setBusy]=useState(false);
  const [date,setDate]=useState(''); const [actor,setActor]=useState('');
  const refresh=()=>ops.refetch();
  const records=ops.data?.records ?? [];
  const noOffers=app.requests.filter(r=>!r.demo && r.status==='active' && !app.offers.some(o=>o.requestId===r.id));
  const work = async(fn:()=>Promise<unknown>)=>{setBusy(true);try{await fn();await refresh();toast.success('تم الحفظ');}catch(e){toast.error(e instanceof Error?e.message:'تعذّر الحفظ');}finally{setBusy(false);}};
  const save=()=>work(async()=>{
    if(!subject && tab!=='filter') throw new Error('اختر المكتب أو الطلب');
    const kind:RecordKind=tab==='followup'?'request_followup':tab as RecordKind;
    if(tab==='branch' && !parent) throw new Error('اختر المكتب الرئيسي');
    if(tab==='document' && (!name || !due || !path || days==='' || Number(days)<0)) throw new Error('أكمل المستند والصلاحية وعدد أيام التذكير');
    await saveAdminRecord(kind,tab==='filter'?'admin':subject,{name,employee_id:employee || null,due_at:due || null,parent_office:parent,path,remind_days:days===''?null:Number(days),query:q,scope:'requests'});
    setName('');setPath('');
  });
  const createMissingTask=(office:string,label:string)=>work(()=>saveDetailedTask({title:`استكمال مستند: ${label}`,description:`المكتب: ${office}\nالمستند المطلوب: ${label}`,status:'open',priority:'normal',employee_id:employee || null,due_at:due?new Date(due).toISOString():null,links:[],attachment_paths:[]}));
  return <AdminShell title="ساحة المتابعة">
    <div className="grid gap-3 sm:grid-cols-3"><Stat label="طلبات بلا عروض" value={noOffers.length}/><Stat label="مستندات مسجلة" value={records.filter(r=>r.kind==='document').length}/><Stat label="فروع مرتبطة" value={records.filter(r=>r.kind==='branch').length}/></div>
    <Segmented value={tab} onChange={v=>{setTab(v);setSubject('');setQ('');}} options={modes}/>
    <div className="flex flex-wrap gap-3"><Field label="بحث" value={q} onChange={e=>setQ(e.target.value)}/>{tab==='audit' && <><input aria-label="تاريخ الإجراء" type="date" className={field} value={date} onChange={e=>setDate(e.target.value)}/><input aria-label="الموظف أو معرّف الحساب" placeholder="الموظف أو معرّف الحساب" className={field} value={actor} onChange={e=>setActor(e.target.value)}/></>}</div>
    {ops.isError && <p role="alert" className="text-destructive">تعذّر تحميل السجلات <Btn variant="outline" className="w-auto" onClick={()=>void refresh()}>إعادة المحاولة</Btn></p>}
    {tab==='branch' && <figure className="flex items-center gap-4 border-y py-4"><img src={branches} width={1536} height={768} loading="lazy" alt="مجسم معماري توضيحي لفروع مترابطة" className="aspect-[2/1] w-40 max-w-[40%] rounded-lg object-cover"/><figcaption className="text-sm text-muted-foreground">صور توضيحية · الفروع المسجلة</figcaption></figure>}
    {['branch','document','filter','followup'].includes(tab) && <form onSubmit={e=>{e.preventDefault();void save();}} className="grid gap-3 border-y py-5 md:grid-cols-3">
      {tab==='followup'?<select aria-label="الطلب" className={field} value={subject} onChange={e=>setSubject(e.target.value)}><option value="">اختر الطلب</option>{noOffers.map(r=><option key={r.id} value={r.id}>{r.id} · {r.city}</option>)}</select>:tab!=='filter' && <select aria-label="المكتب" className={field} value={subject} onChange={e=>setSubject(e.target.value)}><option value="">اختر المكتب</option>{app.adminOffices.map(o=><option key={o.user_id} value={o.user_id}>{o.name}</option>)}</select>}
      {tab==='branch' && <select aria-label="المكتب الرئيسي" className={field} value={parent} onChange={e=>setParent(e.target.value)}><option value="">المكتب الرئيسي</option>{app.adminOffices.filter(o=>o.user_id!==subject).map(o=><option key={o.user_id} value={o.user_id}>{o.name}</option>)}</select>}
      {tab!=='followup' && <Field label={tab==='filter'?'اسم البحث':'اسم السجل'} required value={name} onChange={e=>setName(e.target.value)}/>}
      {['followup','document'].includes(tab) && <><select aria-label="مسؤول المتابعة" className={field} value={employee} onChange={e=>setEmployee(e.target.value)}><option value="">غير محدد</option>{app.employees.filter(x=>x.active).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select><input aria-label={tab==='document'?'تاريخ صلاحية المستند':'المتابعة التالية'} type="date" className={field} value={due} onChange={e=>setDue(e.target.value)}/></>}
      {tab==='document' && <><Field label="التذكير قبل الانتهاء بالأيام" type="number" min="0" required value={days} onChange={e=>setDays(e.target.value)}/><label className="flex items-center gap-2 text-sm"><FileUp className="size-4"/>رفع مستند خاص<input aria-label="رفع مستند خاص" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e=>{const f=e.target.files?.[0];if(f) void work(async()=>setPath(await uploadPrivateAttachment(f)));}}/></label>{path && <Attachments paths={[path]}/>}</>}
      <Btn loading={busy} type="submit" className="w-auto"><Save className="size-4"/>حفظ</Btn>
      {tab==='followup' && <Btn type="button" variant="outline" className="w-auto" disabled={!subject} onClick={()=>void work(()=>saveDetailedTask({title:`متابعة طلب بلا عروض ${subject}`,description:subject,status:'open',priority:'normal',employee_id:employee||null,due_at:due?new Date(due).toISOString():null,links:[],attachment_paths:[]}))}><Plus className="size-4"/>إنشاء مهمة متابعة</Btn>}
      {tab==='document' && <Btn type="button" variant="outline" className="w-auto" disabled={!subject||!name} onClick={()=>void createMissingTask(subject,name)}>مهمة استكمال مستند</Btn>}
    </form>}
    {tab==='followup' && <div className="divide-y">{noOffers.filter(r=>searchText([r.id,r.city,r.title],q)).map(r=><div key={r.id} className="flex flex-wrap items-center gap-3 py-4"><Link to="/admin/requests" search={{q:r.id}} className="font-bold text-primary">{r.id}</Link><span>{r.city}</span><span className="ms-auto text-sm text-muted-foreground">{dateAr(r.createdAt)}</span><Btn variant="outline" className="w-auto" onClick={()=>setSubject(r.id)}>متابعة</Btn></div>)}{!noOffers.length && <p className="py-6 text-muted-foreground">لا توجد طلبات حقيقية نشطة بلا عروض</p>}</div>}
    {tab==='audit' && <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr>{['التاريخ','الموظف','الإجراء','التفاصيل'].map(x=><th key={x} className="p-3 text-start">{x}</th>)}</tr></thead><tbody>{(ops.data?.audit??[]).filter(r=>(!date||r.at.startsWith(date))&&(!actor||r.actor?.includes(actor))&&searchText([r.action,JSON.stringify(r.detail)],q)).map(r=><tr key={r.id} className="border-t"><td className="p-3 whitespace-nowrap">{dateAr(r.at)}</td><td className="p-3"><span dir="ltr">{r.actor}</span></td><td className="p-3">{r.action}</td><td className="p-3"><details><summary>عرض السجل</summary><pre className="max-w-lg overflow-auto text-xs" dir="ltr">{JSON.stringify(r.detail,null,2)}</pre></details></td></tr>)}</tbody></table></div>}
    {tab==='load' && <div className="divide-y">{app.employees.map(e=>{const tasks=app.tasks.filter(t=>t.employee_id===e.id&&!['done','completed','cancelled'].includes(t.status));return <div key={e.id} className="flex items-center gap-4 py-4"><Users className="size-5 text-primary"/><b>{e.name}</b><span>{tasks.length} مهام مفتوحة</span>{leastLoadedEmployee(app.employees,app.tasks)===e.id && <span className="text-primary">الأقل عبئًا</span>}</div>;})}</div>}
    {['branch','document','filter','followup'].includes(tab) && <div className="divide-y">{records.filter(r=>r.kind===(tab==='followup'?'request_followup':tab)).filter(r=>searchText([r.subject_id,JSON.stringify(r.data)],q)).map(r=>{const d=recordData(r);const office=app.adminOffices.find(o=>o.user_id===r.subject_id);const until=typeof d['due_at']==='string'?Date.parse(d['due_at']):null;const remaining=until===null?null:Math.ceil((until-Date.now())/86400000);return <article key={r.id} className="flex flex-wrap items-center gap-4 py-4"><Network className="size-5 text-primary"/><div className="min-w-0 flex-1"><b>{String(d['name']||r.subject_id)}</b>{office && <Link className="ms-3 text-primary underline" to="/admin/offices/$id" params={{id:office.user_id}}>{office.name}</Link>}{tab==='branch' && <p className="text-sm text-muted-foreground">المكتب الرئيسي: {app.adminOffices.find(o=>o.user_id===d['parent_office'])?.name || String(d['parent_office'])}</p>}{remaining!==null && <p className={remaining<0?'text-destructive':'text-muted-foreground'}>{String(d['due_at'])} · {remaining<0?'متأخر / منتهي':`${remaining} يوم`}{typeof d['remind_days']==='number'&&remaining<=d['remind_days']?' · يحتاج متابعة':''}</p>}{typeof d['path']==='string'&&d['path'] && <Attachments paths={[d['path']]}/>}</div>{tab==='filter' && <Btn variant="outline" className="w-auto" onClick={()=>setQ(String(d['query']||''))}><ListFilter className="size-4"/>استعادة البحث</Btn>}<Btn variant="ghost" className="size-10 p-0" title="إزالة السجل" aria-label="إزالة السجل" onClick={()=>{if(confirm('إزالة السجل؟'))void work(()=>removeAdminRecord(r.id));}}><Trash2 className="size-4"/></Btn></article>;})}</div>}
  </AdminShell>;
}