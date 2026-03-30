module.exports = ({ env }) => ({
  upload: {
    config: {
      sizeLimit: 5 * 1024 * 1024,
      allowedTypes: ['image/jpeg', 'image/png', 'image/gif'],
    },
  },
  'users-permissions': {
    config: {
      jwtSecret: env('JWT_SECRET'),
    },
  },
});
