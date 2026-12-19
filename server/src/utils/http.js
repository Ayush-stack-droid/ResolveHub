export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
export const validate = (schema, value) => {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new HttpError(
      400,
      'Please check the submitted information.',
      result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })),
    );
  }
  return result.data;
};
export function errorHandler(err, _req, res, _next) {
  if (err.code === 11000) return res.status(409).json({ message: 'That record already exists.' });
  if (err.name === 'VersionError')
    return res.status(409).json({ message: 'This ticket changed. Refresh and retry.' });
  if (
    err.name === 'CastError' ||
    err.name === 'ValidationError' ||
    err.type === 'entity.parse.failed'
  ) {
    return res.status(400).json({ message: 'Invalid request data.' });
  }
  if (err.type === 'entity.too.large')
    return res.status(413).json({ message: 'Request is too large.' });
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res
    .status(status)
    .json({
      message: status >= 500 ? 'Something went wrong. Please try again.' : err.message,
      ...(err.details ? { details: err.details } : {}),
    });
}
