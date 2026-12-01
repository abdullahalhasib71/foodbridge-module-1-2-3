import Notification from '../models/Notification.js';

export async function notify(userIds, { title, body, link }) {
  const ids = [...new Set(userIds.filter(Boolean).map(String))];
  if (!ids.length) return;
  await Notification.insertMany(ids.map((user) => ({ user, title, body, link })));
}
