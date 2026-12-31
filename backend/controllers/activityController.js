import Activity from '../models/Activity.js';

export async function listActivities(req, res) {
  const filter = req.query.category ? { category: req.query.category } : {};
  res.json(await Activity.find(filter).populate('createdBy', 'name').sort({ createdAt: -1 }));
}

export async function createActivity(req, res) {
  const { title, description, category, topic } = req.body;
  if (!title || !description || !category || !topic) return res.status(400).json({ message: 'All activity fields are required' });
  const activity = await Activity.create({ title, description, category, topic, createdBy: req.user.id });
  res.status(201).json(activity);
}

export async function updateActivity(req, res) {
  const activity = await Activity.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!activity) return res.status(404).json({ message: 'Activity not found' });
  res.json(activity);
}

export async function deleteActivity(req, res) {
  const activity = await Activity.findByIdAndDelete(req.params.id);
  if (!activity) return res.status(404).json({ message: 'Activity not found' });
  res.status(204).end();
}
