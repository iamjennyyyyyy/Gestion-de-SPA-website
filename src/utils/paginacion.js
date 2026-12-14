const parsePaginacion = (query, { defaultLimit = 10, maxLimit = 100 } = {}) => {
    if (query.page === undefined && query.limit === undefined) return null;
    let page = parseInt(query.page, 10);
    if (!Number.isInteger(page) || page < 1) page = 1;
    let limit = parseInt(query.limit, 10);
    if (!Number.isInteger(limit) || limit < 1) limit = defaultLimit;
    limit = Math.min(limit, maxLimit);
    return { page, limit, offset: (page - 1) * limit };
  };
  
  const armarMeta = ({ page, limit }, total) => {
    const totalPages = Math.max(1, Math.ceil(total / limit));
    return { page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 };
  };
  
  module.exports = { parsePaginacion, armarMeta };