"use client";

import Image from "next/image";
import { useState, type ChangeEvent } from "react";
import { ImagePlus, LoaderCircle } from "lucide-react";
import { api, resolveAssetUrl } from "@/lib/api";

function readDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("No se pudo leer el archivo."));
    reader.onerror = () => reject(new Error("No se pudo leer el archivo."));
    reader.readAsDataURL(file);
  });
}

export function AdminImageUpload({
  id,
  value,
  multiple = false,
  onUploaded,
}: {
  id: string;
  value?: string;
  multiple?: boolean;
  onUploaded: (url: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    setError("");
    if (!files.length) return;
    setUploading(true);
    try {
      for (const file of files) {
        if (!(["image/jpeg", "image/png", "image/webp"].includes(file.type))) throw new Error("Elige una imagen JPG, PNG o WebP.");
        if (file.size > 5 * 1024 * 1024) throw new Error(`${file.name} supera el límite de 5 MB.`);
        const dataUrl = await readDataUrl(file);
        const result = await api<{ url: string }>("/admin/media", { method: "POST", body: JSON.stringify({ dataUrl }) });
        onUploaded(result.url);
        if (!multiple) break;
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo subir la imagen.");
    } finally {
      setUploading(false);
    }
  }

  return <div className="admin-image-upload">
    <label className="admin-image-upload-button" htmlFor={id}>
      {uploading ? <LoaderCircle className="spin" size={16} /> : <ImagePlus size={16} />}
      {uploading ? "Subiendo imagen…" : multiple ? "Agregar fotos desde el equipo" : "Subir imagen desde el equipo"}
    </label>
    <input id={id} type="file" accept="image/jpeg,image/png,image/webp" multiple={multiple} disabled={uploading} onChange={(event) => void upload(event)} />
    {value && <Image className="admin-image-preview" src={resolveAssetUrl(value)} alt="Vista previa de la imagen elegida" width={160} height={104} unoptimized />}
    {error && <small className="form-error" role="alert">{error}</small>}
    <small className="muted">JPG, PNG o WebP · máximo 5 MB por imagen</small>
  </div>;
}
