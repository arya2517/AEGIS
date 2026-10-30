const { success, error } = require('../utils/response');
const healthDataService = require('../services/healthData.service');

const getUserId = (req) => (req.user && req.user.id) || 'default-user';

const getSummary = (req, res, next) => {
  try {
    const summary = healthDataService.getSummary(getUserId(req));
    success(res, summary);
  } catch (err) {
    next(err);
  }
};

const listRecords = (req, res, next) => {
  try {
    const { type, limit } = req.query;
    const records = healthDataService.listRecords(type, limit ? parseInt(limit, 10) : 50, getUserId(req));
    success(res, records);
  } catch (err) {
    next(err);
  }
};

const addRecord = (req, res, next) => {
  try {
    const { source, record_type, value, recorded_at } = req.body || {};
    if (!record_type || value === undefined) {
      return error(res, 'VALIDATION_ERROR', 'record_type and value are required', 400);
    }
    const record = healthDataService.addRecord({
      source,
      record_type,
      value,
      recorded_at,
      userId: getUserId(req)
    });
    success(res, record, 201);
  } catch (err) {
    next(err);
  }
};

const syncSource = (req, res, next) => {
  try {
    const { source } = req.body;
    if (!source) {
      return error(res, 'SOURCE_REQUIRED', 'Source name is required', 400);
    }
    const result = healthDataService.syncSource(source, getUserId(req));
    success(res, result);
  } catch (err) {
    next(err);
  }
};

const getInsights = (req, res, next) => {
  try {
    const insights = healthDataService.getInsights(getUserId(req));
    success(res, insights);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getSummary,
  listRecords,
  addRecord,
  syncSource,
  getInsights
};
