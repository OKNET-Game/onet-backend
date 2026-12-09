import { supabaseAdmin } from "../../../config/supabase.js";

export const getTop = async (limit) => {
  const { data, error } = await supabaseAdmin
    .from("leaderboard")
    .select("user_id, total_score, highest_level, profiles(nickname)")
    .order("total_score", { ascending: false })
    .order("updated_at", { ascending: true })
    .limit(limit);
  if (error) throw error;
  return data;
};

export const getMine = async (userId) => {
  const { data, error } = await supabaseAdmin
    .from("leaderboard")
    .select("total_score, highest_level")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
};

export const countAbove = async (score) => {
  const { count, error } = await supabaseAdmin
    .from("leaderboard")
    .select("user_id", { count: "exact", head: true })
    .gt("total_score", score);
  if (error) throw error;
  return count;
};

// Skor dan level hanya boleh naik (aturan merge: ambil yang tertinggi)
export const submitBest = async (userId, { total_score, highest_level }) => {
  const current = await getMine(userId);
  const { error } = await supabaseAdmin.from("leaderboard").upsert(
    {
      user_id: userId,
      total_score: Math.max(current?.total_score ?? 0, total_score),
      highest_level: Math.max(current?.highest_level ?? 1, highest_level),
    },
    { onConflict: "user_id" },
  );
  if (error) throw error;
};
