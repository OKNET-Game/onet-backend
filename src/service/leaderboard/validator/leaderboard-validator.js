import Joi from "joi";

export const submitSchema = Joi.object({
  total_score: Joi.number().integer().min(0).required(),
  highest_level: Joi.number().integer().min(1).max(10).required(),
});
