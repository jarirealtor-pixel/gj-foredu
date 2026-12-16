// 광고 접속 기록 (부정클릭 방지) — 접속 IP를 서버에서 읽어 상담접수 Apps Script로 전달
const EP = "https://script.google.com/macros/s/AKfycbxWzAwM7iIVnSmjOpAm5roO4OpLE_RKDX-rBACcwdmNBoXsg8YnDLuXwXFx-otNaL97pQ/exec";
const KEY = "fd-adhit-7c41";
let ready = false; // Apps Script에 adHit_가 추가됐는지 확인된 뒤에만 기록을 보냄 (그 전엔 상담신청으로 잘못 저장되는 것 방지)
const cut = (v, n) => String(v == null ? "" : v).slice(0, n);

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ n: 0 });
  let b = req.body || {};
  if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  const ip = cut((req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.headers["x-real-ip"] || "", 45);
  const form = new URLSearchParams({
    event: "ad_hit", key: KEY, ip,
    ua: cut(req.headers["user-agent"], 200),
    site: cut(b.site, 40), did: cut(b.did, 40), q: cut(b.q, 60),
    media: cut(b.media, 20), grp: cut(b.grp, 60), path: cut(b.path, 60), local: cut(b.local, 4),
  });
  try {
    if (!ready) {
      const pr = await fetch(EP + "?action=adhit_ping", { redirect: "follow" });
      ready = (await pr.text()).indexOf("adhit-ok") >= 0;
      if (!ready) return res.status(200).json({ n: 0, off: 1 });
    }
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(EP, { method: "POST", body: form, redirect: "follow", signal: ctl.signal });
    clearTimeout(t);
    const txt = await r.text(); let j = {};
    try { j = JSON.parse(txt); } catch (e) {}
    return res.status(200).json({ n: Number(j.n) || 0 });
  } catch (e) {
    return res.status(200).json({ n: 0 });
  }
};
