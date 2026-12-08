const brands=["Apple iPhone","Samsung","Xiaomi / Redmi / Poco","Tecno / Infinix","Huawei / Honor","Oppo / Realme","Other"];
const svc=[
["screen","📱 الشاشة","Ekran","افحص وجود كسر أو خطوط أو فقدان اللمس. لا تضغط على الزجاج المكسور.","Kırık, çizgi veya dokunmatik arızasını kontrol edin."],
["battery","🔋 البطارية","Batarya","إذا كانت البطارية منتفخة أو ساخنة أوقف الاستخدام والشحن.","Şişme veya aşırı ısınma varsa kullanmayı ve şarjı bırakın."],
["charge","🔌 الشحن","Şarj","جرّب شاحناً وكابلاً سليماً. لا تدخل أدوات معدنية في المنفذ.","Sağlam adaptör ve kablo deneyin. Porta metal sokmayın."],
["audio","🔊 الصوت والمايك","Ses ve mikrofon","تحقق من البلوتوث ومستوى الصوت. يلزم فحص السماعة والمايك.","Bluetooth ve ses ayarlarını kontrol edin."],
["camera","📷 الكاميرا","Kamera","جرّب تطبيق الكاميرا بعد إعادة التشغيل.","Yeniden başlatıp kamera uygulamasını deneyin."],
["face","🔐 Face ID / بصمة","Face ID / Parmak izi","تحقق من إعدادات التعرف؛ يلزم فحص المكونات.","Tanıma ayarlarını kontrol edin; teknik inceleme gerekir."],
["network","📶 الشبكة","Şebeke","تحقق من الشريحة ووضع الطيران؛ قد يلزم فحص الهوائي.","SIM ve uçak modunu kontrol edin."],
["power","⚡ الباور","Güç","إذا كان الجهاز ساخناً أو تعرض لسائل لا تشحنه.","Isınma veya sıvı teması varsa şarj etmeyin."],
["water","💧 السوائل","Sıvı teması","أوقف التشغيل ولا تشحن الجهاز ولا تستخدم الحرارة.","Cihazı kapatın; şarj etmeyin, ısı uygulamayın."],
["board","🛠 البورد","Anakart","يلزم فحص فني وقياسات قبل تحديد السبب.","Ölçüm ve teknik inceleme gereklidir."],
["software","💻 السوفت وير","Yazılım","احتفظ بنسخة احتياطية إن أمكن؛ لا تشارك كلمات المرور.","Mümkünse yedek alın; şifre paylaşmayın."],
["other","🔍 عطل آخر","Diğer","صف الأعراض بدقة؛ التشخيص النهائي بعد الفحص.","Belirtileri açıklayın; kesin teşhis inceleme sonrası."]
];
const json=(v,s=200)=>Response.json(v,{status:s});
const row=(text,callback_data)=>[{text,callback_data}];
const langButtons=[row("العربية 🇸🇾","lang:ar"),row("Türkçe 🇹🇷","lang:tr")];
export default {async fetch(req,env){
 const url=new URL(req.url);
 if(req.method==="GET"&&url.pathname==="/")return new Response("ŞADI FIX | Smart Mobile Service — online",{headers:{"Content-Type":"text/plain; charset=utf-8"}});
 if(!env.BOT_TOKEN||!env.WEBHOOK_SECRET||!env.ADMIN_CHAT_ID)return json({error:"Configuration required"},503);
 const api=async(method,data)=>{const r=await fetch("https://api.telegram.org/bot"+env.BOT_TOKEN+"/"+method,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});const j=await r.json();if(!r.ok||!j.ok)throw Error("Telegram API failed");return j.result;};
 if(req.method==="POST"&&url.pathname==="/setup"){
 if(!env.SETUP_SECRET||req.headers.get("Authorization")!=="Bearer "+env.SETUP_SECRET)return json({error:"Unauthorized"},403);
 try{await api("setWebhook",{url:url.origin+"/webhook",secret_token:env.WEBHOOK_SECRET,allowed_updates:["message","callback_query"]});return json({connected:true});}catch{return json({connected:false},502);}
 }
 if(req.method!=="POST"||url.pathname!=="/webhook")return json({error:"Not found"},404);
 if(req.headers.get("X-Telegram-Bot-Api-Secret-Token")!==env.WEBHOOK_SECRET)return json({error:"Unauthorized"},403);
 try{
 const u=await req.json(),q=u.callback_query,m=q?.message||u.message;
 if(!m||m.chat.type!=="private")return json({ok:true});
 const id=m.chat.id;
 const send=(text,buttons=[])=>api("sendMessage",{chat_id:id,text,reply_markup:{inline_keyboard:buttons}});
 if(q){
 await api("answerCallbackQuery",{callback_query_id:q.id});
 const [action,lang,b,s]=String(q.data||"").split(":");
 const ar=lang==="ar",L=(a,t)=>ar?a:t;
 if(!["ar","tr"].includes(lang))return json({ok:true});
 if(action==="lang")await send(L("اختر ماركة الجهاز","Telefon markasını seçin"),brands.map((x,i)=>row(x,"brand:"+lang+":"+i)));
 else if(action==="brand"&&brands[b])await send(L("اختر العطل","Arızayı seçin"),svc.map(x=>row(x[ar?1:2],"service:"+lang+":"+b+":"+x[0])));
 else if(action==="service"&&brands[b]){
 const item=svc.find(x=>x[0]===s);if(!item)return json({ok:true});
 let prices={};try{prices=JSON.parse(env.PRICES_JSON||"{}")}catch{}
 const p=prices[brands[b]+":"+s];
 await send(brands[b]+" | "+item[ar?1:2]+"\n\n"+item[ar?3:4]+"\n\n"+(typeof p==="string"?L("تقدير أولي: ","Tahmini fiyat: ")+p+" TL":L("السعر بعد تحديد الموديل والفحص.","Model ve inceleme sonrası fiyat."))+"\n\n"+L("اختر طريقة التسليم","Teslimat seçin"),[row(L("📦 كارجو","📦 Kargo"),"cargo:"+lang+":"+b+":"+s),row(L("🏪 المركز","🏪 Servis"),"shop:"+lang+":"+b+":"+s)]);
 }else if(["cargo","shop"].includes(action)&&brands[b]&&svc.some(x=>x[0]===s)){
 const prefix="/repair "+lang+" "+b+" "+s+" "+action+" ";
 await send(L("أرسل الطلب بالصيغة التالية مع الموديل ووصف العطل. لا ترسل كلمات مرور أو بيانات حساسة.\n\n","Model ve arızayı aşağıdaki biçimde yazın. Şifre veya hassas bilgi göndermeyin.\n\n")+prefix+L("iPhone 14 | وصف العطل","iPhone 14 | Arıza açıklaması"));
 }
 }else{
 const t=String(m.text||"").trim();
 if(t.startsWith("/repair ")){
 const match=t.match(/^\/repair (ar|tr) (\d+) ([a-z]+) (cargo|shop) (.{5,1000})$/s);
 if(!match||!brands[match[2]]||!svc.some(x=>x[0]===match[3]))await send("طلب غير مكتمل / Eksik talep",langButtons);
 else{
 const ref="SF-"+u.update_id;
 await api("sendMessage",{chat_id:env.ADMIN_CHAT_ID,text:"ŞADI FIX — "+ref+"\nTelegram ID: "+id+"\n"+brands[match[2]]+" | "+match[3]+" | "+match[4]+"\n"+match[5]});
 await send("تم إرسال طلبك للفني / Talebiniz teknisyene iletildi.\n"+ref+"\nالسعر النهائي بعد الموافقة / Kesin fiyat onay sonrası.",langButtons);
 }
 }else if(m.photo)await send("الصور غير محفوظة في النسخة التجريبية. صف العطل نصياً. / Fotoğraf kaydı henüz aktif değil.",langButtons);
 else await send("ŞADI FIX 🛠\nجهازك بأيدٍ خبيرة | Cihazınız emin ellerde\nاختر اللغة / Dil seçin",langButtons);
 }
 return json({ok:true});
 }catch{return json({error:"Temporary error"},502);}
}};
