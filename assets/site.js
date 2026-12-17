// Release repo that holds the Windows and Linux builds as GitHub Release assets.
const REPO = "TomSomerville/sol-conflict-releases";

const GUNS = [
  ["lancer", "Lancer"], ["kestrel", "Kestrel"], ["breacher", "Breacher"],
  ["longshot", "Longshot"], ["hammer", "Hammer"], ["arc_repeater", "Arc Repeater"],
  ["arc_pistol", "Arc Pistol"], ["thorn", "Thorn"], ["nova", "Nova"],
  ["halberd", "Halberd"],
];

document.getElementById("yr").textContent = new Date().getFullYear();

// The 24 tick marks round the outer ring, every sixth one longer, as in the game's TitleDecor.
const ticks = document.getElementById("ticks");
for (let k = 0; k < 24; k++) {
  const a = k * Math.PI * 2 / 24, r1 = 288, r2 = k % 6 ? 296 : 306;
  const l = document.createElementNS("http://www.w3.org/2000/svg", "line");
  l.setAttribute("x1", (Math.cos(a) * r1).toFixed(1)); l.setAttribute("y1", (Math.sin(a) * r1).toFixed(1));
  l.setAttribute("x2", (Math.cos(a) * r2).toFixed(1)); l.setAttribute("y2", (Math.sin(a) * r2).toFixed(1));
  ticks.append(l);
}

// The top bar stays hidden on the title screen, like the game, and slides in once you scroll past.
const nav = document.getElementById("nav");
new IntersectionObserver(([e]) => nav.classList.toggle("on", !e.isIntersecting), { threshold: 0.15 })
  .observe(document.querySelector(".title-screen .menu"));
// The Download link in the top bar goes straight to the file once we know it.
const navDl = nav.querySelector(".nav-dl");

const grid = document.getElementById("guns");
for (const [file, name] of GUNS) {
  const fig = document.createElement("figure");
  const img = document.createElement("img");
  img.src = `assets/img/gun-${file}.webp`;
  img.alt = name;
  img.loading = "lazy";
  const cap = document.createElement("figcaption");
  cap.textContent = name;
  const num = document.createElement("span");
  num.textContent = String(grid.children.length + 1).padStart(2, "0");
  cap.append(num);
  fig.className = "clip";
  fig.append(img, cap);
  grid.append(fig);
}

function fmtSize(bytes) {
  return bytes >= 1e9 ? (bytes / 1e9).toFixed(2) + " GB" : Math.round(bytes / 1e6) + " MB";
}

// Pick the Windows download from a release's assets: a .zip (or .exe) whose name
// mentions windows/win64 if there is one, otherwise the first .zip or .exe.
function pickAsset(assets) {
  const bin = assets.filter(a => /\.(zip|exe|7z)$/i.test(a.name));
  return bin.find(a => /win/i.test(a.name)) || bin[0];
}

// The Linux build is a .tar.gz whose name mentions linux.
function pickLinux(assets) {
  return assets.find(a => /linux/i.test(a.name) && /\.(tar\.gz|tgz|zip)$/i.test(a.name));
}

// Minimal, safe markdown for release notes: headings, bullets, bold, inline code.
function renderNotes(md) {
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/`(.+?)`/g, "<code>$1</code>");
  let html = "", inList = false;
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trim();
    const li = line.match(/^[-*]\s+(.*)/);
    if (li) { if (!inList) { html += "<ul>"; inList = true; } html += `<li>${inline(li[1])}</li>`; continue; }
    if (inList) { html += "</ul>"; inList = false; }
    const h = line.match(/^#{1,6}\s+(.*)/);
    if (h) html += `<h4>${inline(h[1])}</h4>`;
    else if (line) html += `<p>${inline(line)}</p>`;
  }
  if (inList) html += "</ul>";
  return html;
}

async function loadRelease() {
  const notes = document.getElementById("notes");
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!r.ok) throw new Error(r.status);
    const rel = await r.json();
    const asset = pickAsset(rel.assets || []);
    const date = new Date(rel.published_at).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
    const version = rel.tag_name || rel.name;

    const lin = pickLinux(rel.assets || []);
    if (asset) {
      document.getElementById("dl-btn").href = asset.browser_download_url;
      document.getElementById("dl-win-meta").textContent = `Windows 10/11, 64-bit · ${fmtSize(asset.size)}`;
    }
    if (lin) {
      document.getElementById("dl-linux").href = lin.browser_download_url;
      document.getElementById("dl-lin-meta").textContent = `Linux & Steam Deck · ${fmtSize(lin.size)}`;
    }
    // The top bar's Download goes straight to the build for the visitor's own system.
    const onLinux = /linux|x11|cros/i.test(navigator.userAgent) && !/android/i.test(navigator.userAgent);
    const mine = onLinux ? (lin || asset) : (asset || lin);
    if (mine) navDl.href = mine.browser_download_url;
    document.getElementById("dl-sub").textContent = version;
    document.getElementById("dl-meta").textContent = `Free · Released ${date}`;
    document.getElementById("ver").textContent = version;

    notes.innerHTML =
      `<h3>${version.replace(/</g, "&lt;")}</h3><p class="date">${date}</p>` +
      (rel.body ? renderNotes(rel.body) : "<p>No notes for this release.</p>") +
      `<p><a href="${rel.html_url}">View on GitHub</a></p>`;
  } catch (e) {
    // No release yet, or the API is rate limited: the button still points at /releases/latest.
    notes.innerHTML = `<p class="sub">See <a href="https://github.com/${REPO}/releases">all releases on GitHub</a>.</p>`;
  }
}
loadRelease();
