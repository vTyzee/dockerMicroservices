// Берём userId из localStorage (если там пусто — ставим пустую строку)
var userId = localStorage.getItem("userId");
if (userId === null) {
  userId = "";
}

// Короткая функция: получить элемент по id
function getEl(id) {
  return document.getElementById(id);
}

// Делаем заголовки для fetch.
// Если userId есть — добавим x-user-id.
// Content-Type нужен чтобы сервер понял, что мы отправляем JSON.
function makeHeaders() {
  var headers = {
    "Content-Type": "application/json"
  };

  if (userId !== "") {
    headers["x-user-id"] = userId;
  }

  return headers;
}

// -------------------- AUTH --------------------

async function reg() {
  var email = getEl("email").value;
  var pass = getEl("pass").value;

  var response = await fetch("/api/users/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: email,
      password: pass
    })
  });
// 123 тест
  var data = await response.json();

  if (data.error) {
    alert(data.error);
  } else {
    alert("registered");
  }
}

async function login() {
  var email = getEl("email").value;
  var pass = getEl("pass").value;

  var response = await fetch("/api/users/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: email,
      password: pass
    })
  });

  var data = await response.json();

  if (data.error) {
    alert(data.error);
    return;
  }

  // сохраняем userId
  userId = data.userId;
  localStorage.setItem("userId", userId);

  // показываем userId на экране
  getEl("who").textContent = "userId = " + userId;

  // запускаем стрим чата
  startStream();
}

// -------------------- DOCS --------------------

async function createDoc() {
  var title = getEl("title").value;
  var content = getEl("content").value;

  var response = await fetch("/api/docs/documents", {
    method: "POST",
    headers: makeHeaders(),
    body: JSON.stringify({
      title: title,
      content: content
    })
  });

  var data = await response.json();
  getEl("docs").textContent = JSON.stringify(data, null, 2);
}

async function loadDocs() {
  var response = await fetch("/api/docs/documents", {
    method: "GET",
    headers: makeHeaders()
  });

  var data = await response.json();
  getEl("docs").textContent = JSON.stringify(data, null, 2);
}

// -------------------- CHAT --------------------

async function sendMsg() {
  var text = getEl("msg").value;

  await fetch("/api/chat/messages", {
    method: "POST",
    headers: makeHeaders(),
    body: JSON.stringify({
      text: text
    })
  });

  // очистим поле
  getEl("msg").value = "";
}

// SSE (live stream)
var es = null;

function startStream() {
  if (userId === "") {
    return;
  }

  // закрываем прошлый стрим, чтобы не было двух
  if (es !== null) {
    es.close();
  }

  var url = "/api/chat/stream?userId=" + encodeURIComponent(userId);
  es = new EventSource(url);

  es.onmessage = function (event) {
    getEl("chat").textContent = getEl("chat").textContent + event.data + "\n";
  };
}

// Если userId уже был сохранён (например после обновления страницы),
// покажем его и сразу запустим стрим.
if (userId !== "") {
  getEl("who").textContent = "userId = " + userId;
  startStream();
}

// Чтобы кнопки в HTML работали (onclick вызывает эти имена)
window.reg = reg;
window.login = login;
window.createDoc = createDoc;
window.loadDocs = loadDocs;
window.sendMsg = sendMsg;