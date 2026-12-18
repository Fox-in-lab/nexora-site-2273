import { useEffect, useMemo, useRef, useState } from "react";
import { Upload, Save, Download, Trash2, Sparkles, Check } from "lucide-react";
import { AdminShell } from "../components/admin-shell";
import { sessionHeaders } from "../lib/auth";

/* Fotografias das casas: carregar, a IA sugere a divisão, o nome fica logo pronto e corrige-se aqui. */

type House = { name: string; rooms: string[]; count: number };
type Saved = { id: string; house: string; room: string; name: string; w: number; h: number; size: number; ai_room: string | null; ai_conf: number | null };
type Pending = { key: string; file: File; url: string; data: string; small: string; w: number; h: number; room: string; name: string; nameEdited: boolean; via: string; conf: number; busy: boolean };

const DEFAULT_ROOMS = ["Exterior", "Entrada", "Sala de estar", "Cozinha", "Sala de jantar", "Quarto", "Casa de banho", "Escada", "Varanda ou terraço", "Piscina", "Jardim", "Outro"];
const slug = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "foto";
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

async function api(path: string, init: RequestInit = {}) {
  const r = await fetch(path, {
    ...init,
    credentials: "include",
    headers: { "content-type": "application/json", ...(sessionHeaders() as Record<string, string>), ...(init.headers as Record<string, string>) },
  });
  if (!r.ok) throw new Error((await r.json().catch(() => ({})))?.error ?? "Não foi possível concluir.");
  return r;
}

/* reduz a fotografia no próprio telemóvel antes de enviar */
function shrink(file: File, max: number, q: number): Promise<{ data: string; w: number; h: number }> {
  return new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      c.getContext("2d")!.drawImage(img, 0, 0, w, h);
      ok({ data: c.toDataURL("image/jpeg", q).split(",")[1], w, h });
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => no(new Error("Imagem ilegível"));
    img.src = URL.createObjectURL(file);
  });
}

/* pistas no nome do ficheiro (ex.: IMG_quarto2.jpg) */
const HINTS: [string[], string[]][] = [
  [["quarto", "bedroom", "suite"], ["quarto"]],
  [["wc", "banho", "bath"], ["banho", "wc"]],
  [["cozinha", "kitchen"], ["cozinha"]],
  [["sala", "living"], ["sala"]],
  [["exterior", "fachada", "outside", "jardim", "garden"], ["exterior", "jardim"]],
  [["piscina", "pool"], ["piscina"]],
  [["escada", "stairs"], ["escada"]],
  [["entrada", "hall"], ["entrada"]],
];
function fromFileName(name: string, rooms: string[]) {
  const n = norm(name);
  const exact = rooms.find((r) => n.includes(slug(r)) || n.includes(norm(r)));
  if (exact) return exact;
  for (const [keys, words] of HINTS) if (keys.some((k) => n.includes(k))) {
    const r = rooms.find((x) => words.some((w) => norm(x).includes(w)));
    if (r) return r;
  }
  return null;
}

/* ZIP sem compressão (as JPEG já vêm comprimidas) */
function crc32(b: Uint8Array) {
  let c, crc = ~0;
  for (let i = 0; i < b.length; i++) { c = (crc ^ b[i]) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; crc = (crc >>> 8) ^ c; }
  return ~crc >>> 0;
}
function zip(files: { name: string; data: Uint8Array }[]) {
  const enc = new TextEncoder(), parts: Uint8Array[] = [], central: Uint8Array[] = [];
  let off = 0;
  for (const f of files) {
    const n = enc.encode(f.name), crc = crc32(f.data), h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint32(14, crc, true);
    h.setUint32(18, f.data.length, true); h.setUint32(22, f.data.length, true); h.setUint16(26, n.length, true);
    parts.push(new Uint8Array(h.buffer), n, f.data);
    const d = new DataView(new ArrayBuffer(46));
    d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint16(8, 0x0800, true); d.setUint32(16, crc, true);
    d.setUint32(20, f.data.length, true); d.setUint32(24, f.data.length, true); d.setUint16(28, n.length, true); d.setUint32(42, off, true);
    central.push(new Uint8Array(d.buffer), n);
    off += 30 + n.length + f.data.length;
  }
  const size = central.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(e.buffer)] as BlobPart[], { type: "application/zip" });
}

export default function AdminPhotos() {
  return (
    <AdminShell>
      <Photos />
    </AdminShell>
  );
}

function Photos() {
  const [houses, setHouses] = useState<House[]>([]);
  const [house, setHouse] = useState("");
  const [roomsText, setRoomsText] = useState(DEFAULT_ROOMS.join("\n"));
  const [saved, setSaved] = useState<Saved[]>([]);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [pending, setPending] = useState<Pending[]>([]);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const rooms = useMemo(() => [...new Set(roomsText.split("\n").map((r) => r.trim()).filter(Boolean))], [roomsText]);

  async function loadHouses() {
    try { setHouses(await (await api("/api/photos/houses")).json()); } catch (e) { setNotice((e as Error).message); }
  }
  async function loadSaved(h = house) {
    if (!h) return setSaved([]);
    try {
      const list: Saved[] = await (await api("/api/photos/list?house=" + encodeURIComponent(h))).json();
      setSaved(list);
      for (const p of list) if (!thumbs[p.id])
        api("/api/photos/file/" + p.id).then((r) => r.blob()).then((b) => setThumbs((t) => ({ ...t, [p.id]: URL.createObjectURL(b) }))).catch(() => {});
    } catch (e) { setNotice((e as Error).message); }
  }
  useEffect(() => { void loadHouses(); }, []);
  useEffect(() => { void loadSaved(); }, [house]);

  function pickHouse(name: string) {
    setHouse(name);
    const h = houses.find((x) => x.name === name);
    if (h) setRoomsText(h.rooms.join("\n"));
  }
  async function saveHouse() {
    if (!house.trim()) return setNotice("Escreve primeiro o nome da casa.");
    try { await api("/api/photos/houses", { method: "PUT", body: JSON.stringify({ name: house.trim(), rooms }) }); setNotice("Divisões guardadas para " + house.trim() + "."); void loadHouses(); }
    catch (e) { setNotice((e as Error).message); }
  }

  /* nomes: casa-divisao-01.jpg, a contar com o que já está guardado */
  function names(list: Pending[]) {
    const used = new Set(saved.map((s) => s.name));
    const count: Record<string, number> = {};
    for (const s of saved) count[s.room] = (count[s.room] ?? 0) + 1;
    return list.map((p) => {
      if (p.nameEdited) { used.add(p.name); return p; }
      let n = (count[p.room] ?? 0) + 1, name = "";
      do { name = `${slug(house || "casa")}-${slug(p.room)}-${String(n++).padStart(2, "0")}.jpg`; } while (used.has(name));
      count[p.room] = n - 1; used.add(name);
      return { ...p, name };
    });
  }

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    if (!house.trim()) { setNotice("Escreve primeiro o nome da casa: entra no nome das fotografias."); return; }
    setNotice("");
    const fresh: Pending[] = [];
    for (const file of Array.from(files).filter((f) => f.type.startsWith("image/"))) {
      try {
        const big = await shrink(file, 1600, 0.86), small = await shrink(file, 512, 0.8);
        const hint = fromFileName(file.name, rooms);
        fresh.push({ key: crypto.randomUUID(), file, url: URL.createObjectURL(file), data: big.data, small: small.data, w: big.w, h: big.h,
          room: hint ?? rooms[rooms.length - 1] ?? "Outro", name: "", nameEdited: false, via: hint ? "pelo nome do ficheiro" : "a analisar…", conf: hint ? 0.6 : 0, busy: !hint });
      } catch { /* ignora ficheiros que não abrem */ }
    }
    setPending((old) => names([...old, ...fresh]));
    for (const p of fresh) {
      if (!p.busy) continue;
      try {
        const r = await (await api("/api/photos/classify", { method: "POST", body: JSON.stringify({ image: p.small, rooms }) })).json();
        setPending((old) => names(old.map((x) => (x.key !== p.key ? x : { ...x, busy: false, room: r.room ?? x.room, via: r.room ? r.via : "sem sugestão, escolhe", conf: r.conf ?? 0 }))));
      } catch {
        setPending((old) => old.map((x) => (x.key !== p.key ? x : { ...x, busy: false, via: "sem sugestão, escolhe" })));
      }
    }
  }

  function edit(key: string, patch: Partial<Pending>) {
    setPending((old) => names(old.map((p) => (p.key === key ? { ...p, ...patch } : p))));
  }

  async function saveAll() {
    if (!pending.length) return;
    setSaving(true); setNotice("");
    try {
      await api("/api/photos/houses", { method: "PUT", body: JSON.stringify({ name: house.trim(), rooms }) });
      for (const p of pending) {
        await api("/api/photos/upload", { method: "POST", body: JSON.stringify({ house: house.trim(), room: p.room, name: p.name, data: p.data, w: p.w, h: p.h, aiRoom: p.via.startsWith("IA") ? p.room : null, aiConf: p.conf || null }) });
        URL.revokeObjectURL(p.url);
      }
      setNotice(`${pending.length} fotografia(s) guardada(s) em ${house.trim()}.`);
      setPending([]);
      void loadHouses(); void loadSaved();
    } catch (e) { setNotice((e as Error).message); }
    setSaving(false);
  }

  async function update(p: Saved, patch: Partial<Saved>) {
    try { await api("/api/photos/item/" + p.id, { method: "PATCH", body: JSON.stringify(patch) }); setSaved((s) => s.map((x) => (x.id === p.id ? { ...x, ...patch } : x))); }
    catch (e) { setNotice((e as Error).message); }
  }
  async function remove(p: Saved) {
    if (!confirm(`Apagar ${p.name}? Não dá para desfazer.`)) return;
    try { await api("/api/photos/item/" + p.id, { method: "DELETE" }); setSaved((s) => s.filter((x) => x.id !== p.id)); }
    catch (e) { setNotice((e as Error).message); }
  }
  async function downloadAll() {
    try {
      const files = [];
      for (const p of saved) files.push({ name: p.name, data: new Uint8Array(await (await api("/api/photos/file/" + p.id)).arrayBuffer()) });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(zip(files));
      a.download = `${slug(house)}-fotografias.zip`;
      a.click();
    } catch (e) { setNotice((e as Error).message); }
  }

  return (
    <div className="bo-content">
      <div className="bo-page-heading">
        <div>
          <span className="eyebrow">FOTOGRAFIAS / CASAS</span>
          <h1>Fotografias, já com nome.</h1>
          <p>Carrega as fotografias de uma casa. A IA sugere a divisão de cada uma e o nome fica logo pronto. Corrige o que estiver mal antes de guardar.</p>
        </div>
      </div>

      <section className="bo-panel">
        <div className="bo-panel-heading"><span>01</span><h2>Casa e divisões</h2></div>
        <div className="bo-form-grid bo-photo-house">
          <label>
            Casa
            <input list="bo-houses" value={house} onChange={(e) => pickHouse(e.target.value)} placeholder="Ex.: Casa da Guia" />
            <datalist id="bo-houses">{houses.map((h) => <option key={h.name} value={h.name}>{h.count} fotografias</option>)}</datalist>
          </label>
          <label>
            Divisões desta casa, uma por linha
            <textarea rows={6} value={roomsText} onChange={(e) => setRoomsText(e.target.value)} />
          </label>
        </div>
        <button type="button" className="bo-secondary" onClick={saveHouse}><Save size={15} /> Guardar divisões</button>
      </section>

      <section className="bo-panel">
        <div className="bo-panel-heading"><span>02</span><h2>Carregar</h2></div>
        <div
          className="bo-drop"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); void addFiles(e.dataTransfer.files); }}
          onClick={() => fileInput.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && fileInput.current?.click()}
        >
          <Upload size={22} />
          <b>Escolher fotografias</b>
          <span>Ou arrasta-as para aqui. No telemóvel, abre a galeria ou a câmara.</span>
          <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => { void addFiles(e.target.files); e.target.value = ""; }} />
        </div>
        {pending.length > 0 && (
          <>
            <div className="bo-photos">
              {pending.map((p) => (
                <figure key={p.key} className="bo-photo">
                  <img src={p.url} alt="" />
                  <figcaption>
                    <span className={"bo-ai" + (p.busy ? " busy" : "")}><Sparkles size={12} /> {p.busy ? "a analisar…" : p.via}{!p.busy && p.conf > 0 ? ` · ${Math.round(p.conf * 100)}%` : ""}</span>
                    <select value={p.room} onChange={(e) => edit(p.key, { room: e.target.value, via: "corrigido por ti", conf: 0 })}>
                      {rooms.map((r) => <option key={r}>{r}</option>)}
                    </select>
                    <input value={p.name} onChange={(e) => edit(p.key, { name: e.target.value, nameEdited: true })} aria-label="Nome do ficheiro" />
                    <button type="button" className="bo-text-button" onClick={() => setPending((o) => o.filter((x) => x.key !== p.key))}>Tirar</button>
                  </figcaption>
                </figure>
              ))}
            </div>
            <button type="button" className="bo-primary" disabled={saving || pending.some((p) => p.busy)} onClick={saveAll}>
              <Check size={15} /> {saving ? "A guardar…" : `Guardar ${pending.length} fotografia(s)`}
            </button>
          </>
        )}
        {notice && <p className="bo-notice">{notice}</p>}
      </section>

      <section className="bo-panel">
        <div className="bo-panel-heading"><span>03</span><h2>{house ? `Guardadas em ${house}` : "Guardadas"}</h2></div>
        {!saved.length ? (
          <p className="bo-note">Ainda não há fotografias guardadas nesta casa.</p>
        ) : (
          <>
            <button type="button" className="bo-secondary" onClick={downloadAll}><Download size={15} /> Descarregar todas (ZIP)</button>
            <div className="bo-photos">
              {saved.map((p) => (
                <figure key={p.id} className="bo-photo">
                  {thumbs[p.id] ? <img src={thumbs[p.id]} alt={p.name} /> : <div className="bo-photo-ph" />}
                  <figcaption>
                    <select value={p.room} onChange={(e) => void update(p, { room: e.target.value })}>
                      {[...new Set([...rooms, p.room])].map((r) => <option key={r}>{r}</option>)}
                    </select>
                    <input defaultValue={p.name} onBlur={(e) => e.target.value.trim() && e.target.value !== p.name && void update(p, { name: e.target.value.trim() })} aria-label="Nome do ficheiro" />
                    <button type="button" className="bo-text-button" onClick={() => void remove(p)}><Trash2 size={13} /> Apagar</button>
                  </figcaption>
                </figure>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
