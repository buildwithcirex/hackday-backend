const prisma = require('../config/database');

/**
 * Select track for team (onboarding)
 */
const selectTrack = async (req, res) => {
  try {
    const { track, problemStatementId, customTechStack, tags } = req.body;

    // Validation
    if (!track || !['AGENTIC_AI', 'OPEN_INNOVATION'].includes(track)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Valid track selection is required (AGENTIC_AI or OPEN_INNOVATION).' 
      });
    }

    // Get team for current user
    const team = await prisma.team.findUnique({
      where: { leaderId: req.user.id }
    });

    if (!team) {
      return res.status(404).json({ 
        success: false, 
        message: 'Team not found.' 
      });
    }

    // Track-specific validation
    if (track === 'AGENTIC_AI' && !problemStatementId) {
      return res.status(400).json({ 
        success: false, 
        message: 'Problem statement selection is required for Agentic AI track.' 
      });
    }

    if (track === 'OPEN_INNOVATION' && !customTechStack) {
      return res.status(400).json({ 
        success: false, 
        message: 'Custom tech stack is required for Open Innovation track.' 
      });
    }

    // Update team with track selection
    const updatedTeam = await prisma.team.update({
      where: { id: team.id },
      data: {
        track,
        customTechStack: customTechStack || null,
        tags: tags || [],
        status: 'TRACK_SELECTED'
      }
    });

    res.json({ 
      success: true, 
      message: 'Track selected successfully.',
      data: { team: updatedTeam }
    });

  } catch (error) {
    console.error('Select track error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error selecting track.' 
    });
  }
};

/**
 * Get team's own data
 */
const getMyTeam = async (req, res) => {
  try {
    const team = await prisma.team.findUnique({
      where: { leaderId: req.user.id },
      include: {
        submissions: {
          include: {
            problemStatement: true
          }
        },
        scores: {
          include: {
            judge: {
              select: {
                email: true
              }
            }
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

    // Calculate average score
    const totalScore = team.scores.reduce((sum, score) => sum + score.totalScore, 0);
    const avgScore = team.scores.length > 0 ? totalScore / team.scores.length : 0;

    // Get leaderboard position (if leaderboard is visible)
    const config = await prisma.systemConfig.findUnique({
      where: { id: 'system-config' }
    });

    let rank = null;
    if (config?.leaderboardVisible) {
      const allTeams = await prisma.team.findMany({
        where: {
          status: {
            in: ['SUBMITTED', 'EVALUATED']
          }
        },
        include: {
          scores: true
        }
      });

      const rankings = allTeams.map(t => {
        const total = t.scores.reduce((sum, score) => sum + score.totalScore, 0);
        const avg = t.scores.length > 0 ? total / t.scores.length : 0;
        return { teamId: t.id, avgScore: avg };
      }).sort((a, b) => b.avgScore - a.avgScore);

      rank = rankings.findIndex(r => r.teamId === team.id) + 1;
    }

    res.json({ 
      success: true, 
      data: { 
        team,
        avgScore: parseFloat(avgScore.toFixed(2)),
        rank: rank || null
      }
    });

  } catch (error) {
    console.error('Get my team error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error fetching team data.' 
    });
  }
};

/**
 * Submit project
 */
const submitProject = async (req, res) => {
  try {
    const { problemStatementId, githubLink, demoLink, description, pptUrl, videoUrl } = req.body;

    // Validation
    if (!description) {
      return res.status(400).json({ 
        success: false, 
        message: 'Project description is required.' 
      });
    }

    // Get team
    const team = await prisma.team.findUnique({
      where: { leaderId: req.user.id }
    });

    if (!team) {
      return res.status(404).json({ 
        success: false, 
        message: 'Team not found.' 
      });
    }

    if (!team.track) {
      return res.status(400).json({ 
        success: false, 
        message: 'Please select a track first.' 
      });
    }

    // Check if submissions are open
    const config = await prisma.systemConfig.findUnique({
      where: { id: 'system-config' }
    });

    if (!config?.submissionsOpen) {
      return res.status(403).json({ 
        success: false, 
        message: 'Submissions are currently closed.' 
      });
    }

    // Create or update submission
    const existingSubmission = await prisma.submission.findFirst({
      where: { teamId: team.id }
    });

    let submission;
    if (existingSubmission) {
      submission = await prisma.submission.update({
        where: { id: existingSubmission.id },
        data: {
          problemStatementId: problemStatementId || null,
          githubLink: githubLink || null,
          demoLink: demoLink || null,
          description,
          pptUrl: pptUrl || null,
          videoUrl: videoUrl || null
        }
      });
    } else {
      submission = await prisma.submission.create({
        data: {
          teamId: team.id,
          problemStatementId: problemStatementId || null,
          githubLink: githubLink || null,
          demoLink: demoLink || null,
          description,
          pptUrl: pptUrl || null,
          videoUrl: videoUrl || null
        }
      });
    }

    // Update team status
    await prisma.team.update({
      where: { id: team.id },
      data: { status: 'SUBMITTED' }
    });

    res.json({ 
      success: true, 
      message: 'Project submitted successfully.',
      data: { submission }
    });

  } catch (error) {
    console.error('Submit project error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error submitting project.' 
    });
  }
};

/**
 * Get problem statements for team's track
 */
const getProblemStatements = async (req, res) => {
  try {
    const { track } = req.query;

    const problemStatements = await prisma.problemStatement.findMany({
      where: track ? { trackType: track } : {},
      orderBy: { createdAt: 'desc' }
    });

    res.json({ 
      success: true, 
      data: { problemStatements }
    });

  } catch (error) {
    console.error('Get problem statements error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error fetching problem statements.' 
    });
  }
};

/**
 * Get leaderboard (if visible)
 */
const getLeaderboard = async (req, res) => {
  try {
    // Check if leaderboard is visible
    const config = await prisma.systemConfig.findUnique({
      where: { id: 'system-config' }
    });

    if (!config?.leaderboardVisible) {
      return res.status(403).json({ 
        success: false, 
        message: 'Leaderboard is currently hidden.' 
      });
    }

    const teams = await prisma.team.findMany({
      where: {
        status: {
          in: ['SUBMITTED', 'EVALUATED']
        }
      },
      include: {
        scores: true
      },
      orderBy: { name: 'asc' }
    });

    const leaderboard = teams.map(team => {
      const totalScore = team.scores.reduce((sum, score) => sum + score.totalScore, 0);
      const avgScore = team.scores.length > 0 ? totalScore / team.scores.length : 0;

      return {
        teamId: team.id,
        teamName: team.name,
        track: team.track,
        avgScore: parseFloat(avgScore.toFixed(2)),
        judgeCount: team.scores.length
      };
    }).sort((a, b) => b.avgScore - a.avgScore);

    res.json({ 
      success: true, 
      data: { leaderboard }
    });

  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error fetching leaderboard.' 
    });
  }
};

module.exports = {
  selectTrack,
  getMyTeam,
  submitProject,
  getProblemStatements,
  getLeaderboard
};
