import { supabaseAdmin } from "../../../config/supabase.js";

const COLS = "id, nickname, avatar_key";
const escapeLike = (s) => s.replace(/[\\%_]/g, "\\$&");

export const findById = async (id) => {
  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select(COLS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
};

export const upsert = async (id, { nickname, avatar_key }) => {
  const { data, error } = await supabaseAdmin
    .from("profiles")
    .upsert({ id, nickname, avatar_key }, { onConflict: "id" })
    .select(COLS)
    .single();
  if (error) throw error;
  return data;
};

export const isNicknameTaken = async (nickname, exceptUserId) => {
  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select("id")
    .ilike("nickname", escapeLike(nickname))
    .neq("id", exceptUserId)
    .limit(1);
  if (error) throw error;
  return data.length > 0;
};

// Cascade: menghapus profiles dan leaderboard milik user
export const deleteUser = async (id) => {
  const { error } = await supabaseAdmin.auth.admin.deleteUser(id);
  if (error) throw error;
};
