import { useEffect, useRef, useState } from "react";
import { Upload, Loader2, Camera } from "lucide-react";
import api from "../../api/client";
import { toast } from "react-toastify";
import { useLocale } from "../../contexts/LocaleContext";
import { useDayLabel } from "../daybook/DaybookUI";
import { mediaUrl } from "../../lib/mediaUrl";

export default function AvatarUploader({
  current,
  name,
  onUploaded,
  size = "lg",
  showActions = true,
}) {
  const { t } = useLocale();
  const label = useDayLabel();
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(current || "");
  const [failed, setFailed] = useState(false);
  const fileRef = useRef(null);

  // `current` arrives empty on first render and is filled in once AuthContext
  // refreshes the user, so the preview has to follow it instead of only seeding
  // from it. Clearing `failed` lets a new upload retry after a broken URL.
  useEffect(() => {
    setPreview(current || "");
    setFailed(false);
  }, [current]);

  const sizeCls =
    size === "profile"
      ? "h-24 w-24 text-3xl"
      : size === "sm"
        ? "h-16 w-16 text-xl"
        : "h-20 w-20 text-3xl";

  const initials =
    (name || "?")
      .split(/\s+/)
      .map((s) => s[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?";

  const pick = () => fileRef.current?.click();

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error(t("profile.pickImage"));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error(t("profile.imageTooBig"));
      return;
    }

    setUploading(true);
    try {
      // 1. Upload file → get URL (axios adds baseURL + auth automatically)
      const form = new FormData();
      form.append("file", file);
      const uploadRes = await api.post("/media/upload", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const data = uploadRes.data;

      // 2. Save to user profile
      const r = await api.put("/users/me", { avatar: data.url });
      setPreview(r.data.avatar || data.url);
      setFailed(false);
      toast.success(t("profile.avatarUpdated"));
      onUploaded?.(r.data);
    } catch (err) {
      console.error("avatar upload:", err);
      toast.error(err.response?.data?.error || "Failed to update avatar");
    } finally {
      setUploading(false);
    }
  };

  const remove = async () => {
    if (
      !confirm(
        label(
          "profile.confirmRemoveAvatar",
          "Remove your avatar?",
          "هل تريد إزالة صورتك؟",
        ),
      )
    )
      return;
    setUploading(true);
    try {
      const r = await api.put("/users/me", { avatar: null });
      setPreview("");
      onUploaded?.(r.data);
      toast.success(t("profile.avatarRemoved"));
    } catch {
      toast.error(t("profile.avatarRemoveFailed"));
    } finally {
      setUploading(false);
    }
  };

  const showImage = preview && !failed;
  const previewSrc = mediaUrl(preview);

  return (
    <div className="relative flex flex-col items-center gap-2">
      <input
        id="avatar-file-input"
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/gif,image/webp"
        className="sr-only"
        onChange={onFile}
      />

      <label
        htmlFor="avatar-file-input"
        aria-label={
          showImage
            ? label("profile.changeAvatar", "Change avatar", "تغيير الصورة")
            : label("profile.uploadAvatar", "Upload avatar", "رفع الصورة")
        }
        className={`group relative flex ${sizeCls} shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-zinc-200 bg-emerald-100 transition-colors hover:border-emerald-400 ${uploading ? "pointer-events-none opacity-70" : ""}`}
      >
        {showImage ? (
          <img
            src={previewSrc}
            alt=""
            className="h-full w-full object-cover"
            onError={() => setFailed(true)}
          />
        ) : (
          <span className="text-3xl font-semibold text-emerald-700">
            {initials}
          </span>
        )}

        <span className="absolute inset-0 flex items-center justify-center bg-zinc-900/50 opacity-0 transition-opacity group-hover:opacity-100">
          {uploading ? (
            <Loader2 className="h-5 w-5 animate-spin text-white" />
          ) : (
            <Camera className="h-5 w-5 text-white" strokeWidth={2} />
          )}
        </span>
      </label>

      {!showActions && showImage && (
        <button
          type="button"
          onClick={remove}
          disabled={uploading}
          aria-label={label(
            "profile.removeAvatar",
            "Remove avatar",
            "إزالة الصورة",
          )}
          className="absolute -end-1 bottom-0 rounded-full border border-line bg-surface p-1.5 text-danger"
        >
          <span aria-hidden="true">×</span>
        </button>
      )}
      {showActions && (
        <div className="flex items-center gap-2 text-xs">
          <label
            htmlFor="avatar-file-input"
            className={`cursor-pointer font-medium text-emerald-700 hover:text-emerald-800 ${uploading ? "pointer-events-none opacity-50" : ""}`}
          >
            {uploading
              ? label("common.uploading", "Uploading…", "جارٍ الرفع…")
              : showImage
                ? label("profile.changeAvatar", "Change", "تغيير")
                : label("profile.uploadAvatar", "Upload photo", "رفع صورة")}
          </label>
          {showImage && (
            <>
              <span className="text-zinc-300">·</span>
              <button
                type="button"
                onClick={remove}
                disabled={uploading}
                className="cursor-pointer font-medium text-rose-600 hover:text-rose-700 disabled:opacity-50"
              >
                {label("common.remove", "Remove", "إزالة")}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
