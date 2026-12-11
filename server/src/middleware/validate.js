import { ApiError } from '../utils/ApiError.js';

// Validates req[source] against a zod schema and replaces it with the parsed value.
export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({
      field: i.path.join('.'),
      message: i.message,
    }));
    throw ApiError.badRequest('Validation failed', details);
  }
  // req.query is a getter in Express 5, so parsed query goes on its own key
  if (source === 'query') req.validQuery = result.data;
  else req[source] = result.data;
  next();
};
