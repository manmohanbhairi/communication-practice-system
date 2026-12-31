import mongoose from 'mongoose';
import User from '../models/User.js';
import Activity from '../models/Activity.js';
import PracticeSession from '../models/PracticeSession.js';
import Feedback from '../models/Feedback.js';
import Participation from '../models/Participation.js';

export async function profile(req, res) {
  const user = await User.findById(req.user.id);
  res.json({ id: user._id, name: user.name, email: user.email, role: user.role });
}

export async function updateProfile(req, res) {
  const { name, email } = req.body;
  if (!name) return res.status(400).json({ message: 'Name is required' });
  const user = await User.findByIdAndUpdate(req.user.id, { name: name.trim(), ...(email ? { email: email.toLowerCase().trim() } : {}) }, { new: true, runValidators: true });
  res.json({ id: user._id, name: user.name, email: user.email, role: user.role });
}

export async function listFeedback(req, res) {
  const feedback = await Feedback.find({ studentId: req.user.id }).populate('practiceSessionId').sort({ createdAt: -1 });
  res.json(feedback);
}

export async function getFeedback(req, res) {
  const feedback = await Feedback.findOne({ _id: req.params.id, studentId: req.user.id }).populate('practiceSessionId');
  if (!feedback) return res.status(404).json({ message: 'Feedback not found' });
  res.json(feedback);
}

export async function getProgress(req, res) {
  const timeZone = typeof req.query.timeZone === 'string' ? req.query.timeZone : 'UTC';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
  } catch {
    return res.status(400).json({ message: 'A valid time zone is required' });
  }

  const [summary = {}] = await PracticeSession.aggregate([
    { $match: { studentId: new mongoose.Types.ObjectId(req.user.id) } },
    {
      $facet: {
        total: [{ $count: 'count' }],
        recent: [{ $sort: { createdAt: -1 } }, { $limit: 5 }],
        weekly: [
          {
            $match: {
              $expr: {
                $gte: [
                  '$createdAt',
                  {
                    $dateTrunc: {
                      date: new Date(),
                      unit: 'week',
                      startOfWeek: 'monday',
                      timezone: timeZone,
                    },
                  },
                ],
              },
            },
          },
          {
            $group: {
              _id: { $dateToString: { format: '%u', date: '$createdAt', timezone: timeZone } },
              count: { $sum: 1 },
            },
          },
        ],
      },
    },
  ]);
  const weeklyActivity = [0, 0, 0, 0, 0, 0, 0];
  for (const day of summary.weekly || []) {
    const index = Number(day._id) - 1;
    if (Number.isInteger(index) && index >= 0 && index < weeklyActivity.length) {
      weeklyActivity[index] = day.count;
    }
  }
  res.json({
    totalSessions: summary.total?.[0]?.count || 0,
    weeklyActivity,
    recent: summary.recent || [],
  });
}

export async function facultyOverview(req, res) {
  const [students, activities, sessions, participations] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    Activity.countDocuments(),
    PracticeSession.find().populate('studentId', 'name email').sort({ createdAt: -1 }).limit(50),
    Participation.find().populate('studentId', 'name email').populate('activityId', 'title category'),
  ]);
  res.json({ students, activities, sessions, participations });
}

export async function listStudents(req, res) {
  res.json(await User.find({ role: 'student' }).select('name email createdAt').sort({ createdAt: -1 }));
}
