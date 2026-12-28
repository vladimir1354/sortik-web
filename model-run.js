
(() => {
  const $ = id => document.getElementById(id);
  // порядок классов модели: [название, категория]
  const C = [["Батарейка","danger"],["Органические отходы","organic"],["Коричневое стекло","glass"],
    ["Картон","paper"],["Одежда","clothes"],["Зелёное стекло","glass"],["Металл","metal"],
    ["Бумага","paper"],["Пластик","plastic"],["Обувь","clothes"],["Прочие отходы","mixed"],["Прозрачное стекло","glass"]];
  const KEY = "sortik_pc_history";;
  let model, history = [];
  try { history = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}

  const icon = k => `<svg class="icon" aria-hidden="true"><use href="#i-${k}"/></svg>`;
  const info = (k, tag) => document.querySelector(`#guide-${k} ${tag}`).textContent;

  function open(html) {
    $("result-heading").textContent = "Результат скана";
    $("sheetBody").innerHTML = html;
    if (!$("sheet").open) $("sheet").showModal();
  }
  function result(x, src) {
    const [name, k] = C[x.i];
    open(`${src ? `<img class="result-art" src="${src}" alt="">` : ""}
      <h3 class="result-title">${name}</h3>
      <p class="result-meta">${info(k,"h2")} · Уверенность ${x.p}%</p>
      <progress class="confidence" value="${x.p}" max="100"></progress>
      <p class="result-tip">${info(k,"p")}</p>
      ${x.p < 60 ? '<p class="notice">Ответ неточный. Снимите предмет ближе и при хорошем свете.</p>' : ""}`);
  }
  function render() {
    const row = (x, n) => `<button class="scan" type="button" data-n="${n}">
      <span class="tile ${C[x.i][1]}">${icon(C[x.i][1])}</span>
      <span><strong>${C[x.i][0]}</strong><small>${info(C[x.i][1],"h2")} · ${x.p}%</small></span>${icon("arrow")}</button>`;
    const empty = '<p class="result-meta">Здесь появятся ваши сканы.</p>';
    $("recentRow").innerHTML = history.slice(0,2).map(row).join("") || empty;
    $("historyBody").innerHTML = history.map(row).join("") || empty;
  }
  ["recentRow","historyBody"].forEach(id => $(id).addEventListener("click", e => {
    const b = e.target.closest("[data-n]");
    if (b) result(history[b.dataset.n]);
  }));

  $("actions").addEventListener("sortik:photo", async e => {
    e.preventDefault();
    if (!model) return open('<p class="result-tip">Модель ещё не загружена. Подождите или проверьте статус вверху страницы.</p>');
    open('<p role="status">Анализируем…</p>');
    const url = URL.createObjectURL(e.detail.file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const out = tf.tidy(() => model.predict(
        tf.browser.fromPixels(img).resizeBilinear([224,224]).toFloat().expandDims(0)));
      const probs = Array.from(await out.data());
      out.dispose();
      const i = probs.indexOf(Math.max(...probs));
      const x = {i, p: Math.round(probs[i] * 100)};
      history = [x, ...history].slice(0, 30);
      try { localStorage.setItem(KEY, JSON.stringify(history)); } catch {}
      // старые записи другого формата не используем
      render();
      result(x, url);
    } catch {
      open('<p class="result-tip">Не удалось обработать фото. Попробуйте другое.</p>');
    }
  });

  history = history.filter(x => C[x.i]);
  render();

  (async () => {
    $("statusText").textContent = "Загрузка модели";
    for (const path of ["./model/model.json", "./model.json"]) {
      try {
        model = await tf.loadGraphModel(path);
        $("statusText").textContent = "Готово к работе";
        return;
      } catch (err) { console.warn(path, err); }
    }
    $("statusText").textContent = "Ошибка модели";
  })();
})();
