import { supabaseAdmin } from "../config/supabase.js";
import { v4 as uuidv4 } from "uuid";
import path from "path";

const DEFAULT_AVATAR_BUCKET = process.env.SUPABASE_AVATAR_BUCKET || "avatars";

export const uploadImageToSupabase = async (
  file,
  bucketName = DEFAULT_AVATAR_BUCKET,
) => {
  const fileExtension = path.extname(file.originalname) || ".jpg";
  const fileName = `${uuidv4()}${fileExtension}`;
  const filePath = `avatars/${fileName}`;

  const { error } = await supabaseAdmin.storage
    .from(bucketName)
    .upload(filePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (error) {
    throw new Error(`Gagal upload ke Supabase Storage: ${error.message}`);
  }

  const { data: publicUrlData } = supabaseAdmin.storage
    .from(bucketName)
    .getPublicUrl(filePath);

  return publicUrlData.publicUrl;
};

// uploadMultipleImagesToSupabase dihapus karena sharp tidak terpasang; gunakan uploadImageToSupabase.

export const deleteImagesFromSupabase = async (
  imageUrls,
  bucketName = DEFAULT_AVATAR_BUCKET,
) => {
  if (!imageUrls) return;

  let urls = [];

  // 1. Parsing aman untuk berbagai format input
  if (Array.isArray(imageUrls)) {
    urls = imageUrls;
  } else if (typeof imageUrls === "string") {
    const trimmed = imageUrls.trim();
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
      try {
        // Coba parse jika berupa JSON string atau Postgres Array format
        const parsed = JSON.parse(
          trimmed.replace(/^{/, "[").replace(/}$/, "]"),
        );
        urls = Array.isArray(parsed) ? parsed : [parsed];
      } catch (e) {
        urls = [trimmed];
      }
    } else {
      // Jika string URL biasa
      urls = [trimmed];
    }
  }

  // 2. Ekstrak path file relatif dari Supabase Storage
  const filePaths = urls
    .map((url) => {
      if (typeof url !== "string") return null;
      const parts = url.split(`${bucketName}/`);
      return parts.length > 1 ? parts[1] : null;
    })
    .filter(Boolean);

  if (filePaths.length === 0) return;

  // 3. Hapus file dari Supabase Storage
  const { error } = await supabaseAdmin.storage.from(bucketName).remove(filePaths);

  if (error) {
    console.error("Gagal menghapus foto dari Supabase Storage:", error.message);
  }
};
