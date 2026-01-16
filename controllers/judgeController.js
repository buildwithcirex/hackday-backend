const prisma = require('../config/database');

/**
 * Get all teams for judging
 */
const getTeamsForJudging = async (req, res) => {
  try {
    const teams = await prisma.team.findMany({
      where: {
        status: {
          in: ['SUBMITTED', 'EVALUATED']
        }
      },
      include: {
        submissions: {
          include: {
            problemStatement: true
          }
        },
        scores: {
          where: {
            judgeId: req.user.id  // Only show current judge's scores
          }
        }
      },
      orderBy: { name: 'asc' }
    });

    // Mark which teams have already been scored by this judge
    const teamsWithStatus = teams.map(team => ({
      ...team,
      alreadyScored: team.scores.length > 0
    }));

    res.json({ 
      success: true, 
      data: { teams: teamsWithStatus }
    });

  } catch (error) {
    console.error('Get teams for judging error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error fetching teams.' 
    });
  }
};

/**
 * Get a specific team's project details
 */
const getTeamProject = async (req, res) => {
  try {
    const { teamId } = req.params;

    const team = await prisma.team.findUnique({
      where: { id: teamId },
      include: {
        submissions: {
          include: {
            problemStatement: true
          }
        },
        leader: {
          select: {
            email: true
          }
        }
      }
    });

    if (!team) {
      return res.status(404).json({ 
        success: false, 
        message: 'Team not found.' 
      });
    }

    res.json({ 
      success: true, 
      data: { team }
    });

  } catch (error) {
    console.error('Get team project error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error fetching team project.' 
    });
  }
};

/**
 * Submit score for a team
 */
const scoreTeam = async (req, res) => {
  try {
    const { teamId, criteriaScores, totalScore, feedback } = req.body;

    // Validation
    if (!teamId || !criteriaScores || totalScore === undefined) {
      return res.status(400).json({ 
        success: false, 
        message: 'Team ID, criteria scores, and total score are required.' 
      });
    }

    if (typeof totalScore !== 'number' || totalScore < 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Total score must be a non-negative number.' 
      });
    }

    // Check if team exists and has submitted
    const team = await prisma.team.findUnique({
      where: { id: teamId }
    });

    if (!team) {
      return res.status(404).json({ 
        success: false, 
        message: 'Team not found.' 
      });
    }

    if (!['SUBMITTED', 'EVALUATED'].includes(team.status)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Team has not submitted a project yet.' 
      });
    }

    // Check if judge has already scored this team
    const existingScore = await prisma.score.findUnique({
      where: {
        judgeId_teamId: {
          judgeId: req.user.id,
          teamId: teamId
        }
      }
    });

    if (existingScore) {
      // Update existing score
      const updatedScore = await prisma.score.update({
        where: { id: existingScore.id },
        data: {
          criteriaScores,
          totalScore,
          feedback: feedback || null
        }
      });

      return res.json({ 
        success: true, 
        message: 'Score updated successfully.',
        data: { score: updatedScore }
      });
    }

    // Create new score
    const score = await prisma.score.create({
      data: {
        judgeId: req.user.id,
        teamId,
        criteriaScores,
        totalScore,
        feedback: feedback || null
      }
    });

    // Update team status to EVALUATED if not already
    if (team.status === 'SUBMITTED') {
      await prisma.team.update({
        where: { id: teamId },
        data: { status: 'EVALUATED' }
      });
    }

    res.json({ 
      success: true, 
      message: 'Score submitted successfully.',
      data: { score }
    });

  } catch (error) {
    console.error('Score team error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error submitting score.' 
    });
  }
};

/**
 * Get judge's own scores
 */
const getMyScores = async (req, res) => {
  try {
    const scores = await prisma.score.findMany({
      where: { judgeId: req.user.id },
      include: {
        team: {
          select: {
            id: true,
            name: true,
            track: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ 
      success: true, 
      data: { scores }
    });

  } catch (error) {
    console.error('Get my scores error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error fetching scores.' 
    });
  }
};

module.exports = {
  getTeamsForJudging,
  getTeamProject,
  scoreTeam,
  getMyScores
};
