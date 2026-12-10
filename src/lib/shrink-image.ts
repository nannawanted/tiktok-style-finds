// Réduit une photo trop lourde AVANT de l'envoyer (avatars, bannières), sans perte visible :
// la taille d'arrivée reste largement au-dessus de ce qui est affiché (écrans « retina » compris).
// En cas de doute ou d'erreur, on renvoie la photo d'origine : on ne fait jamais pire qu'avant.

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

/** Cache d'un an : valable seulement parce que chaque fichier envoyé a un nom unique (jamais réutilisé). */
export const IMMUTABLE_CACHE = "31536000";

export async function shrinkImage(file: File, opts: { maxSide: number; quality?: number }): Promise<File> {
  // Seulement les JPEG et PNG : on ne touche ni aux GIF animés, ni au SVG, ni au WebP
  if (file.type !== "image/jpeg" && file.type !== "image/png") return file;
  const objectUrl = URL.createObjectURL(file);
  try {
    // Un <img> applique l'orientation de la photo (EXIF) : une photo de téléphone prise en portrait reste droite
    const img = await loadImage(objectUrl);
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) return file;
    const scale = Math.min(1, opts.maxSide / Math.max(w, h));
    if (scale === 1 && file.size <= 400_000) return file; // déjà petite et légère

    const targetW = Math.max(1, Math.round(w * scale));
    const targetH = Math.max(1, Math.round(h * scale));
    // Réduction par paliers (au plus ÷2 à chaque fois) : plus net qu'un seul grand saut
    let source: CanvasImageSource = img;
    let curW = w;
    let curH = h;
    while (curW / 2 >= targetW && curH / 2 >= targetH) {
      const step = document.createElement("canvas");
      step.width = Math.round(curW / 2);
      step.height = Math.round(curH / 2);
      const sctx = step.getContext("2d");
      if (!sctx) return file;
      sctx.imageSmoothingQuality = "high";
      sctx.drawImage(source, 0, 0, step.width, step.height);
      source = step;
      curW = step.width;
      curH = step.height;
    }
    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, targetW, targetH);

    const type = file.type === "image/png" ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, type, opts.quality ?? 0.9));
    if (!blob || blob.type !== type || blob.size >= file.size) return file;
    return new File([blob], file.name, { type, lastModified: Date.now() });
  } catch (e) {
    console.warn("[image] réduction impossible, photo d'origine gardée", e);
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
