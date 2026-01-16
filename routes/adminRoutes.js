const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const {
  createUser,
  createProblemStatement,
  getAllProblemStatements,
  updateProblemStatement,
  deleteProblemStatement,
  toggleSubmissions,
  toggleLeaderboard,
  getSystemConfig,
  getAllTeams,
  getMasterLeaderboard,
  getAllUsers
} = require('../controllers/adminController');

// All routes require ADMIN role
router.use(authenticate, authorize('ADMIN'));

// User management
router.post('/users', createUser);
router.get('/users', getAllUsers);

// Problem statements
router.post('/problem-statements', createProblemStatement);
router.get('/problem-statements', getAllProblemStatements);
router.put('/problem-statements/:id', updateProblemStatement);
router.delete('/problem-statements/:id', deleteProblemStatement);

// System controls
router.post('/toggle-submissions', toggleSubmissions);
router.post('/toggle-leaderboard', toggleLeaderboard);
router.get('/system-config', getSystemConfig);

// Team management & leaderboard
router.get('/teams', getAllTeams);
router.get('/leaderboard', getMasterLeaderboard);

module.exports = router;
