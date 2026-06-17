class BaseRepository {
  constructor(model) {
    this.model = model;
  }

  create(data, client) {
    return (client || this.model).create({ data });
  }

  findById(id, args = {}) {
    return this.model.findUnique({ where: { id }, ...args });
  }

  findMany(args = {}) {
    return this.model.findMany(args);
  }

  update(id, data, client) {
    return (client || this.model).update({ where: { id }, data });
  }

  delete(id, client) {
    return (client || this.model).delete({ where: { id } });
  }
}

module.exports = BaseRepository;
