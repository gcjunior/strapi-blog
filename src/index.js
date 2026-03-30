'use strict';

const seed = require('./data/seed');

module.exports = {
  register(/* { strapi } */) {},

  async bootstrap({ strapi }) {
    await seed(strapi);
  },
};
