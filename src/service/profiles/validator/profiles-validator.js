import Joi from "joi";

export const upsertProfileSchema = Joi.object({
  nickname: Joi.string()
    .pattern(/^[A-Za-z0-9_]{3,16}$/)
    .required(),
  avatar_key: Joi.string().max(50).allow(null).default(null),
});
