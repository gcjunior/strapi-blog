'use strict';

module.exports = {
  async home(ctx) {
    const posts = await strapi.documents('api::post.post').findMany({
      status: 'published',
      sort: { publishedAt: 'desc' },
      limit: 5,
      populate: ['coverImage', 'author'],
    });

    const projects = await strapi.documents('api::project.project').findMany({
      sort: { id: 'desc' },
      limit: 5,
      populate: ['coverImage'],
    });

    ctx.body = {
      data: {
        posts,
        projects,
      },
    };
  },
};
