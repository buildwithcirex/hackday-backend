const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const {
  selectTrack,
  getMyTeam,
  submitProject,
  getProblemStatements,
  getLeaderboard
} = require('../controllers/teamController');

// All routes require TEAM role
router.use(authenticate, authorize('TEAM'));

// Track selection
router.patch('/select-track', selectTrack);

// Team data
router.get('/me', getMyTeam);

// Project submission
router.post('/submit', submitProject);

// Problem statements
router.get('/problem-statements', getProblemStatements);

// Leaderboard
router.get('/leaderboard', getLeaderboard);

module.exports = router;
