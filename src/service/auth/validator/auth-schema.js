import Joi from "joi";

export const verifySchema = Joi.object({
  provider: Joi.string().valid("google").required(),
  id_token: Joi.string().min(20).required(),
});

export const refreshSchema = Joi.object({
  refresh_token: Joi.string().min(10).required(),
});

export const registerSchema = Joi.object({
  email: Joi.string().email().max(254).required(),
  password: Joi.string().min(8).max(72).required(),
});

export const loginSchema = Joi.object({
  identifier: Joi.string().trim().min(3).max(254).required(), // email atau nickname
  password: Joi.string().max(72).required(),
});

export const forgotSchema = Joi.object({
  email: Joi.string().email().required(),
});

export const validate = (schema) => (req, res, next) => {
  const { value, error } = schema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    return res.status(400).json({
      error: "validation_error",
      details: error.details.map((d) => ({
        field: d.path.join("."),
        message: d.message,
      })),
    });
  }

  req.body = value;
  next();
};
