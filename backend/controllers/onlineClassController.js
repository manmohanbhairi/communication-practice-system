import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import OnlineClass from '../models/OnlineClass.js';

const limits = { title: 120, subject: 120, topic: 160, description: 2000 };
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

function validTimeZone(timeZone) {
  if (typeof timeZone !== 'string' || timeZone.length > 100) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

function classFields(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const fields = {};
  for (const [field, maxLength] of Object.entries(limits)) {
    if (typeof body[field] !== 'string') return null;
    const value = body[field].trim();
    if (!value || value.length > maxLength) return null;
    fields[field] = value;
  }
  if (typeof body.scheduledDate !== 'string' || !datePattern.test(body.scheduledDate)) return null;
  const scheduledDate = new Date(`${body.scheduledDate}T00:00:00.000Z`);
  if (Number.isNaN(scheduledDate.getTime()) || scheduledDate.toISOString().slice(0, 10) !== body.scheduledDate) return null;
  if (typeof body.startTime !== 'string' || !timePattern.test(body.startTime)) return null;
  if (!validTimeZone(body.timeZone)) return null;
  return { ...fields, scheduledDate, startTime: body.startTime, timeZone: body.timeZone };
}

function serializeClass(classDoc) {
  const item = typeof classDoc.toObject === 'function' ? classDoc.toObject() : classDoc;
  return {
    id: String(item._id),
    title: item.title,
    subject: item.subject,
    topic: item.topic,
    description: item.description,
    facultyName: item.facultyId?.name || 'Faculty',
    scheduledDate: item.scheduledDate,
    startTime: item.startTime,
    timeZone: item.timeZone,
    status: item.status,
    createdAt: item.createdAt,
    ...(item.status === 'live' && item.roomName ? { roomName: item.roomName } : {}),
  };
}

function invalidId(id) {
  return !mongoose.isValidObjectId(id);
}

export async function createClass(req, res, next) {
  const fields = classFields(req.body);
  if (!fields) return res.status(400).json({ message: 'Enter valid class details, date, time, and time zone' });
  try {
    const onlineClass = await OnlineClass.create({
      ...fields,
      facultyId: req.user.id,
      roomName: `comm-${randomBytes(24).toString('hex')}`,
    });
    return res.status(201).json({ class: serializeClass(onlineClass) });
  } catch (error) {
    return next(error);
  }
}

export async function listClasses(req, res, next) {
  try {
    const filter = req.user.role === 'faculty' ? { facultyId: req.user.id } : {};
    const classes = await OnlineClass.find(filter)
      .select('+roomName')
      .populate('facultyId', 'name')
      .sort({ scheduledDate: 1, startTime: 1 });
    return res.json({ classes: classes.map(serializeClass) });
  } catch (error) {
    return next(error);
  }
}

export async function getClass(req, res, next) {
  if (invalidId(req.params.id)) return res.status(400).json({ message: 'Invalid class id' });
  try {
    const filter = { _id: req.params.id };
    if (req.user.role === 'faculty') filter.facultyId = req.user.id;
    const onlineClass = await OnlineClass.findOne(filter)
      .select('+roomName')
      .populate('facultyId', 'name');
    if (!onlineClass) return res.status(404).json({ message: 'Class not found' });
    return res.json({ class: serializeClass(onlineClass) });
  } catch (error) {
    return next(error);
  }
}

async function updateStatus(req, res, next, fromStatus, toStatus) {
  if (invalidId(req.params.id)) return res.status(400).json({ message: 'Invalid class id' });
  try {
    const onlineClass = await OnlineClass.findOneAndUpdate(
      { _id: req.params.id, facultyId: req.user.id, status: fromStatus },
      { $set: { status: toStatus } },
      { new: true, runValidators: true },
    )
      .select('+roomName')
      .populate('facultyId', 'name');
    if (onlineClass) return res.json({ class: serializeClass(onlineClass) });

    const ownedClass = await OnlineClass.exists({ _id: req.params.id, facultyId: req.user.id });
    if (!ownedClass) return res.status(404).json({ message: 'Class not found' });
    return res.status(409).json({ message: `Only a ${fromStatus} class can be ${toStatus === 'live' ? 'started' : 'ended'}` });
  } catch (error) {
    return next(error);
  }
}

export function startClass(req, res, next) {
  return updateStatus(req, res, next, 'scheduled', 'live');
}

export function endClass(req, res, next) {
  return updateStatus(req, res, next, 'live', 'completed');
}
