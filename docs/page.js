const $ = (id) => document.getElementById(id);
const el = (tag, text, cls) => Object.assign(document.createElement(tag), { textContent: text ?? "", className: cls ?? "" });

function names(box, found, truth) {
  box.replaceChildren();
  if (!found.length) box.append(el("p", "Nothing", "none"));
  else {
    const ul = el("ul");
    for (const n of found.slice(0, 6)) { const li = el("li"); li.append(el("code", n)); ul.append(li); }
    if (found.length > 6) ul.append(el("li", `and ${found.length - 6} more`));
    box.append(ul);
  }
  const missed = truth.filter((t) => !found.includes(t)).length;
  if (missed) box.append(el("p", `Misses ${missed} hidden link${missed > 1 ? "s" : ""}`, "verdict bad"));
}

function agent(box, q) {
  box.replaceChildren();
  const ul = el("ul", "", "evidence");
  const add = (c, prefix) => {
    const li = el("li");
    li.append(el("code", c.object));
    if (prefix) li.append(el("p", prefix, "verdict"));
    li.append(el("p", c.reason));
    const code = el("p"); code.append(el("code", c.code)); li.append(code);
    const link = el("a", c.place); link.href = c.url; li.append(link);
    ul.append(li);
  };
  q.links.forEach((c) => add(c));
  q.unsure.forEach((c) => add(c, "Can't tell from this code"));
  if (ul.children.length) box.append(ul); else box.append(el("p", "Nothing", "none"));

  const said = [...new Set([...q.map, ...q.links.map((c) => c.object)])];
  const missed = q.truth.filter((t) => !said.includes(t)).length;
  const wrong = q.links.filter((c) => !q.truth.includes(c.object) && !q.map.includes(c.object)).length;
  const extra = q.unsure.filter((c) => !q.unsureTruth.includes(c.object)).length;
  if (missed) box.append(el("p", `Misses ${missed} hidden link`, "verdict bad"));
  if (wrong) box.append(el("p", `${wrong} false alarm`, "verdict bad"));
  if (!missed && !wrong) box.append(el("p", extra ? "Every link is right, with an unneeded warning" : "Matches the answer key", "verdict good"));
}

function show(q) {
  $("context").textContent = q.newClass ? `This class does not exist yet. ${q.newClass} Who would pick it up?` : q.why;
  names($("text"), q.text, q.truth);
  names($("map"), q.map, q.truth);
  agent($("agent"), q);
}

fetch("data.json").then((r) => r.json()).then(({ questions }) => {
  for (const [label, test] of [["Existing classes", (q) => !q.newClass], ["Classes someone might add", (q) => q.newClass]]) {
    const group = document.createElement("optgroup");
    group.label = label;
    for (const q of questions.filter(test)) group.append(new Option(q.target, q.id));
    $("pick").append(group);
  }
  const pick = () => show(questions.find((q) => q.id === $("pick").value));
  $("pick").addEventListener("change", pick);
  pick();
}).catch(() => { $("context").textContent = "The results could not be loaded. Reload the page, or open data.json in the repository."; });
