const c=window.AAYUSH_CONFIG||{};const configured=c.SUPABASE_URL?.startsWith("https://")&&c.SUPABASE_ANON_KEY&&!c.SUPABASE_ANON_KEY.includes("PASTE");const db=configured?window.supabase.createClient(c.SUPABASE_URL,c.SUPABASE_ANON_KEY):null;
const $=s=>document.querySelector(s);const status=(id,msg)=>{const e=$("#"+id);if(e)e.textContent=msg;};function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
document.querySelectorAll(".side-link[data-tab]").forEach(b=>b.onclick=()=>{document.querySelectorAll(".side-link[data-tab]").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll(".tab-panel").forEach(x=>x.classList.add("hidden"));$("#tab-"+b.dataset.tab).classList.remove("hidden");if(b.dataset.tab==="employees")refreshEmployees();else if(b.dataset.tab!=="overview")refresh(b.dataset.tab);});
function showSession(session){$("#login-panel").classList.toggle("hidden",!!session);$("#dashboard").classList.toggle("hidden",!session);$("#logout").classList.toggle("hidden",!session);$("#admin-state").textContent=session?"Signed in":"Not signed in";if(session)refresh("profile");}
async function init(){if(!db){status("login-status","Setup required: add your Supabase URL and anon key in config.js, then follow SETUP.md.");return;}const {data}=await db.auth.getSession();showSession(data.session);db.auth.onAuthStateChange((_e,s)=>showSession(s));}
$("#login-form").onsubmit=async e=>{e.preventDefault();if(!db)return;const f=Object.fromEntries(new FormData(e.target));const {error}=await db.auth.signInWithPassword({email:f.email,password:f.password});status("login-status",error?error.message:"Signed in.");};
$("#logout").onclick=async()=>{await db.auth.signOut();showSession(null);};
$("#profile-form").onsubmit=async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));v.id=1;const {error}=await db.from("site_profile").upsert(v);status("profile-status",error?error.message:"Company profile saved.");};
const forms=[["industry","industries",["title","description"]],["team","team",["name","designation","bio"]],["news","news",["title","body"]]];
forms.forEach(([prefix,table,fields])=>{$("#"+prefix+"-form").onsubmit=async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));const id=v.id;delete v.id;let q=id?db.from(table).update(v).eq("id",id):db.from(table).insert(v);const {error}=await q;status(prefix+"-status",error?error.message:"Saved successfully.");e.target.reset();await refresh(table);};});
async function refresh(which){if(!db)return;const map={profile:"site_profile",industries:"industries",team:"team",news:"news",enquiries:"enquiries"};const table=map[which];if(!table)return;const {data,error}=await db.from(table).select("*").order("created_at",{ascending:false});if(error){const target=$("#"+which+"-admin");if(target)target.textContent=error.message;return;}
 if(which==="profile"){const f=$("#profile-form");if(data?.[0])Object.entries(data[0]).forEach(([k,v])=>{if(f.elements[k])f.elements[k].value=v??"";});return;}
 const target=$("#"+which+"-admin");if(!target)return;if(which==="enquiries"){target.innerHTML=(data||[]).map(x=>`<article class="managed-item"><div><b>${esc(x.name)}</b><p>${esc(x.email)} · ${esc(x.phone||"")}</p><p>${esc(x.message)}</p></div></article>`).join("")||"No enquiries yet.";return;}
 target.innerHTML=(data||[]).map(x=>`<article class="managed-item"><div><b>${esc(x.title||x.name)}</b><p>${esc(x.description||x.designation||x.body||"")}</p></div><div class="item-actions"><button class="edit-btn" data-id="${x.id}">Edit</button><button class="delete-btn" data-id="${x.id}" data-table="${table}">Delete</button></div></article>`).join("")||"No entries yet.";
 target.querySelectorAll(".edit-btn").forEach(b=>b.onclick=()=>{const item=data.find(x=>String(x.id)===b.dataset.id);const form=$(which==="industries"?"#industry-form":which==="team"?"#team-form":"#news-form");Object.entries(item).forEach(([k,v])=>{if(form.elements[k])form.elements[k].value=v??"";});form.scrollIntoView({behavior:"smooth",block:"center"});});
 target.querySelectorAll(".delete-btn").forEach(b=>b.onclick=async()=>{if(confirm("Delete this item?")){await db.from(table).delete().eq("id",b.dataset.id);refresh(which);}});
}

async function employeeAction(body){
 const {data:{session}}=await db.auth.getSession();
 if(!session)throw new Error("Please sign in again.");
 const {data,error}=await db.functions.invoke("employee-access",{
   body,
   headers:{Authorization:"Bearer "+session.access_token}
 });
 if(error)throw new Error(error.message||"Employee function request failed.");
 if(data?.error)throw new Error(data.error);
 return data;
}
$("#employee-form").onsubmit=async e=>{
 e.preventDefault();
 const f=Object.fromEntries(new FormData(e.target));
 const mobile=String(f.mobile||"").replace(/\\D/g,"");
 if(!/^[6-9][0-9]{9}$/.test(mobile)){status("employee-status","Enter a valid 10-digit Indian mobile number.");return;}
 if(String(f.password||"").length<8){status("employee-status","Password must contain at least 8 characters.");return;}
 const btn=e.target.querySelector('button[type="submit"],button:not([type])');
 if(btn)btn.disabled=true;
 status("employee-status","Saving employee details…");
 try{
   const {data:existing,error:findError}=await db.from("employees").select("id").eq("phone",mobile).maybeSingle();
   if(findError)throw findError;
   if(existing)throw new Error("This mobile number is already registered.");
   const {data:emp,error:insertError}=await db.from("employees")
     .insert({full_name:String(f.full_name).trim(),phone:mobile,is_active:true})
     .select("id").single();
   if(insertError)throw insertError;
   status("employee-status","Creating secure login…");
   const out=await employeeAction({op:"provision",employee_id:emp.id,password:f.password});
   status("employee-status",out.message||"Employee login created. Share the temporary password securely.");
   e.target.reset();
   await refreshEmployees();
 }catch(err){
   status("employee-status",err.message||"Could not create employee.");
 }finally{if(btn)btn.disabled=false;}
};
async function refreshEmployees(){
 const target=$("#employees-admin");if(!target||!db)return;
 target.textContent="Loading employees…";
 const {data,error}=await db.from("employees").select("id,full_name,phone,is_active,auth_user_id").order("created_at",{ascending:false});
 if(error){target.textContent="Employee list unavailable: "+error.message;return;}
 target.innerHTML=(data||[]).map(x=>`<article class="managed-item"><div><b>${esc(x.full_name)}</b><p>${esc(x.phone)} · ${x.is_active?"Active":"Inactive"} · ${x.auth_user_id?"Login created":"Login not created"}</p></div></article>`).join("")||"No employees added yet.";
}

init();