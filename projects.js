(function () {
  "use strict";

  const exhibit = document.getElementById("exhibit");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const experiments = exhibit.querySelectorAll(".experiment");
  const close = exhibit.querySelector("header button");
  let raceFrame, gridTimer;

  document.querySelectorAll(".proj__media").forEach(cover => {
    const project = cover.closest(".proj");
    const name = cover.querySelector("canvas").dataset.pattern;
    cover.addEventListener("click", () => {
      exhibit.querySelector("h2").textContent = project.querySelector("h3").textContent;
      exhibit.querySelector("footer").replaceChildren(project.querySelector(".proj__cta").cloneNode(true));
      experiments.forEach(panel => { panel.hidden = panel.id !== name; });
      exhibit.showModal();
      exhibit.scrollTop = 0;
    });
  });
  close.addEventListener("click", () => exhibit.close());
  exhibit.addEventListener("close", () => {
    cancelAnimationFrame(raceFrame);
    stopAgents();
    prepareRace();
  });

  const harness = document.getElementById("harness");
  const task = harness.querySelector("select");
  const start = harness.querySelector("button");
  const lanes = Array.from("ABCDE", name => {
    const lane = document.createElement("div");
    const track = document.createElement("span");
    const result = document.createElement("b");
    lane.append("Agent " + name, track, result);
    harness.querySelector(".lanes").append(lane);
    return { name, track, result };
  });
  const fixtures = [
    [[2.2, 7], [1.8, 6], [2.6, 8], [3.1, 7], [2, 4]],
    [[3.2, 5], [2.8, 8], [1.5, 3], [2.4, 7], [2, 6]],
    [[2.6, 6], [1.7, 5], [2.1, 7], [1.9, 8], [3.2, 7]]
  ];
  function prepareRace() {
    cancelAnimationFrame(raceFrame);
    lanes.forEach(({ track, result }) => {
      track.style.setProperty("--level", 0);
      result.textContent = "Ready";
    });
    harness.querySelector("output").textContent = "Arrange → Act → Score / 8 hidden tests";
    start.disabled = false;
  }
  task.addEventListener("change", prepareRace);
  start.addEventListener("click", () => {
    const fixture = fixtures[task.selectedIndex];
    const begin = performance.now();
    start.disabled = true;
    harness.querySelector("output").textContent = "Running in five simulated containers…";
    function advance(now) {
      const elapsed = motion.matches ? Infinity : (now - begin) / 1000;
      let finished = true;
      lanes.forEach(({ track, result }, i) => {
        const [seconds, passed] = fixture[i];
        const level = Math.min(1, elapsed / seconds);
        track.style.setProperty("--level", level);
        result.textContent = level < 1 ? Math.floor(level * 100) + "%" : `${seconds}s · ${passed}/8`;
        if (level < 1) finished = false;
      });
      if (!finished) raceFrame = requestAnimationFrame(advance);
      else {
        const best = fixture.findIndex(([, passed]) => passed === 8);
        harness.querySelector("output").textContent = `Agent ${lanes[best].name} passed all 8 tests in ${fixture[best][0]}s.`;
        start.disabled = false;
      }
    }
    advance(begin);
  });
  prepareRace();

  const moments = document.getElementById("moments");
  const slides = [
    ["I generated over 50,000 synthetic prompts shaped to match production traffic.", "50K+", "Synthetic prompts", "Explain why the shape of the data matters."],
    ["I fine-tuned a 0.6B-parameter Qwen3 model for real-time prompt completion.", "0.6B", "Parameters", "Introduce the constraint: finish before the user types."],
    ["Copilot prompt completion reached more than three million users.", "3M+", "People reached", "Close with the scale of the rollout."]
  ];
  let slide = 0;
  const [previous, compose, next] = moments.querySelectorAll("button");
  function showSlide(built) {
    const [source, figure, title, cue] = slides[slide];
    moments.querySelector(".source p").textContent = source;
    moments.querySelector(".slide small").textContent = `0${slide + 1} / 03`;
    moments.querySelector(".slide strong").textContent = figure;
    moments.querySelector(".slide p").textContent = title;
    moments.classList.toggle("built", built);
    compose.textContent = built ? "View source" : "Build slide";
    moments.querySelector("output").textContent = built ? "Speaker cue / " + cue : `Source note ${slide + 1} of 3`;
  }
  previous.addEventListener("click", () => { slide = (slide + slides.length - 1) % slides.length; showSlide(false); });
  next.addEventListener("click", () => { slide = (slide + 1) % slides.length; showSlide(false); });
  compose.addEventListener("click", () => showSlide(!moments.classList.contains("built")));
  showSlide(false);

  const radar = document.getElementById("radar");
  const nodes = radar.querySelectorAll(".network button");
  const categories = radar.querySelectorAll(".controls button");
  const tools = [
    [["Copilot", "Suggest the next edit."], ["Cursor", "Edit across files."], ["Codex", "Delegate a coding task."], ["Claude Code", "Work from a terminal."]],
    [["Grammarly", "Check tone and grammar."], ["Notion AI", "Summarize workspace notes."], ["DeepL", "Translate a draft."], ["ChatGPT", "Brainstorm an outline."]],
    [["Figma", "Explore interface ideas."], ["Canva", "Assemble a presentation."], ["Firefly", "Explore image variations."], ["Framer", "Prototype a website."]]
  ];
  function selectCategory(index) {
    categories.forEach((button, i) => button.setAttribute("aria-pressed", String(index === i)));
    radar.querySelector(".network b").textContent = categories[index].textContent;
    nodes.forEach((node, i) => {
      const [label, detail] = tools[index][i];
      node.textContent = label;
      node.setAttribute("aria-pressed", "false");
      node.onclick = () => {
        nodes.forEach(button => button.setAttribute("aria-pressed", String(button === node)));
        radar.querySelector("output").textContent = `${label} / ${detail}`;
      };
      if (!motion.matches) node.animate([{ opacity: 0, scale: ".65" }, { opacity: 1, scale: "1" }], { duration: 350, delay: i * 65, fill: "backwards" });
    });
    radar.querySelector("output").textContent = "04 matches / select a node";
  }
  categories.forEach((button, i) => button.addEventListener("click", () => selectCategory(i)));
  selectCategory(0);

  const grid = document.getElementById("grid");
  const board = grid.querySelector("canvas");
  const ctx = board.getContext("2d");
  const [run, step, reset] = grid.querySelectorAll("button");
  const columns = 20, rows = 10, cell = board.width / columns;
  let agents, reward, turns;
  function drawGrid() {
    ctx.clearRect(0, 0, board.width, board.height);
    ctx.fillStyle = "#18353a";
    for (let i = 0; i < columns; i++) {
      for (let j = 0; j < rows; j++) ctx.fillRect(i * cell, j * cell, cell - 2, cell - 2);
    }
    ctx.fillStyle = "#fff8c7";
    ctx.fillRect(reward.x * cell + 6, reward.y * cell + 6, cell - 14, cell - 14);
    agents.forEach(({ trail }, i) => {
      ctx.fillStyle = i ? "#ff7a68" : "#66fa94";
      trail.forEach(({ x, y }, index) => {
        ctx.globalAlpha = 1 - index * .14;
        ctx.fillRect(x * cell, y * cell, cell - 2, cell - 2);
      });
      ctx.globalAlpha = 1;
    });
    grid.querySelector("output").textContent = `Step ${turns} / Mint ${agents[0].score} : ${agents[1].score} Coral / Target ${reward.x + 1}, ${reward.y + 1}`;
  }
  function advanceAgents() {
    turns++;
    let found = false;
    agents.forEach(({ trail }, i) => {
      let { x, y } = trail[0];
      const dx = Math.sign(reward.x - x), dy = Math.sign(reward.y - y);
      if (dx && (!dy || i === 0)) x += dx;
      else y += dy;
      trail.unshift({ x, y });
      if (trail.length > 6) trail.pop();
      if (x === reward.x && y === reward.y) {
        agents[i].score++;
        found = true;
      }
    });
    if (found) reward = { x: (reward.x + 11) % columns, y: (reward.y + 7) % rows };
    drawGrid();
  }
  function stopAgents() {
    clearInterval(gridTimer);
    gridTimer = null;
    run.textContent = "Run";
  }
  function resetGrid() {
    stopAgents();
    agents = [{ trail: [{ x: 2, y: 2 }], score: 0 }, { trail: [{ x: 17, y: 7 }], score: 0 }];
    reward = { x: 12, y: 3 };
    turns = 0;
    drawGrid();
  }
  run.addEventListener("click", () => {
    if (gridTimer) stopAgents();
    else {
      gridTimer = setInterval(advanceAgents, 220);
      run.textContent = "Pause";
    }
  });
  step.addEventListener("click", () => { stopAgents(); advanceAgents(); });
  reset.addEventListener("click", resetGrid);
  board.addEventListener("click", event => {
    reward.x = Math.min(columns - 1, Math.floor(event.offsetX / board.clientWidth * columns));
    reward.y = Math.min(rows - 1, Math.floor(event.offsetY / board.clientHeight * rows));
    drawGrid();
  });
  board.addEventListener("keydown", event => {
    const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!direction) return;
    event.preventDefault();
    reward.x = (reward.x + direction[0] + columns) % columns;
    reward.y = (reward.y + direction[1] + rows) % rows;
    drawGrid();
  });
  resetGrid();
})();
