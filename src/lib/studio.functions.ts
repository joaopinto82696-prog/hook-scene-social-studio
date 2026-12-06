import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const packageSchema = z.object({
  topic: z.string().min(2).max(500),
  platform: z.string().min(2).max(40),
  tone: z.string().min(2).max(40),
  seconds: z.number().int().min(1).max(600),
});

export type ContentPackage = {
  hook: string;
  title: string;
  scenes: { time: string; visual: string; text: string; narration: string }[];
  caption: string;
  hashtags: string[];
  bestTime: string;
  videoPrompt: string;
  imagePrompt: string;
};

const jsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["hook", "title", "scenes", "caption", "hashtags", "bestTime", "videoPrompt", "imagePrompt"],
  properties: {
    hook: { type: "string" },
    title: { type: "string" },
    scenes: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["time", "visual", "text", "narration"],
        properties: {
          time: { type: "string" },
          visual: { type: "string" },
          text: { type: "string" },
          narration: { type: "string" },
        },
      },
    },
    caption: { type: "string" },
    hashtags: { type: "array", items: { type: "string" } },
    bestTime: { type: "string" },
    videoPrompt: { type: "string" },
    imagePrompt: { type: "string" },
  },
} as const;

export const generatePackage = createServerFn({ method: "POST" })
  .inputValidator((d) => packageSchema.parse(d))
  .handler(async ({ data }): Promise<{ result: ContentPackage | null; error?: string }> => {
    const { streamResponse } = await import("@lovable.dev/ai-gateway");
    try {
      const stream = await streamResponse({
        model: "openai/gpt-6-astra",
        instructions:
          "Você é um estrategista de conteúdo viral para redes sociais. Responda em português do Brasil. Crie conteúdo com gancho forte nos 2 primeiros segundos, ritmo rápido, texto na tela curto, legenda que gera comentários e 15 a 25 hashtags (com #) misturando grandes, médias e de nicho. videoPrompt e imagePrompt devem estar em inglês, descrevendo cena cinematográfica vertical, sem texto escrito na imagem.",
        input: `Tema: ${data.topic}\nPlataforma: ${data.platform}\nTom: ${data.tone}\nDuração do vídeo: ${data.seconds} segundos. Divida o roteiro em cenas que somem exatamente essa duração.`,
        text: { format: { type: "json_schema", name: "pacote_viral", schema: jsonSchema, strict: true } },
      });
      let out = "";
      for await (const ev of stream) {
        if (ev.type === "response.output_text.delta") out += ev.delta;
      }
      return { result: JSON.parse(out) as ContentPackage };
    } catch (e) {
      console.error(e);
      return { result: null, error: "Não foi possível criar o roteiro agora. Tente de novo." };
    }
  });

export const generateThumb = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ prompt: z.string().min(2).max(2000) }).parse(d))
  .handler(async ({ data }): Promise<{ image: string | null; error?: string }> => {
    const { generateImage } = await import("@lovable.dev/ai-gateway");
    try {
      const res = await generateImage({
        model: "openai/gpt-image-2.5-sunburst",
        prompt: data.prompt,
        size: "1024x1536",
        quality: "medium",
        output_format: "jpeg",
      });
      const b64 = res.data?.[0]?.b64_json;
      if (!b64) return { image: null, error: "A imagem não veio. Tente de novo." };
      return { image: `data:image/jpeg;base64,${b64}` };
    } catch (e) {
      console.error(e);
      return { image: null, error: "Não foi possível criar a foto agora." };
    }
  });

export const startVideo = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({ prompt: z.string().min(2).max(3000), seconds: z.number().int().min(1).max(600), aspect: z.enum(["9:16", "16:9", "1:1"]) })
      .parse(d),
  )
  .handler(async ({ data }): Promise<{ id: string | null; error?: string }> => {
    const { generateVideo } = await import("@lovable.dev/ai-gateway");
    try {
      const job = await generateVideo({
        model: "google/gemini-omni-1.2-flash",
        input: data.prompt,
        response_format: { type: "video", duration: `${data.seconds}s`, resolution: "720p", aspect_ratio: data.aspect },
      });
      return { id: job.id };
    } catch (e) {
      console.error(e);
      return { id: null, error: "Não foi possível começar o vídeo. Tente outra duração ou tente de novo." };
    }
  });

export const checkVideo = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }): Promise<{ status: string; progress: number; video?: string; error?: string }> => {
    const { getVideo, downloadVideo } = await import("@lovable.dev/ai-gateway");
    try {
      const job = (await getVideo(data.id)) as { status?: string; progress?: number; error?: { message?: string } };
      const status = job.status ?? "queued";
      if (status === "failed") return { status, progress: 0, error: "O vídeo falhou. Tente de novo com outra ideia." };
      if (status !== "completed") return { status, progress: job.progress ?? 0 };
      const bin = await downloadVideo(data.id);
      const buf = new Uint8Array(await (await bin.blob()).arrayBuffer());
      let s = "";
      for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      return { status, progress: 100, video: `data:video/mp4;base64,${btoa(s)}` };
    } catch (e) {
      console.error(e);
      return { status: "error", progress: 0, error: "Não consegui verificar o vídeo." };
    }
  });
