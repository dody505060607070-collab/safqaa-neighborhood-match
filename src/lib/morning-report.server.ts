import { loadWaCfg, waSendText } from './wa-server';
import { SITE_URL } from './site';
/** A claimed send is never retried blindly: crashes/timeouts retain an unknown outcome. */
export async function dispatchMorningReports(db: any) {
  const cfg=await loadWaCfg(db);if(!cfg)return {state:'not_configured'};
  const clock=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
  const value=(type:string)=>clock.find(p=>p.type===type)?.value??'';const day=`${value('year')}-${value('month')}-${value('day')}`;const time=`${value('hour')}:${value('minute')}`;
  const {data: configs}=await db.from('admin_records').select('id,data').eq('kind','morning_report');
  let accepted=0;
  for(const c of configs??[]){const d=c.data;if(!d.enabled||!d.consent||!d.verified||d.time>time)continue;
    const [requests,offers,pending]=await Promise.all([db.from('market_requests').select('id',{count:'exact',head:true}).eq('status','active'),db.from('market_offers').select('id',{count:'exact',head:true}),db.from('office_profiles').select('user_id',{count:'exact',head:true}).eq('status','pending')]);
    if(requests.error||offers.error||pending.error)continue;
    const payload=`صفقة · تقرير ${day}\nالطلبات النشطة: ${requests.count??0}\nإجمالي العروض: ${offers.count??0}\nمكاتب تنتظر المراجعة: ${pending.count??0}\n${SITE_URL}/admin/insights`;
    const inserted=await db.from('morning_deliveries').insert({config_id:c.id,day,phone:d.phone,payload,state:'unknown'}).select('id').single();if(inserted.error)continue;
    try{await waSendText(cfg,String(d.phone).replace(/\D/g,''),payload);await db.from('morning_deliveries').update({state:'accepted',accepted_at:new Date().toISOString()}).eq('id',inserted.data.id);accepted++;}catch{await db.from('morning_deliveries').update({state:'unknown',error:'نتيجة الإرسال غير مؤكدة؛ راجع المستلم قبل أي إعادة إرسال'}).eq('id',inserted.data.id);}
  }return {accepted};
}