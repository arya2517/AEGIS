const { success, error } = require('../utils/response');
const workflowService = require('../services/workflow.service');

const getUserId = (req) => (req.user && req.user.id) || 'default-user';

const getStatus = (req, res, next) => {
  try {
    const status = workflowService.getStatus(getUserId(req));
    success(res, status);
  } catch (err) {
    next(err);
  }
};

const toggleTracking = (req, res, next) => {
  try {
    const { enabled } = req.body;
    const status = workflowService.toggleTracking(enabled, getUserId(req));
    success(res, status);
  } catch (err) {
    next(err);
  }
};

const listEvents = (req, res, next) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit, 10) : 20;
    const events = workflowService.listEvents(limit, getUserId(req));
    success(res, events);
  } catch (err) {
    next(err);
  }
};

const logEvent = (req, res, next) => {
  try {
    const { application, event_type, metadata, started_at, ended_at } = req.body;
    if (!application) return error(res, 'APP_REQUIRED', 'Application name is required', 400);
    const result = workflowService.logEvent({
      application,
      event_type,
      metadata,
      started_at,
      ended_at,
      userId: getUserId(req)
    });
    success(res, result, 201);
  } catch (err) {
    next(err);
  }
};

const getSummary = (req, res, next) => {
  try {
    const summary = workflowService.getSummary(getUserId(req));
    success(res, summary);
  } catch (err) {
    next(err);
  }
};

const getRecommendations = (req, res, next) => {
  try {
    const recs = workflowService.getRecommendations(getUserId(req));
    success(res, recs);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getStatus,
  toggleTracking,
  listEvents,
  logEvent,
  getSummary,
  getRecommendations
};
