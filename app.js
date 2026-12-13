import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// 1. Create a free project at https://supabase.com
// 2. In Project Settings > API, copy the Project URL and anon/public key below.
const SUPABASE_URL = "https://naskgfalybhntljazjyc.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_72cJJAAQwBppWTDCNSnr5w_oYTKi4pB";

const configured = SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("YOUR_") && !SUPABASE_ANON_KEY.includes("YOUR_");
const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const $ = (selector) => document.querySelector(selector);
const views = ["welcome-view", "auth-view", "app-view"];
let currentUser = null;
let habits = [];
let entries = [];
let activeHabit = null;
let selectedDate = dateKey(new Date());
let calendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let authMode = "register";
let toastTimer;

function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function parseDate(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function todayKey() { return dateKey(new Date()); }
function prettyDate(key, options = { weekday: "long", day: "numeric", month: "long", year: "numeric" }) {
  return parseDate(key).toLocaleDateString(undefined, options);
}
function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}
function showView(name) {
  views.forEach(id => $(`#${id}`).classList.add("hidden"));
  $(`#${name}-view`).classList.remove("hidden");
}
function setAuthMode(mode) {
  authMode = mode;
  $("#name-field").classList.toggle("hidden", mode !== "register");
  $("#auth-eyebrow").textContent = mode === "register" ? "YOUR SPACE STARTS HERE" : "WELCOME BACK";
  $("#auth-title").textContent = mode === "register" ? "Create your account." : "Good to see you again.";
  $("#auth-subtitle").textContent = mode === "register" ? "A few details, then you're ready to begin." : "Log in to pick up where you left off.";
  $("#auth-submit").textContent = mode === "register" ? "Create account" : "Log in";
  $("#auth-switch").innerHTML = mode === "register"
    ? 'Already have an account? <button type="button" data-view="login">Log in</button>'
    : 'New to Daymark? <button type="button" data-view="register">Create an account</button>';
  showView("auth");
}
function requireConfig() {
  if (configured) return true;
  showToast("Add your Supabase URL and public key in app.js first.");
  return false;
}
async function loadApp() {
  if (!supabase || !currentUser) return;
  const [habitResult, entryResult] = await Promise.all([
    supabase.from("habits").select("*").order("created_at", { ascending: true }),
    supabase.from("habit_entries").select("*").order("entry_date", { ascending: false })
  ]);
  if (habitResult.error || entryResult.error) {
    showToast(habitResult.error?.message || entryResult.error?.message || "Could not load your data.");
    return;
  }
  habits = habitResult.data || [];
  entries = entryResult.data || [];
  $("#user-greeting").textContent = currentUser.user_metadata?.full_name || currentUser.email;
  $("#dashboard-title").textContent = `Hello${currentUser.user_metadata?.full_name ? `, ${currentUser.user_metadata.full_name.split(" ")[0]}` : ""}.`;
  $("#today-label").textContent = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }).toUpperCase();
  renderDashboard();
  showView("app");
  showDashboard();
}
function showDashboard() {
  activeHabit = null;
  $("#dashboard-screen").classList.remove("hidden");
  $("#habit-screen").classList.add("hidden");
}
function getHabitEntries(habitId) {
  return entries.filter(entry => entry.habit_id === habitId);
}
function streakFor(habitId) {
  const days = new Set(getHabitEntries(habitId).filter(e => e.checked_in).map(e => e.entry_date));
  let cursor = parseDate(todayKey());
  if (!days.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let count = 0;
  while (days.has(dateKey(cursor))) {
    count++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}
function renderDashboard() {
  const today = todayKey();
  const total = entries.filter(e => e.checked_in).length;
  const checkedToday = entries.filter(e => e.entry_date === today && e.checked_in).length;
  $("#active-count").textContent = habits.length;
  $("#today-count").textContent = checkedToday;
  $("#total-count").textContent = total;
  $("#habit-count-label").textContent = `${habits.length} ${habits.length === 1 ? "habit" : "habits"}`;
  $("#empty-state").classList.toggle("hidden", habits.length > 0);
  $("#habits-grid").innerHTML = habits.map((habit, index) => {
    const list = getHabitEntries(habit.id);
    const streak = streakFor(habit.id);
    const didToday = list.some(e => e.entry_date === today && e.checked_in);
    return `<article class="habit-card" tabindex="0" role="button" data-habit="${habit.id}" aria-label="Open ${escapeHtml(habit.name)}">
      <div class="card-top"><span class="card-index">${String(index + 1).padStart(2, "0")}</span><span class="card-streak">${streak} day${streak === 1 ? "" : "s"} streak</span></div>
      <h3>${escapeHtml(habit.name)}</h3><p>${escapeHtml(habit.description || "A little progress, one day at a time.")}</p>
      <div class="card-bottom"><span>${didToday ? "Checked in today" : "Your next check-in awaits"}</span><span class="card-arrow">→</span></div>
    </article>`;
  }).join("");
  $("#habits-grid").classList.toggle("hidden", habits.length === 0);
}
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}
function openHabit(id) {
  activeHabit = habits.find(h => h.id === id);
  if (!activeHabit) return;
  selectedDate = todayKey();
  calendarMonth = new Date();
  calendarMonth.setDate(1);
  $("#dashboard-screen").classList.add("hidden");
  $("#habit-screen").classList.remove("hidden");
  $("#habit-title").textContent = activeHabit.name;
  $("#habit-description").textContent = activeHabit.description || "Your space to reflect, record and keep going.";
  renderHabit();
}
function renderHabit() {
  if (!activeHabit) return;
  $("#habit-streak").textContent = streakFor(activeHabit.id);
  $("#journal-date-title").textContent = selectedDate === todayKey() ? "Today" : prettyDate(selectedDate, { weekday: "long", day: "numeric", month: "long" });
  const entry = getHabitEntries(activeHabit.id).find(e => e.entry_date === selectedDate);
  $("#entry-notes").value = entry?.notes || "";
  const checked = Boolean(entry?.checked_in);
  $("#entry-status").textContent = checked ? "Checked in" : "Not checked in";
  $("#entry-status").classList.toggle("done", checked);
  $("#check-in").classList.toggle("hidden", selectedDate !== todayKey() || checked);
  $("#save-hint").textContent = entry ? "You can update this entry at any time." : "Your entry is saved when you press save.";
  renderCalendar();
  renderHistory();
}
function renderCalendar() {
  const year = calendarMonth.getFullYear(), month = calendarMonth.getMonth();
  $("#calendar-month").textContent = calendarMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const firstDay = new Date(year, month, 1);
  const offset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = todayKey();
  const monthIsFuture = dateKey(new Date(year, month, 1)) > dateKey(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  let html = "";
  for (let i = 0; i < offset; i++) html += '<span></span>';
  for (let day = 1; day <= daysInMonth; day++) {
    const key = dateKey(new Date(year, month, day));
    const hasEntry = getHabitEntries(activeHabit.id).some(e => e.entry_date === key && (e.checked_in || e.notes));
    const disabled = key > today;
    html += `<button class="calendar-day ${key === selectedDate ? "selected" : ""} ${hasEntry ? "has-entry" : ""}" data-date="${key}" ${disabled ? "disabled" : ""} aria-label="${prettyDate(key)}">${day}</button>`;
  }
  $("#calendar-days").innerHTML = html;
  $("#prev-month").disabled = false;
  $("#next-month").disabled = monthIsFuture || (year === new Date().getFullYear() && month === new Date().getMonth());
  $("#next-month").style.opacity = $("#next-month").disabled ? ".3" : "1";
}
function renderHistory() {
  const list = getHabitEntries(activeHabit.id).filter(e => e.checked_in || e.notes).sort((a,b) => b.entry_date.localeCompare(a.entry_date));
  $("#entry-history").innerHTML = list.length ? list.slice(0, 12).map(entry => `
    <button class="history-item" data-date="${entry.entry_date}">
      <span class="history-date">${prettyDate(entry.entry_date, { day: "numeric", month: "short", year: "numeric" })}</span>
      <span class="history-text">${escapeHtml(entry.notes || (entry.checked_in ? "Checked in. No notes added." : "No notes."))}</span>
    </button>`).join("") : '<div class="history-empty">Your entries will appear here as you build your routine.</div>';
}
async function saveEntry(checkIn = false) {
  if (!activeHabit) return;
  const date = selectedDate;
  if (date > todayKey()) return showToast("You can't add an entry for a future date.");
  const notes = $("#entry-notes").value.trim();
  const existing = getHabitEntries(activeHabit.id).find(e => e.entry_date === date);
  const payload = {
    habit_id: activeHabit.id,
    user_id: currentUser.id,
    entry_date: date,
    notes,
    checked_in: Boolean(checkIn || existing?.checked_in)
  };
  const result = await supabase.from("habit_entries").upsert(payload, { onConflict: "habit_id,entry_date" }).select().single();
  if (result.error) return showToast(result.error.message);
  const index = entries.findIndex(e => e.id === result.data.id);
  if (index >= 0) entries[index] = result.data; else entries.push(result.data);
  showToast(checkIn ? "Today's check-in is saved." : "Your notes have been saved.");
  renderHabit();
  renderDashboard();
}
async function createHabit(event) {
  event.preventDefault();
  const name = $("#habit-name").value.trim();
  const description = $("#habit-description-input").value.trim();
  if (!name) return;
  const { data, error } = await supabase.from("habits").insert({ user_id: currentUser.id, name, description }).select().single();
  if (error) return showToast(error.message);
  habits.push(data);
  $("#habit-dialog").close();
  $("#habit-form").reset();
  renderDashboard();
  openHabit(data.id);
  showToast("Your new habit is ready.");
}
async function deleteHabit() {
  if (!activeHabit || !confirm(`Delete "${activeHabit.name}" and all its journal entries? This cannot be undone.`)) return;
  const { error } = await supabase.from("habits").delete().eq("id", activeHabit.id);
  if (error) return showToast(error.message);
  habits = habits.filter(h => h.id !== activeHabit.id);
  entries = entries.filter(e => e.habit_id !== activeHabit.id);
  renderDashboard();
  showDashboard();
  showToast("Habit deleted.");
}

document.addEventListener("click", event => {
  const viewButton = event.target.closest("[data-view]");
  if (viewButton) {
    const view = viewButton.dataset.view;
    if (view === "register" || view === "login") setAuthMode(view);
    else showView("welcome");
    return;
  }
  const habitCard = event.target.closest("[data-habit]");
  if (habitCard) return openHabit(habitCard.dataset.habit);
  const dateButton = event.target.closest("[data-date]");
  if (dateButton && activeHabit) {
    selectedDate = dateButton.dataset.date;
    renderHabit();
    return;
  }
});
document.addEventListener("keydown", event => {
  if ((event.key === "Enter" || event.key === " ") && event.target.matches(".habit-card")) {
    event.preventDefault();
    openHabit(event.target.dataset.habit);
  }
});
$("#auth-form").addEventListener("submit", async event => {
  event.preventDefault();
  if (!requireConfig()) return;
  const email = $("#email").value.trim();
  const password = $("#password").value;
  $("#auth-submit").disabled = true;
  try {
    if (authMode === "register") {
      const fullName = $("#full-name").value.trim();
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
      if (error) throw error;
      if (data.session) {
        currentUser = data.user;
        await loadApp();
      } else {
        showToast("Account created. Check your email to confirm, then log in.");
        setAuthMode("login");
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      currentUser = data.user;
      await loadApp();
    }
  } catch (error) { showToast(error.message); }
  finally { $("#auth-submit").disabled = false; }
});
$("#logout-button").addEventListener("click", async () => {
  await supabase.auth.signOut();
  currentUser = null; habits = []; entries = [];
  showView("welcome");
});
$("#new-habit-button").addEventListener("click", () => $("#habit-dialog").showModal());
$("#empty-add-button").addEventListener("click", () => $("#habit-dialog").showModal());
$("#close-habit-dialog").addEventListener("click", () => $("#habit-dialog").close());
$("#habit-form").addEventListener("submit", createHabit);
$("#back-dashboard").addEventListener("click", showDashboard);
$("#save-entry").addEventListener("click", () => saveEntry(false));
$("#check-in").addEventListener("click", () => saveEntry(true));
$("#prev-month").addEventListener("click", () => { calendarMonth.setMonth(calendarMonth.getMonth() - 1); renderCalendar(); });
$("#next-month").addEventListener("click", () => { calendarMonth.setMonth(calendarMonth.getMonth() + 1); renderCalendar(); });
$("#delete-habit").addEventListener("click", deleteHabit);
$("[data-action='dashboard']").addEventListener("click", event => { event.preventDefault(); showDashboard(); });

if (supabase) {
  const { data: { session } } = await supabase.auth.getSession();
  if (session) {
    currentUser = session.user;
    await loadApp();
  } else showView("welcome");
  supabase.auth.onAuthStateChange((_event, session) => {
    if (!session) { currentUser = null; showView("welcome"); }
  });
} else {
  showView("welcome");
  console.info("Daymark setup needed: add your Supabase project URL and anon key in app.js.");
}
