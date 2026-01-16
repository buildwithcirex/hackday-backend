const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const {
  getTeamsForJudging,
  getTeamProject,
  scoreTeam,
  getMyScores
} = require('../controllers/judgeController');

// All routes require JUDGE role
router.use(authenticate, authorize('JUDGE'));

// Get teams to judge
router.get('/teams', getTeamsForJudging);
router.get('/teams/:teamId', getTeamProject);

// Scoring
router.post('/score', scoreTeam);
router.get('/my-scores', getMyScores);

module.exports = router;
