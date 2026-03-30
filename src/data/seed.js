'use strict';

const fs = require('fs/promises');
const path = require('path');
const os = require('os');

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

async function ensurePermission(strapi, roleId, action) {
  const existing = await strapi.db.query('plugin::users-permissions.permission').findOne({
    where: { action, role: roleId },
  });
  if (!existing) {
    await strapi.db.query('plugin::users-permissions.permission').create({
      data: { action, role: roleId },
    });
  }
}

async function removePermission(strapi, roleId, action) {
  const existing = await strapi.db.query('plugin::users-permissions.permission').findOne({
    where: { action, role: roleId },
  });
  if (existing) {
    await strapi.db.query('plugin::users-permissions.permission').delete({
      where: { id: existing.id },
    });
  }
}

async function configureApiPermissions(strapi) {
  const publicRole = await strapi.db.query('plugin::users-permissions.role').findOne({
    where: { type: 'public' },
  });
  const authRole = await strapi.db.query('plugin::users-permissions.role').findOne({
    where: { type: 'authenticated' },
  });

  if (!publicRole || !authRole) {
    strapi.log.warn('seed: roles not ready; skipping permission configuration');
    return;
  }

  const publicRead = [
    'api::post.post.find',
    'api::post.post.findOne',
    'api::project.project.find',
    'api::project.project.findOne',
    'api::home.home.home',
  ];

  for (const action of publicRead) {
    await ensurePermission(strapi, publicRole.id, action);
  }

  const publicDenied = [
    'api::post.post.create',
    'api::post.post.update',
    'api::post.post.delete',
    'api::project.project.create',
    'api::project.project.update',
    'api::project.project.delete',
  ];

  for (const action of publicDenied) {
    await removePermission(strapi, publicRole.id, action);
  }

  const authFull = [
    'api::post.post.find',
    'api::post.post.findOne',
    'api::post.post.create',
    'api::post.post.update',
    'api::post.post.delete',
    'api::project.project.find',
    'api::project.project.findOne',
    'api::project.project.create',
    'api::project.project.update',
    'api::project.project.delete',
    'api::home.home.home',
  ];

  for (const action of authFull) {
    await ensurePermission(strapi, authRole.id, action);
  }
}

async function uploadSeedImage(strapi, name) {
  const tmpPath = path.join(os.tmpdir(), `strapi-seed-${name}-${Date.now()}.png`);
  await fs.writeFile(tmpPath, TINY_PNG);

  const file = {
    filepath: tmpPath,
    originalFilename: `${name}.png`,
    mimetype: 'image/png',
    size: TINY_PNG.length,
  };

  try {
    const uploaded = await strapi.plugin('upload').service('upload').upload({
      data: { fileInfo: {} },
      files: file,
    });
    const first = Array.isArray(uploaded) ? uploaded[0] : uploaded;
    return first;
  } finally {
    await fs.unlink(tmpPath).catch(() => {});
  }
}

async function ensureAdminUser(strapi) {
  const exists = await strapi.admin.services.user.exists({ email: 'admin@example.com' });
  if (exists) {
    return;
  }

  const superAdminRole = await strapi.db.query('admin::role').findOne({
    where: { code: 'strapi-super-admin' },
  });

  if (!superAdminRole) {
    strapi.log.warn('seed: super admin role missing; skip admin user creation');
    return;
  }

  await strapi.admin.services.user.create({
    email: 'admin@example.com',
    password: 'Admin123!',
    firstname: 'Admin',
    lastname: 'User',
    isActive: true,
    roles: [superAdminRole.id],
  });

  strapi.log.info('seed: created default admin user admin@example.com');
}

async function ensureAuthorUser(strapi) {
  let user = await strapi.db.query('plugin::users-permissions.user').findOne({
    where: { email: 'admin@example.com' },
  });

  if (user) {
    return user;
  }

  const authRole = await strapi.db.query('plugin::users-permissions.role').findOne({
    where: { type: 'authenticated' },
  });

  if (!authRole) {
    throw new Error('seed: authenticated role not found');
  }

  user = await strapi.plugin('users-permissions').service('user').add({
    username: 'blog_author',
    email: 'admin@example.com',
    password: 'Admin123!',
    confirmed: true,
    provider: 'local',
    role: authRole.id,
  });

  strapi.log.info('seed: created users-permissions author linked to admin@example.com');
  return user;
}

async function seedContent(strapi, authorId) {
  const postCount = await strapi.db.query('api::post.post').count();
  const projectCount = await strapi.db.query('api::project.project').count();

  if (postCount > 0 && projectCount >= 2) {
    return;
  }

  const imgPost1 = await uploadSeedImage(strapi, 'post-1');
  const imgPost2 = await uploadSeedImage(strapi, 'post-2');
  const imgPost3 = await uploadSeedImage(strapi, 'post-3');
  const imgProj1 = await uploadSeedImage(strapi, 'project-1');
  const imgProj2 = await uploadSeedImage(strapi, 'project-2');

  const posts = [
    {
      title: 'Welcome to My Blog',
      slug: 'welcome-to-my-blog',
      content: '<p>This is a sample post with rich text content.</p>',
      coverImage: imgPost1.id,
      author: authorId,
    },
    {
      title: 'Building with Strapi 5',
      slug: 'building-with-strapi-5',
      content: '<p>Strapi 5 pairs nicely with PostgreSQL and Docker for production-ready APIs.</p>',
      coverImage: imgPost2.id,
      author: authorId,
    },
    {
      title: 'Portfolio Tips',
      slug: 'portfolio-tips',
      content: '<p>Keep your projects updated with live demos and source links.</p>',
      coverImage: imgPost3.id,
      author: authorId,
    },
  ];

  const projects = [
    {
      title: 'Open Source CLI',
      slug: 'open-source-cli',
      description: '<p>A command-line toolkit published on GitHub with CI and docs.</p>',
      coverImage: imgProj1.id,
      githubLink: 'https://github.com/example/cli',
      liveLink: 'https://example.com/cli',
    },
    {
      title: 'Design System',
      slug: 'design-system',
      description: '<p>Reusable UI primitives for web apps, documented with Storybook.</p>',
      coverImage: imgProj2.id,
      githubLink: 'https://github.com/example/design-system',
      liveLink: 'https://example.com/design-system',
    },
  ];

  if (postCount === 0) {
    for (const data of posts) {
      await strapi.documents('api::post.post').create({
        data,
        status: 'published',
      });
    }
    strapi.log.info('seed: created sample posts');
  }

  if (projectCount === 0) {
    for (const data of projects) {
      await strapi.documents('api::project.project').create({
        data,
      });
    }
    strapi.log.info('seed: created sample projects');
  }
}

module.exports = async (strapi) => {
  await ensureAdminUser(strapi);
  const author = await ensureAuthorUser(strapi);
  await configureApiPermissions(strapi);
  await seedContent(strapi, author.id);
};
