"use client";

/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from "react";
import { Camera, Loader2, Trash2, User } from "lucide-react";
import { toast } from "sonner";
import {
  MAX_SOURCE_IMAGE_BYTES,
  formatFileSize,
  isSupportedImageFile,
  optimizeImageBlob,
  uploadOptimizedImageToStorage,
} from "@/lib/store/image-upload";
import { STORE_KEY } from "@/lib/store/powergy-api";
import { STORAGE_BUCKET, getSupabaseClient } from "@/lib/store/supabase";

interface ProfileAvatarUploaderProps {
  avatarUrl: string | null | undefined;
  displayName?: string | null;
  supabaseUserId?: string | null;
  disabled?: boolean;
  compact?: boolean;
  onChange: (nextUrl: string | null) => void | Promise<void>;
}

function getInitials(name?: string | null): string {
  const clean = name?.trim() ?? "";
  if (!clean) return "";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function ProfileAvatarUploader({
  avatarUrl,
  displayName,
  supabaseUserId,
  disabled = false,
  compact = false,
  onChange,
}: ProfileAvatarUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const initials = getInitials(displayName);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!isSupportedImageFile(file)) {
      toast.error("Formato no compatible. Usa JPG, PNG, WebP o AVIF.");
      return;
    }
    if (file.size > MAX_SOURCE_IMAGE_BYTES) {
      toast.error(
        `La imagen supera el máximo de ${formatFileSize(MAX_SOURCE_IMAGE_BYTES)}.`
      );
      return;
    }

    setUploading(true);
    try {
      const supabase = getSupabaseClient();
      let uid = supabaseUserId?.trim() || "";
      if (!uid) {
        const { data } = await supabase.auth.getUser();
        uid = data.user?.id ?? "";
      }
      if (!uid) {
        throw new Error("Inicia sesión para subir tu foto de perfil.");
      }

      const optimized = await optimizeImageBlob(file, {
        maxDimension: 512,
        preferredQuality: 0.85,
      });

      const folder = `${STORE_KEY}/${uid}/avatars`;
      const { publicUrl } = await uploadOptimizedImageToStorage(
        supabase,
        STORAGE_BUCKET,
        folder,
        optimized
      );

      await onChange(publicUrl);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "No pudimos subir tu foto de perfil."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async () => {
    if (uploading || disabled) return;
    setUploading(true);
    try {
      await onChange(null);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "No pudimos quitar la foto de perfil."
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      className={`flex items-center gap-4 rounded-2xl border border-zinc-200 bg-zinc-50/70 ${
        compact ? "p-3" : "p-4"
      }`}
    >
      <div className="relative shrink-0">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={displayName || "Foto de perfil"}
            className={`${
              compact ? "h-14 w-14 rounded-2xl" : "h-18 w-18 rounded-2xl"
            } border border-zinc-200 bg-white object-cover shadow-2xs`}
          />
        ) : (
          <span
            className={`inline-flex items-center justify-center border border-violet-200 bg-violet-50 font-display font-bold text-violet-700 ${
              compact
                ? "h-14 w-14 rounded-2xl text-base"
                : "h-18 w-18 rounded-2xl text-xl"
            }`}
          >
            {initials || <User className={compact ? "h-6 w-6" : "h-7 w-7"} />}
          </span>
        )}
        {uploading && (
          <span className="absolute inset-0 flex items-center justify-center rounded-2xl bg-white/80 backdrop-blur-xs">
            <Loader2 className="h-5 w-5 animate-spin text-[#6018F8]" />
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-zinc-950">
          Foto de perfil de tu cuenta
        </p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-600">
          Se muestra en tu tienda pública, tus productos y tus reseñas. Se
          optimiza automáticamente.
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading || disabled}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-8.5 items-center gap-1.5 rounded-full bg-[#6018F8] px-3.5 text-xs font-semibold text-white transition hover:bg-[#5010E8] disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Camera className="h-3.5 w-3.5" />
            )}
            {avatarUrl ? "Cambiar foto" : "Subir foto"}
          </button>
          {avatarUrl && (
            <button
              type="button"
              disabled={uploading || disabled}
              onClick={() => void handleRemove()}
              className="inline-flex h-8.5 items-center gap-1 rounded-full border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Quitar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
