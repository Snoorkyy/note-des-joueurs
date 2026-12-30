// Cloudflare Pages Function — /i/<id>.jpg : image d'une story en cours de publication, lue par Instagram (voir api/insta.js). Effacée une fois publiée.
export async function onRequestGet({ params, env }) {
  const id = String(params.id || "").replace(/\.jpg$/, ""), non = new Response("introuvable", { status: 404 });
  if (!/^[0-9a-f]{24}$/.test(id) || !env.DB) return non;
  const r = await env.DB.prepare("SELECT img FROM insta WHERE id=?").bind(id).first().catch(() => null);
  return r && r.img ? new Response(new Uint8Array(r.img), { headers: { "content-type": "image/jpeg", "cache-control": "no-store", "x-robots-tag": "noindex" } }) : non;
}
