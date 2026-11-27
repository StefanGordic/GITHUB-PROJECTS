const KEY = 'albatron_orders_v1';

const readAll = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
};

export const getOrders = (userId) => readAll()[userId] ?? [];

export const saveOrder = (userId, order) => {
  const all = readAll();
  all[userId] = [order, ...(all[userId] ?? [])];
  localStorage.setItem(KEY, JSON.stringify(all));
  return order;
};
