/* ======================== CATEGORY CONFIG ======================== */
const catCfg = {
    Electronics:{ icon:"fa-microchip",   color:"#818CF8" },
    Food:       { icon:"fa-mug-hot",     color:"#A3E635" },
    Sports:     { icon:"fa-dumbbell",    color:"#38BDF8" },
    Health:     { icon:"fa-heart-pulse", color:"#FB7185" },
    Home:       { icon:"fa-house",       color:"#FBBF24" },
    Travel:     { icon:"fa-suitcase",    color:"#C084FC" },
    Stationery: { icon:"fa-pen-fancy",   color:"#34D399" },
    Fashion:    { icon:"fa-shirt",       color:"#F472B6" },
    Books:      { icon:"fa-book",        color:"#60A5FA" },
    Other:      { icon:"fa-box",         color:"#94A3B8" },
};

/* ======================== DEFAULT PRODUCTS ======================== */
function getDefaultProducts() {
    return [
        { id:1,  name:"Wireless Headphones", price:59,  value:88, category:"Electronics" },
        { id:2,  name:"Organic Coffee Beans", price:24, value:72, category:"Food" },
        { id:3,  name:"Running Shoes",        price:89, value:95, category:"Sports" },
        { id:4,  name:"Smart Watch",           price:149,value:92, category:"Electronics" },
        { id:5,  name:"Yoga Mat",              price:35, value:65, category:"Sports" },
        { id:6,  name:"Bluetooth Speaker",     price:45, value:78, category:"Electronics" },
        { id:7,  name:"Premium Notebook",      price:18, value:55, category:"Stationery" },
        { id:8,  name:"Protein Powder",        price:42, value:70, category:"Health" },
        { id:9,  name:"Kindle Reader",         price:99, value:90, category:"Electronics" },
        { id:10, name:"Cookware Set",          price:75, value:82, category:"Home" },
        { id:11, name:"Desk Lamp",             price:32, value:60, category:"Home" },
        { id:12, name:"Water Bottle",          price:15, value:45, category:"Sports" },
        { id:13, name:"Backpack",              price:55, value:76, category:"Travel" },
        { id:14, name:"Scented Candles",       price:22, value:50, category:"Home" },
        { id:15, name:"Fitness Tracker",       price:68, value:85, category:"Health" },
    ];
}

/* ======================== STATE ======================== */
let products = getDefaultProducts();
let nextId = 16;
let budget = 200;
let filter = "All";
let dpRes = null;
let grRes = null;
let barChartObj = null;
let curveChartObj = null;

/* ======================== ALGORITHMS ======================== */

// 0/1 Knapsack — Dynamic Programming (optimal)
function knapsackDP(items, W) {
    const n = items.length;
    if (n === 0) return { maxVal:0, items:[], cost:0, time:0, table:[new Int32Array(W+1)], cpx:"O(0)" };
    const dp = [];
    for (let i = 0; i <= n; i++) dp[i] = new Int32Array(W + 1);

    const t0 = performance.now();
    for (let i = 1; i <= n; i++) {
        const p = items[i - 1].price;
        const v = items[i - 1].value;
        for (let w = 0; w <= W; w++) {
            dp[i][w] = p <= w
                ? Math.max(dp[i - 1][w], dp[i - 1][w - p] + v)
                : dp[i - 1][w];
        }
    }
    const sel = [];
    let w = W;
    for (let i = n; i > 0; i--) {
        if (dp[i][w] !== dp[i - 1][w]) {
            sel.push(items[i - 1]);
            w -= items[i - 1].price;
        }
    }
    const t1 = performance.now();
    return {
        maxVal: dp[n][W],
        items: sel.reverse(),
        cost: sel.reduce((s, it) => s + it.price, 0),
        time: t1 - t0,
        table: dp,
        cpx: `O(${n}\u00D7${W}) = ${(n+1)*(W+1)} cells`
    };
}

// Greedy by value/price ratio
function knapsackGreedy(items, W) {
    const t0 = performance.now();
    const sorted = [...items].sort((a, b) => (b.value / b.price) - (a.value / a.price));
    const sel = [];
    let cost = 0, val = 0;
    for (const it of sorted) {
        if (cost + it.price <= W) {
            sel.push(it);
            cost += it.price;
            val += it.value;
        }
    }
    const t1 = performance.now();
    return {
        maxVal: val,
        items: sel,
        cost,
        time: t1 - t0,
        cpx: `O(${items.length} log ${items.length})`
    };
}

/* ======================== UI RENDERING ======================== */

function renderTabs() {
    const cats = ["All", ...new Set(products.map(p => p.category))];
    document.getElementById("filterTabs").innerHTML = cats.map(c =>
        `<button class="ftab${c === filter ? ' on' : ''}" onclick="setFilter('${c}')">${c}</button>`
    ).join("");
}

function renderProducts() {
    const list = filter === "All" ? products : products.filter(p => p.category === filter);
    const dpIds = dpRes ? new Set(dpRes.items.map(i => i.id)) : new Set();
    const grIds = grRes ? new Set(grRes.items.map(i => i.id)) : new Set();

    document.getElementById("itemCount").textContent = products.length + " item" + (products.length !== 1 ? "s" : "");

    if (list.length === 0) {
        document.getElementById("productGrid").innerHTML =
            `<div class="empty-state col-span-full">
                <i class="fas fa-box-open block"></i>
                <p class="text-sm">No products yet. Add some products to get started!</p>
                <button class="btn-add mt-4" onclick="openAddModal()"><i class="fas fa-plus mr-1"></i>Add Product</button>
            </div>`;
        return;
    }

    document.getElementById("productGrid").innerHTML = list.map(p => {
        const c = catCfg[p.category] || catCfg["Other"];
        const ratio = (p.value / Math.max(p.price, 1)).toFixed(2);
        const inDP = dpIds.has(p.id);
        const inGR = grIds.has(p.id);
        let cls = "product-card";
        if (inDP && inGR) cls += " sel-both";
        else if (inDP) cls += " sel-dp";
        else if (inGR) cls += " sel-greedy";

        const dot = (inDP || inGR)
            ? `<div class="sel-dot" style="background:${inDP && inGR ? 'var(--accent)' : inDP ? 'var(--dp)' : 'var(--greedy)'}"><i class="fas fa-check" style="font-size:9px"></i></div>` : "";

        return `<div class="${cls}" id="pc-${p.id}">
            <div class="scan-flash"></div>
            <button class="del-btn" onclick="removeProduct(${p.id})" title="Remove product" aria-label="Remove ${p.name}"><i class="fas fa-xmark"></i></button>
            ${dot}
            <div class="flex items-center gap-1.5 mb-1.5 mt-1">
                <span class="cat-badge" style="background:${c.color}18;color:${c.color}"><i class="fas ${c.icon}" style="font-size:8px"></i> ${p.category}</span>
            </div>
            <h4 class="font-semibold text-[13px] mb-2 leading-snug" style="min-height:34px">${p.name}</h4>
            <div class="flex justify-between items-baseline mb-1.5">
                <span class="font-bold font-display text-base" style="color:var(--accent)">$${p.price}</span>
                <span class="text-[10px] text-[var(--muted)]">Ratio ${ratio}</span>
            </div>
            <div class="flex justify-between mb-0.5"><span class="text-[10px] text-[var(--muted)]">Value</span><span class="text-[10px] font-bold">${p.value}</span></div>
            <div class="vbar"><div class="vbar-fill" style="width:${p.value}%;background:linear-gradient(90deg,${c.color},${c.color}88)"></div></div>
        </div>`;
    }).join("");
}

function renderPanel(id, res, type) {
    const col = type === "dp" ? "var(--dp)" : "var(--greedy)";
    const bg = type === "dp" ? "var(--dp-dim)" : "var(--greedy-dim)";
    const pct = budget > 0 ? ((res.cost / budget) * 100).toFixed(1) : "0.0";

    document.getElementById(id).innerHTML = `
        <div class="grid grid-cols-3 gap-2 mb-3">
            <div class="text-center p-2.5 rounded-lg" style="background:${bg}">
                <div class="text-xl font-bold font-display" style="color:${col}">${res.maxVal}</div>
                <div class="text-[10px] text-[var(--muted)]">Total Value</div>
            </div>
            <div class="text-center p-2.5 rounded-lg" style="background:${bg}">
                <div class="text-xl font-bold font-display" style="color:${col}">$${res.cost}</div>
                <div class="text-[10px] text-[var(--muted)]">Total Cost</div>
            </div>
            <div class="text-center p-2.5 rounded-lg" style="background:${bg}">
                <div class="text-xl font-bold font-display" style="color:${col}">${res.items.length}</div>
                <div class="text-[10px] text-[var(--muted)]">Items</div>
            </div>
        </div>
        <div class="mb-3">
            <div class="flex justify-between text-[10px] mb-1">
                <span class="text-[var(--muted)]">Budget Usage</span>
                <span style="color:${col}">${pct}%</span>
            </div>
            <div class="h-1.5 rounded-full" style="background:var(--border)">
                <div class="h-full rounded-full" style="width:${Math.min(parseFloat(pct),100)}%;background:${col};transition:width .8s"></div>
            </div>
        </div>
        <div class="space-y-1 max-h-48 overflow-y-auto pr-1">
            ${res.items.length === 0 ? '<div class="text-xs text-[var(--muted)] text-center py-4">No items fit the budget</div>' :
            res.items.map((it, i) => {
                const cc = catCfg[it.category] || catCfg["Other"];
                return `<div class="cart-item" style="animation:fadeUp .3s ease ${i * 60}ms both">
                    <div class="flex items-center gap-2">
                        <span class="w-5 h-5 rounded-full flex items-center justify-center" style="background:${cc.color}18;color:${cc.color};font-size:9px"><i class="fas ${cc.icon}"></i></span>
                        <span class="text-xs">${it.name}</span>
                    </div>
                    <div class="text-right">
                        <span class="text-xs font-semibold" style="color:${col}">$${it.price}</span>
                        <span class="text-[10px] text-[var(--muted)] ml-1">v${it.value}</span>
                    </div>
                </div>`;
            }).join("")}
        </div>
        <div class="mt-3 pt-2.5 border-t" style="border-color:var(--border)">
            <div class="flex justify-between text-[10px] text-[var(--muted)]"><span>Time</span><span class="font-mono">${res.time.toFixed(3)} ms</span></div>
            <div class="flex justify-between text-[10px] text-[var(--muted)] mt-0.5"><span>Complexity</span><span class="font-mono">${res.cpx}</span></div>
        </div>`;
}

function renderMetrics() {
    if (!dpRes || !grRes) return;
    const gap = dpRes.maxVal - grRes.maxVal;
    const gapPct = dpRes.maxVal > 0 ? ((gap / dpRes.maxVal) * 100).toFixed(1) : "0.0";
    const winner = gap > 0 ? "DP" : gap === 0 ? "Tie" : "Greedy";
    const dpEff = dpRes.cost > 0 ? ((dpRes.maxVal / dpRes.cost)).toFixed(2) : "0";
    const grEff = grRes.cost > 0 ? ((grRes.maxVal / grRes.cost)).toFixed(2) : "0";

    const metrics = [
        { label:"Optimality Gap", val:`${gapPct}%`, sub: gap > 0 ? `DP gains +${gap} value` : "Both found same value", col: gap > 0 ? "var(--dp)" : "var(--accent)" },
        { label:"Value Winner", val:winner, sub:`DP ${dpRes.maxVal} vs Greedy ${grRes.maxVal}`, col:winner==="DP"?"var(--dp)":winner==="Greedy"?"var(--greedy)":"var(--accent)" },
        { label:"Value / Dollar", val:`${dpEff} / ${grEff}`, sub:"DP / Greedy", col:"var(--accent)" },
        { label:"DP Time", val:`${dpRes.time.toFixed(3)} ms`, sub:dpRes.cpx, col:"var(--dp)" },
        { label:"Greedy Time", val:`${grRes.time.toFixed(3)} ms`, sub:grRes.cpx, col:"var(--greedy)" },
    ];

    document.getElementById("metricsBox").innerHTML = metrics.map(m =>
        `<div class="mcard">
            <div class="text-xl font-bold font-display mb-0.5" style="color:${m.col}">${m.val}</div>
            <div class="text-[11px] font-semibold mb-0.5">${m.label}</div>
            <div class="text-[9px] text-[var(--muted)]">${m.sub}</div>
        </div>`
    ).join("");
}

/* ======================== CHARTS ======================== */

function renderBarChart() {
    const ctx = document.getElementById("barChart").getContext("2d");
    if (barChartObj) barChartObj.destroy();

    barChartObj = new Chart(ctx, {
        type: "bar",
        data: {
            labels: ["Total Value", "Total Cost ($)"],
            datasets: [
                { label:"DP (Optimal)", data:[dpRes.maxVal, dpRes.cost],
                  backgroundColor:"rgba(16,185,129,0.65)", borderColor:"rgba(16,185,129,1)", borderWidth:1, borderRadius:6 },
                { label:"Greedy", data:[grRes.maxVal, grRes.cost],
                  backgroundColor:"rgba(249,115,22,0.65)", borderColor:"rgba(249,115,22,1)", borderWidth:1, borderRadius:6 },
            ]
        },
        options: {
            responsive:true,
            plugins:{ legend:{ labels:{ color:"#7B7F94", font:{family:"DM Sans",size:11} } } },
            scales:{
                x:{ ticks:{color:"#7B7F94",font:{family:"DM Sans",size:11}}, grid:{color:"rgba(42,48,72,0.4)"} },
                y:{ ticks:{color:"#7B7F94",font:{family:"DM Sans",size:11}}, grid:{color:"rgba(42,48,72,0.4)"} }
            }
        }
    });
}

function renderCurveChart() {
    const ctx = document.getElementById("curveChart").getContext("2d");
    if (curveChartObj) curveChartObj.destroy();

    const maxW = budget;
    const step = Math.max(5, Math.floor(maxW / 30));
    const labels = [], dpCurve = [], grCurve = [];
    for (let w = 0; w <= maxW; w += step) {
        labels.push("$" + w);
        dpCurve.push(dpRes.table[products.length][w]);
        grCurve.push(knapsackGreedy(products, w).maxVal);
    }
    if (labels[labels.length - 1] !== "$" + maxW) {
        labels.push("$" + maxW);
        dpCurve.push(dpRes.table[products.length][maxW]);
        grCurve.push(knapsackGreedy(products, maxW).maxVal);
    }

    curveChartObj = new Chart(ctx, {
        type: "line",
        data: {
            labels,
            datasets: [
                { label:"DP (Optimal)", data:dpCurve, borderColor:"rgba(16,185,129,1)",
                  backgroundColor:"rgba(16,185,129,0.08)", fill:true, tension:0.3, pointRadius:2, borderWidth:2 },
                { label:"Greedy", data:grCurve, borderColor:"rgba(249,115,22,1)",
                  backgroundColor:"rgba(249,115,22,0.08)", fill:true, tension:0.3, pointRadius:2, borderWidth:2, borderDash:[5,3] },
            ]
        },
        options: {
            responsive:true,
            plugins:{ legend:{ labels:{color:"#7B7F94",font:{family:"DM Sans",size:11}} } },
            scales:{
                x:{ ticks:{color:"#7B7F94",font:{family:"DM Sans",size:9},maxTicksLimit:12}, grid:{color:"rgba(42,48,72,0.4)"},
                    title:{display:true,text:"Budget ($)",color:"#7B7F94",font:{family:"DM Sans",size:11}} },
                y:{ ticks:{color:"#7B7F94",font:{family:"DM Sans",size:10}}, grid:{color:"rgba(42,48,72,0.4)"},
                    title:{display:true,text:"Max Value",color:"#7B7F94",font:{family:"DM Sans",size:11}} }
            }
        }
    });
}

/* ======================== ACTIONS ======================== */

function setFilter(c) { filter = c; renderTabs(); renderProducts(); }

function setQuickBudget(val) {
    budget = val;
    document.getElementById("budgetSlider").value = val;
    document.getElementById("budgetVal").textContent = "$" + val;
}

function removeProduct(id) {
    products = products.filter(p => p.id !== id);
    dpRes = null; grRes = null;
    document.getElementById("resultsSection").classList.add("hidden");
    if (filter !== "All" && !products.some(p => p.category === filter)) filter = "All";
    renderTabs();
    renderProducts();
    showToast("Product removed from catalog.", "info");
}

function loadDefaults() {
    products = getDefaultProducts();
    nextId = 16;
    dpRes = null; grRes = null;
    filter = "All";
    document.getElementById("resultsSection").classList.add("hidden");
    renderTabs();
    renderProducts();
    showToast("Catalog reset to default products.", "info");
}

function openAddModal() {
    document.getElementById("addModal").classList.add("open");
    document.getElementById("inp-name").focus();
    document.getElementById("formError").classList.add("hidden");
}
function closeAddModal() {
    document.getElementById("addModal").classList.remove("open");
    document.getElementById("addForm").reset();
    document.getElementById("formError").classList.add("hidden");
}

function handleAddProduct(e) {
    e.preventDefault();
    const name = document.getElementById("inp-name").value.trim();
    const price = parseInt(document.getElementById("inp-price").value);
    const value = parseInt(document.getElementById("inp-value").value);
    const category = document.getElementById("inp-cat").value;
    const errEl = document.getElementById("formError");

    if (!name) { showFormError(errEl, "Product name is required."); return; }
    if (!price || price < 1) { showFormError(errEl, "Price must be at least $1."); return; }
    if (!value || value < 1 || value > 100) { showFormError(errEl, "Value must be between 1 and 100."); return; }
    if (!category) { showFormError(errEl, "Please select a category."); return; }
    if (products.length >= 50) { showFormError(errEl, "Maximum 50 products allowed."); return; }

    products.push({ id: nextId++, name, price, value, category });
    dpRes = null; grRes = null;
    document.getElementById("resultsSection").classList.add("hidden");
    closeAddModal();
    renderTabs();
    renderProducts();
    showToast(`"${name}" added to catalog!`, "ok");
}

function showFormError(el, msg) {
    el.textContent = msg;
    el.classList.remove("hidden");
    setTimeout(() => el.classList.add("hidden"), 4000);
}

function openBulkModal() {
    document.getElementById("bulkModal").classList.add("open");
    document.getElementById("bulkText").focus();
    document.getElementById("bulkError").classList.add("hidden");
}
function closeBulkModal() {
    document.getElementById("bulkModal").classList.remove("open");
    document.getElementById("bulkText").value = "";
    document.getElementById("bulkError").classList.add("hidden");
}

function handleBulkImport() {
    const text = document.getElementById("bulkText").value.trim();
    const errEl = document.getElementById("bulkError");
    if (!text) { showFormError(errEl, "Please paste product data."); return; }

    const lines = text.split("\n").filter(l => l.trim());
    const added = [];
    const errors = [];

    for (let i = 0; i < lines.length; i++) {
        const parts = lines[i].split(",").map(s => s.trim());
        if (parts.length < 3) { errors.push(`Line ${i+1}: need Name, Price, Value`); continue; }

        const name = parts[0];
        const price = parseInt(parts[1]);
        const value = parseInt(parts[2]);
        const category = parts[3] || "Other";

        if (!name) { errors.push(`Line ${i+1}: name is empty`); continue; }
        if (isNaN(price) || price < 1) { errors.push(`Line ${i+1}: invalid price`); continue; }
        if (isNaN(value) || value < 1 || value > 100) { errors.push(`Line ${i+1}: value must be 1-100`); continue; }

        added.push({ id: nextId++, name, price, value, category });
    }

    if (products.length + added.length > 50) {
        showFormError(errEl, `Would exceed 50 product limit. Currently ${products.length}, trying to add ${added.length}.`);
        return;
    }

    if (added.length === 0) {
        showFormError(errEl, errors.join(" | ") || "No valid products found.");
        return;
    }

    products.push(...added);
    dpRes = null; grRes = null;
    document.getElementById("resultsSection").classList.add("hidden");
    closeBulkModal();
    renderTabs();
    renderProducts();

    let msg = `Imported ${added.length} product${added.length > 1 ? "s" : ""}!`;
    if (errors.length > 0) msg += ` (${errors.length} line${errors.length > 1 ? "s" : ""} skipped)`;
    showToast(msg, errors.length > 0 ? "info" : "ok");
}

function animateScan() {
    const cards = document.querySelectorAll(".product-card");
    cards.forEach((card, i) => {
        const flash = card.querySelector(".scan-flash");
        if (flash) {
            setTimeout(() => {
                flash.style.animation = "none";
                void flash.offsetWidth; 
                flash.style.animation = "scanLine 0.4s ease forwards";
            }, i * 35);
        }
    });
}

function runAlgorithms() {
    if (products.length === 0) {
        showToast("Add some products first before optimizing!", "err");
        return;
    }

    const btn = document.getElementById("runBtn");
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Optimizing...';

    animateScan();

    setTimeout(() => {
        dpRes = knapsackDP(products, budget);
        grRes = knapsackGreedy(products, budget);

        const sec = document.getElementById("resultsSection");
        sec.classList.remove("hidden");

        renderPanel("dpResult", dpRes, "dp");
        renderPanel("greedyResult", grRes, "greedy");
        renderMetrics();
        renderProducts();
        renderBarChart();
        renderCurveChart();

        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-bolt mr-2"></i>Optimize Cart';

        sec.scrollIntoView({ behavior:"smooth", block:"start" });

        const gap = dpRes.maxVal - grRes.maxVal;
        if (gap > 0) {
            showToast(`DP outperforms Greedy by ${gap} value points (${((gap/dpRes.maxVal)*100).toFixed(1)}% optimality gap).`, "ok");
        } else if (dpRes.maxVal === 0) {
            showToast("Budget too low to afford any item!", "info");
        } else {
            showToast("Both algorithms found the same optimal value!", "ok");
        }
    }, 500);
}

function showToast(msg, type) {
    const box = document.getElementById("toastBox");
    const el = document.createElement("div");
    el.className = "toast " + type;
    const icons = { ok:"fa-check-circle", info:"fa-info-circle", err:"fa-exclamation-circle" };
    const colors = { ok:"var(--dp)", info:"var(--accent)", err:"var(--danger)" };
    el.innerHTML = `<i class="fas ${icons[type]||icons.info}" style="color:${colors[type]||colors.info}"></i><span class="text-sm">${msg}</span>`;
    box.appendChild(el);
    setTimeout(() => {
        el.style.opacity = "0"; el.style.transform = "translateY(16px)"; el.style.transition = "all .3s";
        setTimeout(() => el.remove(), 300);
    }, 4000);
}

/* ======================== KEYBOARD SHORTCUTS ======================== */
document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
        closeAddModal();
        closeBulkModal();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        runAlgorithms();
    }
});

document.getElementById("addModal").addEventListener("click", e => {
    if (e.target === e.currentTarget) closeAddModal();
});
document.getElementById("bulkModal").addEventListener("click", e => {
    if (e.target === e.currentTarget) closeBulkModal();
});

/* ======================== INIT ======================== */
document.addEventListener("DOMContentLoaded", () => {
    const slider = document.getElementById("budgetSlider");
    const display = document.getElementById("budgetVal");
    slider.addEventListener("input", e => {
        budget = parseInt(e.target.value);
        display.textContent = "$" + budget;
    });
    renderTabs();
    renderProducts();
});