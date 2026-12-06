import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Check, Copy, Download, Film, Flame, Hash, ImageIcon, Loader2, Sparkles } from "lucide-react";
import { checkVideo, generatePackage, generateThumb, startVideo, type ContentPackage } from "@/lib/studio.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ViralizaAI — crie vídeos e fotos para viralizar" },
      { name: "description", content: "Roteiro, vídeo, foto, legenda e hashtags prontos para TikTok, Reels, Shorts e Kwai." },
      { property: "og:title", content: "ViralizaAI — crie vídeos e fotos para viralizar" },
      { property: "og:description", content: "Roteiro, vídeo, foto, legenda e hashtags prontos para postar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const PLATFORMS = ["TikTok", "Instagram Reels", "YouTube Shorts", "Kwai", "Facebook"];
const TONES = ["Engraçado", "Polêmico", "Inspirador", "Educativo", "Emocionante", "Misterioso"];
const DURATIONS = [5, 8, 15, 30, 60];

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-4 py-2 text-sm font-medium transition ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-muted text-muted-foreground hover:text-foreground"}`}
    >
      {children}
    </button>
  );
}

function CopyBtn({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(text);
        setOk(true);
        setTimeout(() => setOk(false), 1500);
      }}
      className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-medium text-foreground hover:bg-border"
    >
      {ok ? <Check className="size-3" /> : <Copy className="size-3" />} {ok ? "Copiado" : "Copiar"}
    </button>
  );
}

function Index() {
  const [topic, setTopic] = useState("");
  const [platform, setPlatform] = useState("TikTok");
  const [tone, setTone] = useState("Engraçado");
  const [seconds, setSeconds] = useState(15);
  const [pkg, setPkg] = useState<ContentPackage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [image, setImage] = useState<string | null>(null);
  const [imgLoading, setImgLoading] = useState(false);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [video, setVideo] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [videoErr, setVideoErr] = useState("");

  const genPkg = useServerFn(generatePackage);
  const genImg = useServerFn(generateThumb);
  const startVid = useServerFn(startVideo);
  const checkVid = useServerFn(checkVideo);

  const aspect = platform === "Facebook" ? "1:1" : "9:16";

  async function create() {
    if (topic.trim().length < 2) return setError("Escreva sobre o que é o seu vídeo.");
    setError(""); setLoading(true); setPkg(null); setImage(null); setVideo(null); setVideoId(null); setVideoErr("");
    const r = await genPkg({ data: { topic, platform, tone, seconds } });
    setLoading(false);
    if (r.result) setPkg(r.result); else setError(r.error ?? "Erro");
  }

  async function makeImage() {
    if (!pkg) return;
    setImgLoading(true);
    const r = await genImg({ data: { prompt: pkg.imagePrompt } });
    setImgLoading(false);
    if (r.image) setImage(r.image); else setError(r.error ?? "Erro");
  }

  async function makeVideo() {
    if (!pkg) return;
    setVideoErr(""); setVideo(null); setProgress(0);
    const r = await startVid({ data: { prompt: pkg.videoPrompt, seconds, aspect } });
    if (r.id) setVideoId(r.id); else setVideoErr(r.error ?? "Erro");
  }

  useEffect(() => {
    if (!videoId) return;
    let stop = false;
    const tick = async () => {
      if (stop) return;
      const r = await checkVid({ data: { id: videoId } });
      if (stop) return;
      if (r.video) { setVideo(r.video); setVideoId(null); return; }
      if (r.error) { setVideoErr(r.error); setVideoId(null); return; }
      setProgress(r.progress);
      setTimeout(() => void tick(), 5000);
    };
    void tick();
    return () => { stop = true; };
  }, [videoId, checkVid]);

  return (
    <div className="min-h-screen bg-background font-sans text-foreground">
      <header className="mx-auto flex max-w-6xl items-center gap-2 px-6 py-6">
        <div className="grid size-9 place-items-center rounded-xl bg-hot"><Flame className="size-5 text-primary-foreground" /></div>
        <span className="font-display text-xl font-extrabold">ViralizaAI</span>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-24">
        <section className="py-10 text-center">
          <h1 className="font-display text-5xl font-extrabold leading-[1.05] md:text-7xl">
            Do zero ao <span className="bg-hot bg-clip-text text-transparent">viral</span><br />em um clique.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">
            Roteiro com gancho, vídeo, foto de capa, legenda e hashtags — tudo pronto para postar.
          </p>
        </section>

        <section className="mx-auto max-w-3xl rounded-3xl border border-border bg-card p-6 shadow-glow md:p-8">
          <label htmlFor="topic" className="text-sm font-semibold">Sobre o que é o vídeo?</label>
          <textarea
            id="topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            rows={3}
            placeholder="Ex: 3 truques de cozinha que ninguém te contou"
            className="mt-2 w-full resize-none rounded-2xl border border-input bg-background p-4 text-base outline-hidden focus:border-primary"
          />
          <p className="mt-5 text-sm font-semibold">Plataforma</p>
          <div className="mt-2 flex flex-wrap gap-2">{PLATFORMS.map((p) => <Chip key={p} active={platform === p} onClick={() => setPlatform(p)}>{p}</Chip>)}</div>
          <p className="mt-5 text-sm font-semibold">Estilo</p>
          <div className="mt-2 flex flex-wrap gap-2">{TONES.map((t) => <Chip key={t} active={tone === t} onClick={() => setTone(t)}>{t}</Chip>)}</div>
          <p className="mt-5 text-sm font-semibold">Duração do vídeo (segundos)</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {DURATIONS.map((d) => <Chip key={d} active={seconds === d} onClick={() => setSeconds(d)}>{d}s</Chip>)}
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              ou
              <input
                type="number" min={1} max={600} value={seconds} aria-label="Duração personalizada"
                onChange={(e) => setSeconds(Math.max(1, Math.min(600, Number(e.target.value) || 1)))}
                className="w-20 rounded-full border border-input bg-background px-3 py-2 text-foreground"
              />
            </label>
          </div>
          {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
          <button
            type="button" onClick={() => void create()} disabled={loading}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-hot px-6 py-4 font-display text-lg font-extrabold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
          >
            {loading ? <Loader2 className="size-5 animate-spin" /> : <Sparkles className="size-5" />}
            {loading ? "Criando seu conteúdo viral..." : "Criar conteúdo viral"}
          </button>
        </section>

        {pkg && (
          <section className="mt-12 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="space-y-6">
              <div className="rounded-3xl border border-border bg-card p-6">
                <p className="text-xs font-semibold uppercase tracking-widest text-secondary">Gancho</p>
                <h2 className="mt-2 font-display text-3xl font-extrabold">{pkg.hook}</h2>
                <p className="mt-2 text-muted-foreground">{pkg.title}</p>
              </div>

              <div className="rounded-3xl border border-border bg-card p-6">
                <h3 className="font-display text-xl font-bold">Roteiro e edição</h3>
                <ol className="mt-4 space-y-3">
                  {pkg.scenes.map((s, i) => (
                    <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 rounded-2xl bg-muted p-4">
                      <span className="rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground h-fit">{s.time}</span>
                      <div className="min-w-0 space-y-1 text-sm">
                        <p><b>Cena:</b> {s.visual}</p>
                        <p><b>Texto na tela:</b> <span className="text-secondary">{s.text}</span></p>
                        <p><b>Fala:</b> {s.narration}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="rounded-3xl border border-border bg-card p-6">
                <div className="flex items-center justify-between"><h3 className="font-display text-xl font-bold">Legenda</h3><CopyBtn text={pkg.caption} /></div>
                <p className="mt-3 whitespace-pre-line">{pkg.caption}</p>
              </div>

              <div className="rounded-3xl border border-border bg-card p-6">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 font-display text-xl font-bold"><Hash className="size-5 text-secondary" />Hashtags</h3>
                  <CopyBtn text={pkg.hashtags.join(" ")} />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {pkg.hashtags.map((h) => <span key={h} className="rounded-full bg-muted px-3 py-1 text-sm text-secondary">{h}</span>)}
                </div>
                <p className="mt-4 text-sm text-muted-foreground"><b className="text-foreground">Melhor horário:</b> {pkg.bestTime}</p>
                <div className="mt-4"><CopyBtn text={`${pkg.caption}\n\n${pkg.hashtags.join(" ")}`} /> <span className="text-xs text-muted-foreground">legenda + hashtags juntas</span></div>
              </div>
            </div>

            <aside className="space-y-6">
              <div className="rounded-3xl border border-border bg-card p-5">
                <h3 className="flex items-center gap-2 font-display text-lg font-bold"><Film className="size-5 text-primary" />Vídeo</h3>
                {video ? (
                  <>
                    <video src={video} controls playsInline className="mt-3 w-full rounded-2xl" />
                    <a href={video} download="video-viral.mp4" className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-secondary px-4 py-3 font-semibold text-secondary-foreground"><Download className="size-4" />Baixar vídeo</a>
                  </>
                ) : videoId ? (
                  <div className="mt-3 rounded-2xl bg-muted p-6 text-center text-sm">
                    <Loader2 className="mx-auto size-6 animate-spin text-primary" />
                    <p className="mt-2">Gerando vídeo... {progress}%</p>
                    <p className="text-xs text-muted-foreground">Pode levar alguns minutos.</p>
                  </div>
                ) : (
                  <button type="button" onClick={() => void makeVideo()} className="mt-3 w-full rounded-xl bg-hot px-4 py-3 font-semibold text-primary-foreground">Gerar vídeo de {seconds}s</button>
                )}
                {videoErr && <p className="mt-2 text-sm text-destructive">{videoErr}</p>}
              </div>

              <div className="rounded-3xl border border-border bg-card p-5">
                <h3 className="flex items-center gap-2 font-display text-lg font-bold"><ImageIcon className="size-5 text-secondary" />Foto / capa</h3>
                {image ? (
                  <>
                    <img src={image} alt="Capa gerada para o post" className="mt-3 w-full rounded-2xl" />
                    <a href={image} download="capa-viral.jpg" className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-secondary px-4 py-3 font-semibold text-secondary-foreground"><Download className="size-4" />Baixar foto</a>
                  </>
                ) : (
                  <button type="button" onClick={() => void makeImage()} disabled={imgLoading} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-muted px-4 py-3 font-semibold disabled:opacity-60">
                    {imgLoading && <Loader2 className="size-4 animate-spin" />}{imgLoading ? "Criando foto..." : "Gerar foto de capa"}
                  </button>
                )}
              </div>
            </aside>
          </section>
        )}
      </main>
    </div>
  );
}
