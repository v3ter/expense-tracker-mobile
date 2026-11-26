const STORAGE_KEY = "expense-tracker-personal-v1";
const $ = (id) => document.getElementById(id);
const dialog = $("transaction-dialog");
let transactions = loadTransactions();
let currentType = "income";

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
function loadTransactions() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}
function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}
function money(value) {
  return new Intl.NumberFormat("ru-RU", {maximumFractionDigits:2}).format(value) + " ₽";
}
function prettyDate(value) {
  if (!value) return "";
  const [y,m,d] = value.split("-");
  return `${d}.${m}.${y}`;
}
function render() {
  const income = transactions.filter(t => t.type === "income").reduce((s,t) => s + t.amount, 0);
  const expense = transactions.filter(t => t.type === "expense").reduce((s,t) => s + t.amount, 0);
  $("balance").textContent = money(income-expense);
  $("income-total").textContent = money(income);
  $("expense-total").textContent = money(expense);

  const filter = $("filter").value;
  const visible = [...transactions]
    .filter(t => filter === "all" || t.type === filter)
    .sort((a,b) => b.date.localeCompare(a.date) || b.createdAt-a.createdAt);
  $("transactions").innerHTML = "";
  $("empty-state").hidden = visible.length > 0;
  for (const t of visible) {
    const row = document.createElement("div");
    row.className = "transaction";
    const icon = document.createElement("div");
    icon.className = `tx-icon ${t.type}`;
    icon.textContent = t.type === "income" ? "↙" : "↗";
    const main = document.createElement("div");
    main.className = "tx-main";
    const title = document.createElement("div");
    title.className = "tx-title";
    title.textContent = t.description || t.category;
    const meta = document.createElement("div");
    meta.className = "tx-meta";
    meta.textContent = `${t.category} · ${prettyDate(t.date)}`;
    main.append(title, meta);
    const right = document.createElement("div");
    right.className = "tx-right";
    const amount = document.createElement("div");
    amount.className = `tx-amount ${t.type}`;
    amount.textContent = `${t.type === "income" ? "+" : "−"}${money(t.amount)}`;
    const del = document.createElement("button");
    del.className = "delete-btn";
    del.type = "button";
    del.textContent = "Удалить";
    del.setAttribute("aria-label", "Удалить операцию");
    del.addEventListener("click", () => {
      if (confirm("Удалить эту операцию?")) {
        transactions = transactions.filter(item => item.id !== t.id);
        saveTransactions(); render();
      }
    });
    right.append(amount, del);
    row.append(icon, main, right);
    $("transactions").append(row);
  }
  renderStats();
}
function renderStats() {
  const totals = {};
  transactions.filter(t => t.type === "expense").forEach(t => {
    totals[t.category] = (totals[t.category] || 0) + t.amount;
  });
  const entries = Object.entries(totals).sort((a,b) => b[1]-a[1]);
  const total = entries.reduce((s,entry) => s+entry[1], 0);
  $("category-stats").innerHTML = "";
  if (!entries.length) {
    const note = document.createElement("div");
    note.className = "no-stats";
    note.textContent = "Добавь расходы, чтобы увидеть статистику.";
    $("category-stats").append(note);
    return;
  }
  entries.forEach(([category,amount]) => {
    const row = document.createElement("div");
    row.className = "category-row";
    const name = document.createElement("span");
    name.className = "category-name";
    name.textContent = category;
    const value = document.createElement("span");
    value.className = "category-amount";
    value.textContent = money(amount);
    const track = document.createElement("div");
    track.className = "bar-track";
    const fill = document.createElement("div");
    fill.className = "bar-fill";
    fill.style.width = `${total ? amount/total*100 : 0}%`;
    track.append(fill); row.append(name,value,track); $("category-stats").append(row);
  });
}
function openForm(type) {
  currentType = type;
  $("type").value = type;
  $("form-eyebrow").textContent = type === "income" ? "НОВЫЙ ДОХОД" : "НОВЫЙ РАСХОД";
  $("form-title").textContent = type === "income" ? "Добавить доход" : "Добавить расход";
  $("submit-btn").textContent = type === "income" ? "Сохранить доход" : "Сохранить расход";
  const options = [...$("category").options];
  const allowed = type === "income"
    ? ["Зарплата","Подработка","Подарок","Другое"]
    : ["Продукты","Транспорт","Жильё","Развлечения","Здоровье","Покупки","Другое"];
  $("category").value = allowed[0];
  options.forEach(option => option.hidden = !allowed.includes(option.value));
  $("amount").value = "";
  $("description").value = "";
  $("date").value = today();
  $("form-error").textContent = "";
  dialog.showModal();
  $("amount").focus();
}
$("open-income").addEventListener("click", () => openForm("income"));
$("open-expense").addEventListener("click", () => openForm("expense"));
$("close-dialog").addEventListener("click", () => dialog.close());
$("filter").addEventListener("change", render);
$("transaction-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const amount = Number($("amount").value);
  if (!Number.isFinite(amount) || amount <= 0) {
    $("form-error").textContent = "Укажи сумму больше нуля.";
    return;
  }
  const date = $("date").value;
  if (!date) {
    $("form-error").textContent = "Выбери дату операции.";
    return;
  }
  transactions.push({
    id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()),
    type: currentType,
    amount,
    category: $("category").value,
    description: $("description").value.trim(),
    date,
    createdAt: Date.now()
  });
  saveTransactions();
  dialog.close();
  render();
});
render();
