const categories = ["Food","Transport","Shopping","Bills","Health","Education","Entertainment","Salary","Freelance","Other"];
const icons = {"Food":"◉","Transport":"↗","Shopping":"▣","Bills":"⌁","Health":"✚","Education":"▤","Entertainment":"♫","Salary":"↙","Freelance":"✦","Other":"•"};
const defaultData = {
  transactions:[
    {id:1,description:"Monthly salary",type:"income",category:"Salary",amount:25000,date:new Date().toISOString().slice(0,10),recurring:false},
    {id:2,description:"Grocery shopping",type:"expense",category:"Food",amount:1250,date:new Date().toISOString().slice(0,10),recurring:false},
    {id:3,description:"Bus pass",type:"expense",category:"Transport",amount:600,date:new Date().toISOString().slice(0,10),recurring:false},
    {id:4,description:"Online course",type:"expense",category:"Education",amount:899,date:new Date().toISOString().slice(0,10),recurring:false}
  ],
  budgets:{Food:4000,Transport:1500,Shopping:2500,Bills:2000,Health:1000,Education:2500,Entertainment:1200,Other:1000},
  goals:[{id:1,name:"Emergency fund",target:15000,saved:4500},{id:2,name:"New laptop",target:50000,saved:12000}]
};
let data;
try{data=JSON.parse(localStorage.getItem("spendwiseData"))||defaultData;}catch(e){data=defaultData;}
let editingId=null;
const $=id=>document.getElementById(id);
const money=value=>"₹"+Number(value||0).toLocaleString("en-IN",{maximumFractionDigits:2});
const today=new Date().toISOString().slice(0,10);
$("today").textContent=new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
$("transactionDate").value=today;

function save(){localStorage.setItem("spendwiseData",JSON.stringify(data));}
function total(type){return data.transactions.filter(t=>t.type===type).reduce((sum,t)=>sum+Number(t.amount),0);}
function spentBy(category){return data.transactions.filter(t=>t.type==="expense"&&t.category===category).reduce((sum,t)=>sum+Number(t.amount),0);}
function fillCategories(select){select.innerHTML="";categories.forEach(c=>{let option=document.createElement("option");option.value=c;option.textContent=c;select.appendChild(option);});}
fillCategories($("transactionCategory"));fillCategories($("budgetCategory"));
function refreshCategoryFilter(){let select=$("categoryFilter");select.innerHTML='<option value="all">All categories</option>';categories.forEach(c=>{let o=document.createElement("option");o.value=c;o.textContent=c;select.appendChild(o);});}
refreshCategoryFilter();

function progressHtml(value,target){let percent=target>0?Math.min(value/target*100,100):0;return `<div class="track"><div class="fill ${value>target?"over":""}" style="width:${percent}%"></div></div>`;}
function renderStats(){
  $("balance").textContent=money(total("income")-total("expense"));
  $("income").textContent=money(total("income"));
  $("spent").textContent=money(total("expense"));
  $("budgetTotal").textContent=money(Object.values(data.budgets).reduce((a,b)=>a+Number(b),0));
  let expenses=data.transactions.filter(t=>t.type==="expense");
  let group={};expenses.forEach(t=>group[t.category]=(group[t.category]||0)+Number(t.amount));
  let top=Object.entries(group).sort((a,b)=>b[1]-a[1])[0];
  $("topCategory").textContent=top?top[0]:"—";
  $("averageExpense").textContent=money(expenses.length?total("expense")/expenses.length:0);
  $("savingRate").textContent=(total("income")?Math.round((total("income")-total("expense"))/total("income")*100):0)+"%";
}
function renderChart(){
  let months=[];for(let i=5;i>=0;i--){let d=new Date();d.setDate(1);d.setMonth(d.getMonth()-i);months.push({key:d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"),name:d.toLocaleDateString("en",{month:"short"}),income:0,expense:0});}
  data.transactions.forEach(t=>{let m=months.find(x=>x.key===t.date.slice(0,7));if(m)m[t.type]+=Number(t.amount);});
  let max=Math.max(1,...months.map(m=>Math.max(m.income,m.expense)));
  $("cashChart").innerHTML=months.map(m=>`<div class="month-bars"><div class="bar income" title="Income ${money(m.income)}" style="height:${Math.max(3,m.income/max*82)}%"></div><div class="bar expense" title="Expense ${money(m.expense)}" style="height:${Math.max(3,m.expense/max*82)}%"></div><span class="month-label">${m.name}</span></div>`).join("");
}
function renderBudgets(){
  let entries=Object.entries(data.budgets);
  $("budgetPreview").innerHTML=entries.slice(0,5).map(([cat,limit])=>{let spent=spentBy(cat);return `<div class="progress-row"><div class="progress-title"><span>${cat}</span><span>${money(spent)} / ${money(limit)}</span></div>${progressHtml(spent,limit)}</div>`;}).join("")||'<p class="empty">No budgets set.</p>';
  $("budgetList").innerHTML=entries.map(([cat,limit])=>{let spent=spentBy(cat);return `<div class="budget-card"><h3>${cat}</h3><p>${money(spent)} spent from ${money(limit)}</p><div class="progress-title"><span>${Math.round(limit?spent/limit*100:0)}% used</span><span>${money(Math.max(0,limit-spent))} left</span></div>${progressHtml(spent,limit)}<button class="action-btn" data-budget="${cat}">Edit</button><button class="action-btn" data-remove-budget="${cat}">Remove</button></div>`;}).join("")||'<p class="empty">Add your first budget above.</p>';
}
function renderTransactions(){
  let query=$("searchInput").value.toLowerCase(),type=$("typeFilter").value,cat=$("categoryFilter").value;
  let list=data.transactions.filter(t=>(t.description+" "+t.category).toLowerCase().includes(query)&&(type==="all"||t.type===type)&&(cat==="all"||t.category===cat)).sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
  $("transactionRows").innerHTML=list.map(t=>`<tr><td>${escapeHtml(t.description)}</td><td>${t.category}</td><td>${t.date}</td><td><span class="type-pill ${t.type}">${t.type}</span></td><td class="right ${t.type==="income"?"positive":"negative"}">${t.type==="income"?"+":"−"}${money(t.amount)}</td><td><button class="action-btn" data-edit="${t.id}">Edit</button><button class="action-btn" data-delete="${t.id}">Delete</button></td></tr>`).join("")||'<tr><td colspan="6" class="empty">No matching transactions.</td></tr>';
  $("transactionCount").textContent=list.length+" transaction(s)";
  $("recentList").innerHTML=data.transactions.slice().sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id).slice(0,5).map(t=>transactionItem(t)).join("")||'<p class="empty">No transactions yet.</p>';
}
function transactionItem(t){return `<div class="transaction-item"><div class="transaction-icon">${icons[t.category]||"•"}</div><div class="transaction-info"><strong>${escapeHtml(t.description)}</strong><small>${t.category} · ${t.date}</small></div><span class="amount ${t.type==="income"?"positive":"negative"}">${t.type==="income"?"+":"−"}${money(t.amount)}</span></div>`;}
function renderGoals(){
  $("goalPreview").innerHTML=data.goals.slice(0,4).map(g=>`<div class="goal-item"><div class="progress-title"><span>◎ ${escapeHtml(g.name)}</span><span>${Math.round(g.saved/g.target*100)}%</span></div>${progressHtml(g.saved,g.target)}<small>${money(g.saved)} saved of ${money(g.target)}</small></div>`).join("")||'<p class="empty">Create a savings goal.</p>';
  $("goalList").innerHTML=data.goals.map(g=>`<div class="goal-card"><h3>${escapeHtml(g.name)}</h3><p>${money(g.saved)} saved of ${money(g.target)}</p><div class="progress-title"><span>${Math.min(100,Math.round(g.saved/g.target*100))}% complete</span><span>${money(Math.max(0,g.target-g.saved))} to go</span></div>${progressHtml(g.saved,g.target)}<div style="margin-top:12px"><button class="action-btn" data-add-saved="${g.id}">＋ Add savings</button><button class="action-btn" data-delete-goal="${g.id}">Delete</button></div></div>`).join("")||'<p class="empty">No goals yet. Add one above.</p>';
}
function renderAnalytics(){
  let group={};data.transactions.filter(t=>t.type==="expense").forEach(t=>group[t.category]=(group[t.category]||0)+Number(t.amount));
  let entries=Object.entries(group).sort((a,b)=>b[1]-a[1]),max=Math.max(1,...entries.map(x=>x[1]));
  $("categoryChart").innerHTML=entries.map(([cat,val])=>`<div class="category-row"><span>${cat}</span><div class="track"><div class="fill" style="width:${val/max*100}%"></div></div><strong>${money(val)}</strong></div>`).join("")||'<p class="empty">Add expenses to see category analytics.</p>';
  let income=total("income"),expense=total("expense");
  $("smartTip").textContent=income===0?"Add income and expense transactions to see your spending insights.":expense>income?"Your expenses are higher than your income. Review your budget and reduce non-essential spending.":expense/income>.75?"You have used more than 75% of your income. Check your category budgets before your next purchase.":"Your expenses are within your income. Consider adding some of your remaining balance to a savings goal.";
}
function renderAll(){renderStats();renderChart();renderBudgets();renderTransactions();renderGoals();renderAnalytics();save();}
function escapeHtml(text){return String(text).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function showToast(message){$("toast").textContent=message;$("toast").classList.remove("hidden");setTimeout(()=>$("toast").classList.add("hidden"),2200);}
function openModal(id=null){
  editingId=id;$("transactionForm").reset();$("transactionDate").value=today;
  if(id!==null){let t=data.transactions.find(x=>x.id===id);if(!t)return;$("modalTitle").textContent="Edit transaction";$("description").value=t.description;$("transactionType").value=t.type;$("amount").value=t.amount;$("transactionCategory").value=t.category;$("transactionDate").value=t.date;$("recurring").checked=t.recurring;}
  else $("modalTitle").textContent="Add transaction";
  $("transactionModal").classList.remove("hidden");
}
function closeModal(){$("transactionModal").classList.add("hidden");}
$("openAdd").onclick=()=>openModal();$("openAdd2").onclick=()=>openModal();$("closeModal").onclick=closeModal;
$("transactionModal").addEventListener("click",e=>{if(e.target===$("transactionModal"))closeModal();});
$("transactionForm").addEventListener("submit",e=>{
  e.preventDefault();let item={id:editingId||Date.now(),description:$("description").value.trim(),type:$("transactionType").value,amount:Number($("amount").value),category:$("transactionCategory").value,date:$("transactionDate").value,recurring:$("recurring").checked};
  if(!item.description||item.amount<=0)return;
  if(editingId!==null){data.transactions=data.transactions.map(t=>t.id===editingId?item:t);}else data.transactions.push(item);
  closeModal();renderAll();showToast(editingId!==null?"Transaction updated":"Transaction added");editingId=null;
});
$("budgetForm").addEventListener("submit",e=>{e.preventDefault();let cat=$("budgetCategory").value,amount=Number($("budgetAmount").value);if(amount>0){data.budgets[cat]=amount;$("budgetAmount").value="";renderAll();showToast("Budget saved");}});
$("goalForm").addEventListener("submit",e=>{e.preventDefault();let name=$("goalName").value.trim(),target=Number($("goalTarget").value),saved=Number($("goalSaved").value);if(name&&target>0&&saved>=0){data.goals.push({id:Date.now(),name,target,saved});$("goalForm").reset();renderAll();showToast("Savings goal added");}});
document.addEventListener("click",e=>{
  let b=e.target.closest("button");if(!b)return;
  if(b.dataset.page)showPage(b.dataset.page);
  if(b.dataset.go)showPage(b.dataset.go);
  if(b.dataset.edit)openModal(Number(b.dataset.edit));
  if(b.dataset.delete){if(confirm("Delete this transaction?")){data.transactions=data.transactions.filter(t=>t.id!==Number(b.dataset.delete));renderAll();showToast("Transaction deleted");}}
  if(b.dataset.budget){let cat=b.dataset.budget;$("budgetCategory").value=cat;$("budgetAmount").value=data.budgets[cat];$("budgetAmount").focus();}
  if(b.dataset.removeBudget){delete data.budgets[b.dataset.removeBudget];renderAll();showToast("Budget removed");}
  if(b.dataset.addSaved){let goal=data.goals.find(g=>g.id===Number(b.dataset.addSaved));let amount=Number(prompt("How much did you save? (₹)"));if(goal&&amount>0){goal.saved+=amount;renderAll();showToast("Savings updated");}}
  if(b.dataset.deleteGoal){if(confirm("Delete this savings goal?")){data.goals=data.goals.filter(g=>g.id!==Number(b.dataset.deleteGoal));renderAll();}}
});
function showPage(page){
  document.querySelectorAll(".page").forEach(p=>p.classList.add("hidden"));
  $(page+"Page").classList.remove("hidden");
  document.querySelectorAll(".nav[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
  $("pageTitle").textContent=page.charAt(0).toUpperCase()+page.slice(1);
}
document.querySelectorAll(".nav[data-page]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
$("searchInput").addEventListener("input",renderTransactions);$("typeFilter").addEventListener("change",renderTransactions);$("categoryFilter").addEventListener("change",renderTransactions);
$("themeBtn").addEventListener("click",()=>{document.body.classList.toggle("light");localStorage.setItem("spendwiseTheme",document.body.classList.contains("light")?"light":"dark");});
if(localStorage.getItem("spendwiseTheme")==="light")document.body.classList.add("light");
$("exportBtn").addEventListener("click",()=>{
  let rows=[["Description","Type","Category","Amount","Date","Recurring"],...data.transactions.map(t=>[t.description,t.type,t.category,t.amount,t.date,t.recurring?"Yes":"No"])];
  let csv=rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\n");
  let file=new Blob([csv],{type:"text/csv"}),url=URL.createObjectURL(file),a=document.createElement("a");a.href=url;a.download="spendwise-transactions.csv";a.click();URL.revokeObjectURL(url);showToast("CSV exported");
});
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.go)));
renderAll();
